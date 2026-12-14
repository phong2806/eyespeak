import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Delete,
  Space,
  Sparkles,
  Trash2,
  Volume2,
} from 'lucide-react';

export interface KeyboardGazeAction {
  id: string;
  label: string;
}

interface VietnameseKeyboardModalProps {
  isOpen: boolean;
  isDemoMode: boolean;
  dwellTimeMs: number;
  lastGazeKeyEvent: { tileId: string; seq: number } | null;
  onClose: () => void;
  onSpeakText: (text: string) => void;
}

const QUICK_WORD_SUGGESTIONS = [
  'Tôi',
  'muốn',
  'cần',
  'cảm ơn',
  'xin lỗi',
  'đau',
  'nóng',
  'lạnh',
] as const;

type ToneKey = 'sac' | 'huyen' | 'hoi' | 'nga' | 'nang';

interface KeyDef {
  id: string;
  label: string;
  sublabel?: string;
  kind: 'char' | 'tone';
  value: string;
}

// 2 roomy pages (18 large widely-spaced keys per page in a 6x3 grid)
const PAGE_1_KEYS: KeyDef[] = [
  { id: 'kb:char:a', label: 'A', kind: 'char', value: 'a' },
  { id: 'kb:char:aw', label: 'Ă', kind: 'char', value: 'ă' },
  { id: 'kb:char:aa', label: 'Â', kind: 'char', value: 'â' },
  { id: 'kb:char:b', label: 'B', kind: 'char', value: 'b' },
  { id: 'kb:char:c', label: 'C', kind: 'char', value: 'c' },
  { id: 'kb:char:d', label: 'D', kind: 'char', value: 'd' },
  { id: 'kb:char:dd', label: 'Đ', kind: 'char', value: 'đ' },
  { id: 'kb:char:e', label: 'E', kind: 'char', value: 'e' },
  { id: 'kb:char:ee', label: 'Ê', kind: 'char', value: 'ê' },
  { id: 'kb:char:g', label: 'G', kind: 'char', value: 'g' },
  { id: 'kb:char:h', label: 'H', kind: 'char', value: 'h' },
  { id: 'kb:char:i', label: 'I', kind: 'char', value: 'i' },
  { id: 'kb:char:k', label: 'K', kind: 'char', value: 'k' },
  { id: 'kb:char:l', label: 'L', kind: 'char', value: 'l' },
  { id: 'kb:char:m', label: 'M', kind: 'char', value: 'm' },
  { id: 'kb:char:n', label: 'N', kind: 'char', value: 'n' },
  { id: 'kb:char:comma', label: ',', sublabel: 'Phẩy', kind: 'char', value: ', ' },
  { id: 'kb:char:dot', label: '.', sublabel: 'Chấm', kind: 'char', value: '. ' },
];

const PAGE_2_KEYS: KeyDef[] = [
  { id: 'kb:char:o', label: 'O', kind: 'char', value: 'o' },
  { id: 'kb:char:oo', label: 'Ô', kind: 'char', value: 'ô' },
  { id: 'kb:char:ow', label: 'Ơ', kind: 'char', value: 'ơ' },
  { id: 'kb:char:p', label: 'P', kind: 'char', value: 'p' },
  { id: 'kb:char:q', label: 'Q', kind: 'char', value: 'q' },
  { id: 'kb:char:r', label: 'R', kind: 'char', value: 'r' },
  { id: 'kb:char:s', label: 'S', kind: 'char', value: 's' },
  { id: 'kb:char:t', label: 'T', kind: 'char', value: 't' },
  { id: 'kb:char:u', label: 'U', kind: 'char', value: 'u' },
  { id: 'kb:char:uw', label: 'Ư', kind: 'char', value: 'ư' },
  { id: 'kb:char:v', label: 'V', kind: 'char', value: 'v' },
  { id: 'kb:char:x', label: 'X', kind: 'char', value: 'x' },
  { id: 'kb:char:y', label: 'Y', kind: 'char', value: 'y' },
  { id: 'kb:tone:sac', label: 'á', sublabel: 'Sắc', kind: 'tone', value: 'sac' },
  { id: 'kb:tone:huyen', label: 'à', sublabel: 'Huyền', kind: 'tone', value: 'huyen' },
  { id: 'kb:tone:hoi', label: 'ả', sublabel: 'Hỏi', kind: 'tone', value: 'hoi' },
  { id: 'kb:tone:nga', label: 'ã', sublabel: 'Ngã', kind: 'tone', value: 'nga' },
  { id: 'kb:tone:nang', label: 'ạ', sublabel: 'Nặng', kind: 'tone', value: 'nang' },
];

