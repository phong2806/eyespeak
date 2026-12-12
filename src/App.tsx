import { useCallback, useEffect, useState } from 'react';
import type { CalibrationCompletionPayload } from './components/CalibrationModal';
import { CommunicationBoard } from './components/CommunicationBoard';
import { HeroScreen } from './components/HeroScreen';
import { useSpeechSynthesis } from './hooks/useSpeechSynthesis';
import { useWebGazer } from './hooks/useWebGazer';
import type {
  AppSettings,
  ExperimentEvent,
  HistoryEntry,
  PhraseItem,
  ScreenView,
  SessionMetrics,
  TrackingStatus,
} from './types';

function formatNowTime(): string {
  return new Date().toLocaleTimeString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function createInitialMetrics(
  preserveCalibration?: Pick<
    SessionMetrics,
    'calibrationAccuracy' | 'calibrationErrorPx' | 'lastCalibrationAt'
  >
): SessionMetrics {
  return {
    totalSpoken: 0,
    successfulSelections: 0,
    earlyCancels: 0,
    totalCompletionMs: 0,
    timedSelectionsCount: 0,
    clickTriggers: 0,
    dwellTriggers: 0,
    keyboardMessages: 0,
    replayCount: 0,
    calibrationAccuracy: preserveCalibration?.calibrationAccuracy ?? null,
    calibrationErrorPx: preserveCalibration?.calibrationErrorPx ?? null,
    lastCalibrationAt: preserveCalibration?.lastCalibrationAt ?? null,
    sessionStartedAt: formatNowTime(),
    events: [],
  };
}

const DEFAULT_SETTINGS: AppSettings = {
  layout: '2x3',
  dwellTimeMs: 1500,
  speechRate: 0.96,
  speechPitch: 1.0,
  voiceURI: '',
  enableHoverDwellInDemo: true,
  showCameraPreview: true,
};

export function App() {
  // Single-Page View State (NO React Router so webcam streams stay uninterrupted)
  const [view, setView] = useState<ScreenView>('hero');
  const [trackingStatus, setTrackingStatus] = useState<TrackingStatus>('uncalibrated');
  const [statusBeforePause, setStatusBeforePause] =
    useState<Exclude<TrackingStatus, 'paused'>>('uncalibrated');
  const [isDemoMode, setIsDemoMode] = useState(false);

  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [currentMessage, setCurrentMessage] = useState('');
  const [currentLabel, setCurrentLabel] = useState('');
  const [selectedTileId, setSelectedTileId] = useState<string | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>([]);

  const [metrics, setMetrics] = useState<SessionMetrics>(() =>
    createInitialMetrics()
  );

  const speech = useSpeechSynthesis();
  const webgazer = useWebGazer(settings.showCameraPreview && view === 'board');

  const pushSpokenMessage = useCallback(
    (
      text: string,
      label: string,
      tileId: string | null,
      triggerType: HistoryEntry['triggerType'],
      durationMs?: number
    ) => {
      const cleaned = text.trim();
      if (!cleaned) return;

      setCurrentMessage(cleaned);
      setCurrentLabel(label);
      setSelectedTileId(tileId);

      speech.speak(cleaned, {
        rate: settings.speechRate,
        pitch: settings.speechPitch,
        voiceURI: settings.voiceURI || undefined,
      });

      const nowStr = formatNowTime();

      const entry: HistoryEntry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        label,
        text: cleaned,
        timestamp: nowStr,
        triggerType,
      };

      // Keep 4 most recent messages
      setHistory((prev) => [entry, ...prev].slice(0, 4));

      const isSelection =
        triggerType === 'dwell' ||
        triggerType === 'click' ||
        triggerType === 'keyboard';

      setMetrics((prev) => {
        const nextEvent: ExperimentEvent = {
          id: `ev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          timestamp: nowStr,
          eventType: 'selection_success',
          target: `${label}: ${cleaned}`,
          mode: isDemoMode ? 'demo_mouse' : 'webcam',
          durationSec: durationMs !== undefined ? durationMs / 1000 : null,
          calibrationErrorPx: prev.calibrationErrorPx,
        };

        const nextEvents: ExperimentEvent[] = isSelection
          ? [nextEvent, ...prev.events].slice(0, 200)
          : prev.events;

        return {
          ...prev,
          totalSpoken: prev.totalSpoken + 1,
          successfulSelections:
            prev.successfulSelections + (isSelection ? 1 : 0),
          totalCompletionMs:
            prev.totalCompletionMs + (durationMs !== undefined ? durationMs : 0),
          timedSelectionsCount:
            prev.timedSelectionsCount + (durationMs !== undefined ? 1 : 0),
          clickTriggers: prev.clickTriggers + (triggerType === 'click' ? 1 : 0),
          dwellTriggers: prev.dwellTriggers + (triggerType === 'dwell' ? 1 : 0),
          keyboardMessages:
            prev.keyboardMessages + (triggerType === 'keyboard' ? 1 : 0),
          replayCount: prev.replayCount + (triggerType === 'replay' ? 1 : 0),
          events: nextEvents,
        };
      });
    },
    [speech, settings.speechRate, settings.speechPitch, settings.voiceURI, isDemoMode]
  );

  const handleRecordGazeKeySelection = useCallback(
    (targetLabel: string, durationMs: number) => {
      const nowStr = formatNowTime();
      setMetrics((prev) => ({
        ...prev,
        successfulSelections: prev.successfulSelections + 1,
        dwellTriggers: prev.dwellTriggers + 1,
        totalCompletionMs: prev.totalCompletionMs + durationMs,
        timedSelectionsCount: prev.timedSelectionsCount + 1,
        events: [
          {
            id: `ev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            timestamp: nowStr,
            eventType: 'selection_success' as const,
            target: targetLabel,
            mode: isDemoMode ? ('demo_mouse' as const) : ('webcam' as const),
            durationSec: durationMs / 1000,
            calibrationErrorPx: prev.calibrationErrorPx,
          },
          ...prev.events,
        ].slice(0, 200),
      }));
    },
    [isDemoMode]
  );

  const handleRecordEarlyCancel = useCallback(
    (targetLabel: string) => {
      const nowStr = formatNowTime();
      setMetrics((prev) => ({
        ...prev,
        earlyCancels: prev.earlyCancels + 1,
        events: [
          {
            id: `ev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            timestamp: nowStr,
            eventType: 'early_cancel' as const,
            target: targetLabel,
            mode: isDemoMode ? ('demo_mouse' as const) : ('webcam' as const),
            durationSec: null,
            calibrationErrorPx: prev.calibrationErrorPx,
          },
          ...prev.events,
        ].slice(0, 200),
      }));
    },
    [isDemoMode]
  );

  const handleResetMetrics = useCallback(() => {
    setMetrics((prev) =>
      createInitialMetrics({
        calibrationAccuracy: prev.calibrationAccuracy,
        calibrationErrorPx: prev.calibrationErrorPx,
        lastCalibrationAt: prev.lastCalibrationAt,
      })
    );
  }, []);

  const handleStartNormal = () => {
    setIsDemoMode(false);
    setView('board');
  };

  const handleStartDemo = () => {
    setIsDemoMode(true);
    setView('board');
  };

  const handleGoHome = () => {
    setView('hero');
  };

  const handleTogglePause = useCallback(() => {
    if (trackingStatus === 'paused') {
      setTrackingStatus(statusBeforePause);
      if (webgazer.engineState === 'paused') {
        webgazer.resumeCamera();
      }
    } else {
      setStatusBeforePause(trackingStatus);
      setTrackingStatus('paused');
      if (webgazer.engineState === 'ready') {
        webgazer.pauseCamera();
      }
    }
  }, [trackingStatus, statusBeforePause, webgazer]);

  // Quick presenter shortcut: press Space on the Communication Board to instantly Pause/Resume eye tracking
  useEffect(() => {
    if (view !== 'board') return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code !== 'Space' || e.repeat) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      // Do not hijack Space while a modal dialog (Calibration / Settings / Metrics) is open
      if (document.querySelector('[role="dialog"]')) {
        return;
      }
      e.preventDefault();
      handleTogglePause();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [view, handleTogglePause]);

  const handleCompleteCalibration = (payload: CalibrationCompletionPayload) => {
    setTrackingStatus('calibrated');
    setStatusBeforePause('calibrated');
    setIsDemoMode(false);

    if (payload.switchToFourTileLayout) {
      setSettings((prev) => ({ ...prev, layout: '2x2' }));
    }

    setMetrics((prev) => ({
      ...prev,
      calibrationAccuracy: payload.accuracyPercent,
      calibrationErrorPx: payload.errorPx,
      lastCalibrationAt: formatNowTime(),
    }));
  };

  const handleTriggerPhrase = useCallback(
    (item: PhraseItem, triggerType: 'click' | 'dwell', durationMs?: number) => {
      pushSpokenMessage(item.spokenText, item.label, item.id, triggerType, durationMs);
    },
    [pushSpokenMessage]
  );

  const handleSpeakKeyboardText = useCallback(
    (text: string) => {
      pushSpokenMessage(text, 'Bàn phím tiếng Việt', 'keyboard', 'keyboard');
    },
    [pushSpokenMessage]
  );

  const handleReplay = () => {
    if (!currentMessage.trim()) return;
    speech.speak(currentMessage, {
      rate: settings.speechRate,
      pitch: settings.speechPitch,
      voiceURI: settings.voiceURI || undefined,
    });
    setMetrics((prev) => ({
      ...prev,
      totalSpoken: prev.totalSpoken + 1,
      replayCount: prev.replayCount + 1,
    }));
  };

  const handleSelectHistory = (entry: HistoryEntry) => {
    setCurrentMessage(entry.text);
    setCurrentLabel(entry.label);
    speech.speak(entry.text, {
      rate: settings.speechRate,
      pitch: settings.speechPitch,
      voiceURI: settings.voiceURI || undefined,
    });
    setMetrics((prev) => ({
      ...prev,
      totalSpoken: prev.totalSpoken + 1,
      replayCount: prev.replayCount + 1,
    }));
  };

  if (view === 'hero') {
    return (
      <HeroScreen
        onStartNormal={handleStartNormal}
        onStartDemo={handleStartDemo}
      />
    );
  }

  return (
    <CommunicationBoard
      status={trackingStatus}
      isDemoMode={isDemoMode}
      settings={settings}
      metrics={metrics}
      currentMessage={currentMessage}
      currentLabel={currentLabel}
      selectedTileId={selectedTileId}
      isSpeaking={speech.isSpeaking}
      isSpeechSupported={speech.isSupported}
      voicesLoaded={speech.voicesLoaded}
      hasVietnameseVoice={speech.hasVietnameseVoice}
      activeVoiceName={speech.activeVoiceName}
      vietnameseVoices={speech.vietnameseVoices}
      allVoices={speech.voices}
      history={history}
      gazeRef={webgazer.gazeRef}
      engineState={webgazer.engineState}
      faceDetected={webgazer.faceDetected}
      cameraError={webgazer.cameraError}
      onEnsureCamera={webgazer.startCamera}
      onClearCalibrationData={webgazer.clearCalibrationData}
      onRecordCalibrationSample={webgazer.recordCalibrationSample}
      onGoHome={handleGoHome}
      onTogglePause={handleTogglePause}
      onToggleDemoMode={() => setIsDemoMode((prev) => !prev)}
      onEnableDemoMode={() => setIsDemoMode(true)}
      onCompleteCalibration={handleCompleteCalibration}
      onUpdateSettings={setSettings}
      onTriggerPhrase={handleTriggerPhrase}
      onRecordGazeKeySelection={handleRecordGazeKeySelection}
      onRecordEarlyCancel={handleRecordEarlyCancel}
      onResetMetrics={handleResetMetrics}
      onSpeakKeyboardText={handleSpeakKeyboardText}
      onReplay={handleReplay}
      onStopSpeaking={speech.stop}
      onSelectHistory={handleSelectHistory}
    />
  );
}

export default App;
