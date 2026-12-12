import { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Clock,
  History,
  Info,
  MessageSquareText,
  RotateCcw,
  Square,
  Volume2,
} from 'lucide-react';
import type { HistoryEntry } from '../types';
import { SoundwaveVisualizer } from './SoundwaveVisualizer';

interface MessagePanelProps {
  currentMessage: string;
  currentLabel: string;
  isSpeaking: boolean;
  isSpeechSupported: boolean;
  voicesLoaded: boolean;
  hasVietnameseVoice: boolean;
  activeVoiceName: string;
  history: HistoryEntry[];
  onReplay: () => void;
  onStopSpeaking: () => void;
  onSelectHistory: (entry: HistoryEntry) => void;
}

export function MessagePanel({
  currentMessage,
  currentLabel,
  isSpeaking,
  isSpeechSupported,
  voicesLoaded,
  hasVietnameseVoice,
  activeVoiceName,
  history,
  onReplay,
  onStopSpeaking,
  onSelectHistory,
}: MessagePanelProps) {
  const [showVoiceGuide, setShowVoiceGuide] = useState(false);
  const hasMessage = currentMessage.trim().length > 0;
  const showMissingVoiceHint =
    voicesLoaded && (!isSpeechSupported || !hasVietnameseVoice);

  // Limit to 3 compact recent sentences so right column never overflows 100dvh
  const recentHistory = history.slice(0, 3);

  return (
    <aside
      className="flex h-full min-h-0 flex-col justify-between gap-3 overflow-hidden"
      aria-label="Bảng hiển thị thông điệp và lịch sử đọc"
    >
      {/* Prominent THÔNG ĐIỆP Card */}
      <section className="relative flex min-h-0 flex-[1.2] flex-col justify-between overflow-hidden rounded-3xl border-2 border-[#126EBD]/20 bg-white p-4 shadow-lg shadow-[#0B1F3A]/[0.07] xl:p-5">
        <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-[#126EBD] via-[#00C2FF] to-[#13A67B]" />

        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-2 pt-0.5">
          <div className="flex min-w-0 items-center gap-2">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#0B1F3A] text-[#00C2FF]">
              <MessageSquareText className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h2 className="whitespace-nowrap text-xs font-extrabold uppercase tracking-[0.16em] text-[#126EBD]">
                THÔNG ĐIỆP
              </h2>
              <p className="truncate text-[11px] font-medium text-slate-500">
                {currentLabel || 'Chờ chọn nhu cầu'}
              </p>
            </div>
          </div>

          <span
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ${
              isSpeaking
                ? 'bg-[#13A67B]/15 text-[#0E7E5D]'
                : 'bg-slate-100 text-slate-600'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                isSpeaking ? 'animate-ping bg-[#13A67B]' : 'bg-slate-400'
              }`}
            />
            {isSpeaking ? 'Đang phát' : 'Sẵn sàng'}
          </span>
        </div>

        {/* Large Message Display Box */}
        <div className="my-2.5 flex min-h-0 flex-1 items-center justify-center rounded-2xl border border-slate-200/80 bg-gradient-to-br from-[#F4F8FC] to-white px-4 py-3 text-center shadow-inner">
          {hasMessage ? (
            <p className="line-clamp-3 text-xl leading-snug font-extrabold tracking-tight text-[#0B1F3A] xl:text-2xl">
              “{currentMessage}”
            </p>
          ) : (
            <div className="space-y-1">
              <p className="text-base font-bold text-slate-400 xl:text-lg">
                Nhìn vào ô bên trái để bắt đầu nói
              </p>
              <p className="text-[11px] font-medium text-slate-400">
                Tự động phát giọng tiếng Việt (vi-VN)
              </p>
            </div>
          )}
        </div>

        {/* Soundwave + Replay + Voice Info */}
        <div className="shrink-0 space-y-2.5">
          <SoundwaveVisualizer isActive={isSpeaking} />

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!hasMessage}
              data-gaze-tile={hasMessage ? 'board:action:replay' : undefined}
              data-gaze-solid="true"
              onClick={onReplay}
              className={`relative flex flex-1 items-center justify-center gap-2 overflow-hidden rounded-2xl border-2 border-transparent px-4 py-2.5 text-sm font-extrabold transition ${
                hasMessage
                  ? 'cursor-pointer bg-[#126EBD] text-white shadow-md shadow-[#126EBD]/25 hover:bg-[#0E5DA2]'
                  : 'cursor-not-allowed bg-slate-200 text-slate-400'
              }`}
            >
              <RotateCcw className="h-4 w-4 shrink-0" />
              <span className="whitespace-nowrap">Đọc lại</span>
              {hasMessage && (
                <span
                  data-gaze-progress="board:action:replay"
                  className="pointer-events-none absolute bottom-0 left-0 h-1.5 bg-[#00C2FF]"
                  style={{ width: '0%' }}
                />
              )}
            </button>

            {isSpeaking && (
              <button
                type="button"
                onClick={onStopSpeaking}
                title="Dừng phát giọng nói"
                className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-bold text-rose-600 transition hover:bg-rose-100"
              >
                <Square className="h-4 w-4 fill-current" />
                <span>Dừng</span>
              </button>
            )}
          </div>

          <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-slate-500">
            <span className="inline-flex min-w-0 items-center gap-1 truncate">
              <Volume2 className="h-3.5 w-3.5 shrink-0 text-[#126EBD]" />
              <span className="truncate">{activeVoiceName}</span>
            </span>

            {showMissingVoiceHint && (
              <button
                type="button"
                onClick={() => setShowVoiceGuide((prev) => !prev)}
                className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2 py-0.5 text-[10px] font-extrabold text-amber-800 transition hover:bg-amber-100"
              >
                <Info className="h-3 w-3" />
                <span>Chưa có vi-VN</span>
                {showVoiceGuide ? (
                  <ChevronUp className="h-3 w-3" />
                ) : (
                  <ChevronDown className="h-3 w-3" />
                )}
              </button>
            )}
          </div>

          {showMissingVoiceHint && showVoiceGuide && (
            <div className="rounded-xl border border-amber-300/80 bg-amber-50 p-2.5 text-[11px] leading-snug text-amber-950">
              <p className="font-bold">Cách bật giọng tiếng Việt (vi-VN):</p>
              <p className="mt-1">
                1) Mở bằng <strong>Microsoft Edge</strong> (có sẵn giọng <em>HoaiMy/NamMinh</em>).
                2) Hoặc vào <em>Windows Settings → Time &amp; language → Speech → Add voices → Vietnamese</em>.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Compact Recent History (max 3 sentences, truncated — never overflows 100dvh) */}
      <section className="flex min-h-0 flex-[0.85] flex-col overflow-hidden rounded-3xl border border-slate-200/85 bg-white p-4 shadow-md shadow-[#0B1F3A]/[0.04]">
        <div className="mb-2 flex shrink-0 items-center justify-between">
          <div className="flex items-center gap-1.5">
            <History className="h-4 w-4 text-[#126EBD]" />
            <h3 className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#0B1F3A]">
              Lịch sử 3 câu gần nhất
            </h3>
          </div>
          <span className="rounded-full bg-[#F4F8FC] px-2 py-0.5 font-mono text-[11px] font-bold text-[#126EBD]">
            {recentHistory.length}/3
          </span>
        </div>

        {recentHistory.length === 0 ? (
          <div className="flex flex-1 min-h-0 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-[#F4F8FC]/60 px-3 text-center">
            <p className="text-xs font-semibold text-slate-500">Chưa có câu nào được phát</p>
            <p className="mt-0.5 text-[11px] text-slate-400">
              3 câu thoại gần nhất sẽ hiển thị gọn tại đây.
            </p>
          </div>
        ) : (
          <ul className="flex flex-1 min-h-0 flex-col justify-start gap-1.5 overflow-hidden">
            {recentHistory.map((entry) => (
              <li key={entry.id} className="shrink-0">
                <button
                  type="button"
                  onClick={() => onSelectHistory(entry)}
                  className="group flex w-full cursor-pointer items-center justify-between gap-2.5 rounded-xl border border-slate-200/80 bg-[#F4F8FC]/65 px-3 py-2 text-left transition hover:border-[#126EBD]/45 hover:bg-white"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-[#0B1F3A] group-hover:text-[#126EBD] xl:text-sm">
                      {entry.text}
                    </p>
                    <div className="mt-0.5 flex items-center gap-1.5 text-[10px] font-medium text-slate-500">
                      <Clock className="h-2.5 w-2.5 shrink-0" />
                      <span>{entry.timestamp}</span>
                      <span>•</span>
                      <span className="truncate">{entry.label}</span>
                    </div>
                  </div>
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white text-[#126EBD] shadow-2xs transition group-hover:bg-[#126EBD] group-hover:text-white">
                    <Volume2 className="h-3.5 w-3.5" />
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </aside>
  );
}