const TONE_MAP: Record<string, Record<ToneKey, string>> = {
  a: { sac: 'á', huyen: 'à', hoi: 'ả', nga: 'ã', nang: 'ạ' },
  ă: { sac: 'ắ', huyen: 'ằ', hoi: 'ẳ', nga: 'ẵ', nang: 'ặ' },
  â: { sac: 'ấ', huyen: 'ầ', hoi: 'ẩ', nga: 'ẫ', nang: 'ậ' },
  e: { sac: 'é', huyen: 'è', hoi: 'ẻ', nga: 'ẽ', nang: 'ẹ' },
  ê: { sac: 'ế', huyen: 'ề', hoi: 'ể', nga: 'ễ', nang: 'ệ' },
  i: { sac: 'í', huyen: 'ì', hoi: 'ỉ', nga: 'ĩ', nang: 'ị' },
  o: { sac: 'ó', huyen: 'ò', hoi: 'ỏ', nga: 'õ', nang: 'ọ' },
  ô: { sac: 'ố', huyen: 'ồ', hoi: 'ổ', nga: 'ỗ', nang: 'ộ' },
  ơ: { sac: 'ớ', huyen: 'ờ', hoi: 'ở', nga: 'ỡ', nang: 'ợ' },
  u: { sac: 'ú', huyen: 'ù', hoi: 'ủ', nga: 'ũ', nang: 'ụ' },
  ư: { sac: 'ứ', huyen: 'ừ', hoi: 'ử', nga: 'ữ', nang: 'ự' },
  y: { sac: 'ý', huyen: 'ỳ', hoi: 'ỷ', nga: 'ỹ', nang: 'ỵ' },
};

function applyToneToLastVowel(input: string, tone: ToneKey): string {
  if (!input) return input;
  const chars = Array.from(input);
  for (let i = chars.length - 1; i >= 0; i--) {
    if (chars[i] === ' ') break;
    const lower = chars[i].toLowerCase();
    const mapped = TONE_MAP[lower]?.[tone];
    if (mapped) {
      const isUpper = chars[i] !== lower;
      chars[i] = isUpper ? mapped.toUpperCase() : mapped;
      return chars.join('');
    }
  }
  return input;
}

export function describeKeyboardTileId(tileId: string): string {
  if (tileId.startsWith('kb:word:')) {
    return `Từ nhanh "${tileId.replace('kb:word:', '')}"`;
  }
  if (tileId === 'kb:action:space') return 'Phím Dấu cách';
  if (tileId === 'kb:action:backspace') return 'Phím Xóa';
  if (tileId === 'kb:action:speak') return 'Phím Đọc câu';
  if (tileId === 'kb:action:clear') return 'Phím Xóa hết';
  if (tileId === 'kb:action:back') return 'Quay lại bảng chính';
  if (tileId === 'kb:action:page1') return 'Bàn phím Trang 1';
  if (tileId === 'kb:action:page2') return 'Bàn phím Trang 2';
  const found = [...PAGE_1_KEYS, ...PAGE_2_KEYS].find((k) => k.id === tileId);
  if (found) {
    return found.kind === 'tone'
      ? `Dấu ${found.sublabel ?? found.label}`
      : `Phím "${found.label}"`;
  }
  return tileId;
}

