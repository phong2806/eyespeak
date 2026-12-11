import { useCallback, useEffect, useRef, useState } from 'react';

interface SpeakOptions {
  rate?: number;
  pitch?: number;
  voiceURI?: string;
}

export interface SpeechSynthesisHook {
  isSupported: boolean;
  isSpeaking: boolean;
  voicesLoaded: boolean;
  hasVietnameseVoice: boolean;
  voices: SpeechSynthesisVoice[];
  vietnameseVoices: SpeechSynthesisVoice[];
  activeVoiceName: string;
  speak: (text: string, options?: SpeakOptions) => void;
  stop: () => void;
}

function pickPreferredVietnameseVoice(
  voices: SpeechSynthesisVoice[],
  preferredURI?: string
): SpeechSynthesisVoice | null {
  if (voices.length === 0) return null;

  if (preferredURI) {
    const exact = voices.find((v) => v.voiceURI === preferredURI);
    if (exact) return exact;
  }

  const viVoices = voices.filter(
    (v) => v.lang.toLowerCase().startsWith('vi') || v.name.toLowerCase().includes('vietnam')
  );

  if (viVoices.length > 0) {
    // Prefer natural / Google / Microsoft Vietnamese voices when available
    const natural = viVoices.find((v) =>
      /hoaimy|namminh|google|natural|an/i.test(v.name)
    );
    return natural ?? viVoices[0];
  }

  return null;
}

export function useSpeechSynthesis(): SpeechSynthesisHook {
  const isSupported =
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    'SpeechSynthesisUtterance' in window;

  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [voicesLoaded, setVoicesLoaded] = useState(!isSupported);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [activeVoiceName, setActiveVoiceName] = useState<string>('Mặc định (vi-VN)');
  const fallbackTimerRef = useRef<number | null>(null);

  const clearFallbackTimer = useCallback(() => {
    if (fallbackTimerRef.current !== null) {
      window.clearTimeout(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (!isSupported) {
      setVoicesLoaded(true);
      setActiveVoiceName('Trình duyệt không hỗ trợ Web Speech');
      return;
    }

    const loadVoices = () => {
      const available = window.speechSynthesis.getVoices();
      setVoices(available);
      if (available.length > 0) {
        setVoicesLoaded(true);
      }
      const preferred = pickPreferredVietnameseVoice(available);
      if (preferred) {
        setActiveVoiceName(`${preferred.name} (${preferred.lang})`);
      } else if (available.length > 0) {
        setActiveVoiceName('Chưa có giọng vi-VN trên máy');
      } else {
        setActiveVoiceName('Đang kiểm tra giọng tiếng Việt...');
      }
    };

    loadVoices();
    window.speechSynthesis.addEventListener('voiceschanged', loadVoices);

    // Grace timer in case the browser never fires voiceschanged when voice list is empty
    const loadGraceTimer = window.setTimeout(() => {
      loadVoices();
      setVoicesLoaded(true);
    }, 1200);

    return () => {
      window.clearTimeout(loadGraceTimer);
      window.speechSynthesis.removeEventListener('voiceschanged', loadVoices);
      clearFallbackTimer();
      window.speechSynthesis.cancel();
    };
  }, [isSupported, clearFallbackTimer]);

  const stop = useCallback(() => {
    clearFallbackTimer();
    if (isSupported) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }, [isSupported, clearFallbackTimer]);

  const speak = useCallback(
    (text: string, options?: SpeakOptions) => {
      const trimmed = text.trim();
      if (!trimmed) return;

      clearFallbackTimer();

      if (!isSupported) {
        // Still show brief visual feedback even on unsupported browsers
        setIsSpeaking(true);
        fallbackTimerRef.current = window.setTimeout(() => {
          setIsSpeaking(false);
        }, 2200);
        return;
      }

      window.speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(trimmed);
      utterance.lang = 'vi-VN';
      utterance.rate = options?.rate ?? 0.96;
      utterance.pitch = options?.pitch ?? 1.0;
      utterance.volume = 1.0;

      const availableVoices =
        voices.length > 0 ? voices : window.speechSynthesis.getVoices();
      const chosen = pickPreferredVietnameseVoice(availableVoices, options?.voiceURI);

      if (chosen) {
        utterance.voice = chosen;
        utterance.lang = chosen.lang || 'vi-VN';
        setActiveVoiceName(`${chosen.name} (${chosen.lang})`);
      }

      utterance.onstart = () => {
        setIsSpeaking(true);
      };

      utterance.onend = () => {
        clearFallbackTimer();
        setIsSpeaking(false);
      };

      utterance.onerror = () => {
        clearFallbackTimer();
        setIsSpeaking(false);
      };

      // Optimistically start soundwave immediately for crisp feedback
      setIsSpeaking(true);
      window.speechSynthesis.speak(utterance);

      // Safety timeout in case a browser engine fails to emit onend
      const estimatedMs = Math.max(2500, Math.min(12000, trimmed.length * 140));
      fallbackTimerRef.current = window.setTimeout(() => {
        if (!window.speechSynthesis.speaking) {
          setIsSpeaking(false);
        }
      }, estimatedMs);
    },
    [isSupported, voices, clearFallbackTimer]
  );

  const vietnameseVoices = voices.filter(
    (v) => v.lang.toLowerCase().startsWith('vi') || v.name.toLowerCase().includes('vietnam')
  );

  return {
    isSupported,
    isSpeaking,
    voicesLoaded,
    hasVietnameseVoice: vietnameseVoices.length > 0,
    voices,
    vietnameseVoices,
    activeVoiceName,
    speak,
    stop,
  };
}