export function VietnameseKeyboardModal({
  isOpen,
  isDemoMode,
  dwellTimeMs,
  lastGazeKeyEvent,
  onClose,
  onSpeakText,
}: VietnameseKeyboardModalProps) {
  const [text, setText] = useState('');
  const [page, setPage] = useState<0 | 1>(0);
  const [lastSpokenFeedback, setLastSpokenFeedback] = useState<string | null>(null);
  const outputScrollRef = useRef<HTMLDivElement | null>(null);

  // Always keep newly typed characters visible at the right end
  useEffect(() => {
    const el = outputScrollRef.current;
    if (el) {
      el.scrollLeft = el.scrollWidth;
    }
  }, [text]);

  const appendChar = useCallback((char: string) => {
    setText((prev) => {
      if (char === ', ' || char === '. ') {
        return prev.trimEnd() + char;
      }
      const shouldCapitalize = prev.length === 0 || /[.!?]\s+$/.test(prev);
      return prev + (shouldCapitalize ? char.toUpperCase() : char);
    });
  }, []);

  const appendQuickWord = useCallback((word: string) => {
    setText((prev) => {
      const trimmedEnd = prev.trimEnd();
      if (!trimmedEnd) {
        const cap = word.charAt(0).toUpperCase() + word.slice(1);
        return `${cap} `;
      }
      const endsSentence = /[.!?]$/.test(trimmedEnd);
      const formatted = endsSentence
        ? word.charAt(0).toUpperCase() + word.slice(1)
        : word.toLowerCase();
      return `${trimmedEnd} ${formatted} `;
    });
  }, []);

  const handleApplyTone = useCallback((tone: ToneKey) => {
    setText((prev) => applyToneToLastVowel(prev, tone));
  }, []);

  const handleBackspace = useCallback(() => {
    setText((prev) => {
      const arr = Array.from(prev);
      arr.pop();
      return arr.join('');
    });
  }, []);

  const handleSpeak = useCallback(() => {
    const trimmed = text.trim();
    if (!trimmed) return;
    onSpeakText(trimmed);
    setLastSpokenFeedback(trimmed);
    window.setTimeout(() => {
      setLastSpokenFeedback(null);
    }, 2600);
  }, [text, onSpeakText]);

  const executeTileById = useCallback(
    (tileId: string) => {
      if (tileId.startsWith('kb:word:')) {
        appendQuickWord(tileId.replace('kb:word:', ''));
        return;
      }
      if (tileId === 'kb:action:space') {
        setText((prev) => `${prev} `);
        return;
      }
      if (tileId === 'kb:action:backspace') {
        handleBackspace();
        return;
      }
      if (tileId === 'kb:action:clear') {
        setText('');
        return;
      }
      if (tileId === 'kb:action:speak') {
        handleSpeak();
        return;
      }
      if (tileId === 'kb:action:back') {
        onClose();
        return;
      }
      if (tileId === 'kb:action:page1') {
        setPage(0);
        return;
      }
      if (tileId === 'kb:action:page2') {
        setPage(1);
        return;
      }

      const keyDef = [...PAGE_1_KEYS, ...PAGE_2_KEYS].find((k) => k.id === tileId);
      if (keyDef) {
        if (keyDef.kind === 'tone') {
          handleApplyTone(keyDef.value as ToneKey);
        } else {
          appendChar(keyDef.value);
        }
      }
    },
    [appendChar, appendQuickWord, handleApplyTone, handleBackspace, handleSpeak, onClose]
  );

  // Trigger keyboard keys automatically when confirmed via Smart Gaze 1.5s dwell
  useEffect(() => {
    if (!isOpen || !lastGazeKeyEvent) return;
    if (!lastGazeKeyEvent.tileId.startsWith('kb:')) return;
    executeTileById(lastGazeKeyEvent.tileId);
  }, [isOpen, lastGazeKeyEvent, executeTileById]);

  if (!isOpen) return null;

  const activeKeys = page === 0 ? PAGE_1_KEYS : PAGE_2_KEYS;

  // In Demo (Mouse) mode, mouse follows Smart Gaze 1.5s dwell transparently.
  // In uncalibrated direct-click testing (non-demo), clicking still works immediately.
  const handleManualClick = (tileId: string) => {
    if (isDemoMode) return;
    executeTileById(tileId);
  };

  return (
    <div
      className="animate-view-enter flex h-full w-full min-h-0 flex-1 flex-col gap-2.5 overflow-hidden"
      role="region"
      aria-label="Bàn phím tiếng Việt điều khiển bằng ánh mắt"
    >
      <div className="mx-auto flex h-full w-full max-w-[1560px] min-h-0 flex-1 flex-col justify-between gap-2.5 overflow-hidden">
        {/* Top Composed Sentence Bar */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-[#126EBD]/25 bg-white px-4 py-2.5 shadow-sm">
          <div className="min-w-0 flex-1">
            <div className="mb-0.5 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-[#0B1F3A] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#00C2FF]">
                <Sparkles className="h-3 w-3" />
                Bàn phím mở rộng
              </span>
              <span className="text-[11px] font-semibold text-slate-500">
                Tính năng mở rộng (khuyên dùng với Demo / cảm biến hồng ngoại) • Giữ nhìn{' '}
                {(dwellTimeMs / 1000).toFixed(1)}s
              </span>
              {lastSpokenFeedback && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#13A67B]/15 px-2 py-0.5 text-[11px] font-bold text-[#0E7E5D]">
                  <CheckCircle2 className="h-3 w-3" />
                  Đang đọc!
                </span>
              )}
            </div>

            <div
              ref={outputScrollRef}
              className="flex min-h-[34px] items-center overflow-x-auto whitespace-nowrap text-xl font-extrabold tracking-tight text-[#0B1F3A] xl:text-2xl"
            >
              {text ? (
                <>
                  <span>{text}</span>
                  <span className="ml-0.5 inline-block h-6 w-0.5 shrink-0 animate-pulse bg-[#00C2FF] align-middle" />
                </>
              ) : (
                <span className="text-slate-400">
                  Nhìn vào từ gợi ý hoặc chữ cái bên dưới để ghép câu...
                </span>
              )}
            </div>
          </div>

          {/* Gaze-controllable Page Switcher (only the inactive page tab accepts gaze so active tab never re-triggers) */}
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              data-gaze-tile={page === 0 ? undefined : 'kb:action:page1'}
              data-gaze-solid={page === 0 ? 'true' : undefined}
              onClick={() => handleManualClick('kb:action:page1')}
              className={`relative flex items-center gap-1 overflow-hidden rounded-xl border-2 px-3.5 py-2 text-xs font-extrabold transition xl:text-sm ${
                page === 0
                  ? 'cursor-default border-[#126EBD] bg-[#126EBD] text-white shadow-sm'
                  : 'cursor-pointer border-slate-200 bg-[#F4F8FC] text-[#0B1F3A] hover:border-[#126EBD]/50'
              }`}
            >
              <ChevronLeft className="h-4 w-4 shrink-0" />
              <span className="whitespace-nowrap">Trang 1 (A–N)</span>
              {page !== 0 && (
                <span
                  data-gaze-progress="kb:action:page1"
                  className="pointer-events-none absolute bottom-0 left-0 h-1.5 bg-[#00C2FF]"
                  style={{ width: '0%' }}
                />
              )}
            </button>

            <button
              type="button"
              data-gaze-tile={page === 1 ? undefined : 'kb:action:page2'}
              data-gaze-solid={page === 1 ? 'true' : undefined}
              onClick={() => handleManualClick('kb:action:page2')}
              className={`relative flex items-center gap-1 overflow-hidden rounded-xl border-2 px-3.5 py-2 text-xs font-extrabold transition xl:text-sm ${
                page === 1
                  ? 'cursor-default border-[#126EBD] bg-[#126EBD] text-white shadow-sm'
                  : 'cursor-pointer border-slate-200 bg-[#F4F8FC] text-[#0B1F3A] hover:border-[#126EBD]/50'
              }`}
            >
              <span className="whitespace-nowrap">Trang 2 (O–Y &amp; Dấu)</span>
              <ChevronRight className="h-4 w-4 shrink-0" />
              {page !== 1 && (
                <span
                  data-gaze-progress="kb:action:page2"
                  className="pointer-events-none absolute bottom-0 left-0 h-1.5 bg-[#00C2FF]"
                  style={{ width: '0%' }}
                />
              )}
            </button>
          </div>
        </div>

        {/* Quick Vietnamese Word Suggestions Row */}
        <section className="shrink-0" aria-label="Gợi ý từ nhanh tiếng Việt">
          <div className="grid grid-cols-4 gap-2.5 lg:grid-cols-8">
            {QUICK_WORD_SUGGESTIONS.map((word) => {
              const id = `kb:word:${word}`;
              return (
                <button
                  key={id}
                  type="button"
                  data-gaze-tile={id}
                  onClick={() => handleManualClick(id)}
                  className="relative flex h-11 cursor-pointer items-center justify-center overflow-hidden rounded-2xl border-2 border-[#126EBD]/25 bg-white px-2 text-sm font-extrabold text-[#126EBD] shadow-xs transition hover:border-[#126EBD] xl:h-13 xl:text-base"
                >
                  <span className="truncate">{word}</span>
                  <span
                    data-gaze-cooldown-badge="true"
                    className="absolute top-1 right-1 rounded-full bg-[#13A67B] px-1.5 py-0.5 text-[9px] font-extrabold text-white"
                  >
                    ✓
                  </span>
                  <span
                    data-gaze-progress={id}
                    className="pointer-events-none absolute bottom-0 left-0 h-1.5 bg-gradient-to-r from-[#126EBD] via-[#00C2FF] to-[#13A67B]"
                    style={{ width: '0%' }}
                  />
                </button>
              );
            })}
          </div>
        </section>

        {/* Main Wide-Spaced Character & Tone Grid (6x3 = 18 keys filling 100% remaining height) */}
        <section className="min-h-0 flex-1" aria-label="Bàn phím chữ cái tiếng Việt">
          <div className="grid h-full grid-cols-6 grid-rows-3 gap-3 xl:gap-4">
            {activeKeys.map((keyDef) => {
              const isTone = keyDef.kind === 'tone';
              return (
                <button
                  key={keyDef.id}
                  type="button"
                  data-gaze-tile={keyDef.id}
                  onClick={() => handleManualClick(keyDef.id)}
                  className={`relative flex h-full min-h-0 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-2xl border-2 shadow-xs transition ${
                    isTone
                      ? 'border-[#13A67B]/35 bg-emerald-50/70 text-[#0E7E5D]'
                      : 'border-slate-200/95 bg-white text-[#0B1F3A]'
                  }`}
                >
                  <span className="text-2xl font-extrabold leading-none xl:text-3xl">
                    {keyDef.label}
                  </span>
                  {keyDef.sublabel && (
                    <span className="mt-1 text-[11px] font-bold opacity-80">
                      {keyDef.sublabel}
                    </span>
                  )}

                  <span
                    data-gaze-cooldown-badge="true"
                    className="absolute top-1 right-1.5 rounded-full bg-[#13A67B] px-1.5 py-0.5 text-[9px] font-extrabold text-white"
                  >
                    Đã chọn
                  </span>

                  <span
                    data-gaze-progress={keyDef.id}
                    className="pointer-events-none absolute bottom-0 left-0 h-2 bg-gradient-to-r from-[#126EBD] via-[#00C2FF] to-[#13A67B]"
                    style={{ width: '0%' }}
                  />
                </button>
              );
            })}
          </div>
        </section>

        {/* Bottom Large Action Buttons Row (All 5 required gaze-controllable actions) */}
        <section
          className="grid h-13 shrink-0 grid-cols-5 gap-3 xl:h-16"
          aria-label="Các nút chức năng bàn phím"
        >
          <button
            type="button"
            data-gaze-tile="kb:action:space"
            onClick={() => handleManualClick('kb:action:space')}
            className="relative flex h-full cursor-pointer items-center justify-center gap-2 overflow-hidden rounded-2xl border-2 border-slate-300 bg-white px-3 text-sm font-extrabold text-[#0B1F3A] shadow-xs transition xl:text-base"
          >
            <Space className="h-4 w-4 text-[#126EBD] xl:h-5 xl:w-5" />
            <span>Dấu cách</span>
            <span
              data-gaze-progress="kb:action:space"
              className="pointer-events-none absolute bottom-0 left-0 h-2 bg-[#00C2FF]"
              style={{ width: '0%' }}
            />
          </button>

          <button
            type="button"
            data-gaze-tile="kb:action:backspace"
            onClick={() => handleManualClick('kb:action:backspace')}
            className="relative flex h-full cursor-pointer items-center justify-center gap-2 overflow-hidden rounded-2xl border-2 border-amber-300 bg-amber-50 px-3 text-sm font-extrabold text-amber-900 shadow-xs transition xl:text-base"
          >
            <Delete className="h-4 w-4 text-amber-700 xl:h-5 xl:w-5" />
            <span>Xóa</span>
            <span
              data-gaze-progress="kb:action:backspace"
              className="pointer-events-none absolute bottom-0 left-0 h-2 bg-amber-500"
              style={{ width: '0%' }}
            />
          </button>

          <button
            type="button"
            data-gaze-tile="kb:action:speak"
            data-gaze-solid="true"
            onClick={() => handleManualClick('kb:action:speak')}
            className="relative flex h-full cursor-pointer items-center justify-center gap-2 overflow-hidden rounded-2xl border-2 border-[#13A67B] bg-[#13A67B] px-3 text-sm font-extrabold text-white shadow-md shadow-[#13A67B]/25 transition xl:text-base"
          >
            <Volume2 className="h-4 w-4 shrink-0 xl:h-5 xl:w-5" />
            <span className="whitespace-nowrap">Đọc câu</span>
            <span
              data-gaze-progress="kb:action:speak"
              className="pointer-events-none absolute bottom-0 left-0 h-2 bg-[#00C2FF]"
              style={{ width: '0%' }}
            />
          </button>

          <button
            type="button"
            data-gaze-tile="kb:action:clear"
            onClick={() => handleManualClick('kb:action:clear')}
            className="relative flex h-full cursor-pointer items-center justify-center gap-2 overflow-hidden rounded-2xl border-2 border-rose-300 bg-rose-50 px-3 text-sm font-extrabold text-rose-700 shadow-xs transition xl:text-base"
          >
            <Trash2 className="h-4 w-4 shrink-0 xl:h-5 xl:w-5" />
            <span className="whitespace-nowrap">Xóa hết</span>
            <span
              data-gaze-progress="kb:action:clear"
              className="pointer-events-none absolute bottom-0 left-0 h-2 bg-rose-500"
              style={{ width: '0%' }}
            />
          </button>

          <button
            type="button"
            data-gaze-tile="kb:action:back"
            data-gaze-solid="true"
            onClick={() => handleManualClick('kb:action:back')}
            className="relative flex h-full cursor-pointer items-center justify-center gap-1.5 overflow-hidden rounded-2xl border-2 border-[#0B1F3A] bg-[#0B1F3A] px-3 text-sm font-extrabold text-white shadow-md transition xl:text-base"
          >
            <ArrowLeft className="h-4 w-4 shrink-0 text-[#00C2FF] xl:h-5 xl:w-5" />
            <span className="whitespace-nowrap">Về bảng chính</span>
            <span
              data-gaze-progress="kb:action:back"
              className="pointer-events-none absolute bottom-0 left-0 h-2 bg-[#00C2FF]"
              style={{ width: '0%' }}
            />
          </button>
        </section>
      </div>
    </div>
  );
}
