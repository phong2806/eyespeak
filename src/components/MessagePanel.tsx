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

  return (
    <aside
      className="flex h-full flex-col gap-4"
      aria-label="Bảng hiển thị thông điệp và lịch sử đọc"
    >
      {/* Prominent THÔNG ĐIỆP Card */}
      <section className="relative flex flex-col overflow-hidden rounded-3xl border-2 border-[#126EBD]/20 bg-white p-5 shadow-lg shadow-[#0B1F3A]/[0.07] sm:p-6">
        {/* Top Accent Strip */}
        <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-[#126EBD] via-[#00C2FF] to-[#13A67B]" />

        <div className="flex items-center justify-between gap-2 pt-1">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0B1F3A] text-[#00C2FF]">
              <MessageSquareText className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#126EBD]">
                THÔNG ĐIỆP
              </h2>
              <p className="text-[11px] font-medium text-slate-500">
                {currentLabel || 'Chờ chọn nhu cầu giao tiếp'}
              </p>
            </div>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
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
        <div className="mt-4 flex min-h-[145px] items-center justify-center rounded-2xl border border-slate-200/80 bg-gradient-to-br from-[#F4F8FC] to-white p-5 text-center shadow-inner">
          {hasMessage ? (
            <p className="text-2xl leading-snug font-extrabold tracking-tight text-[#0B1F3A] sm:text-[1.75rem]">
              “{currentMessage}”
            </p>
          ) : (
            <div className="space-y-1.5">
              <p className="text-lg font-bold text-slate-400">
                Chọn một ô bên trái để bắt đầu nói
              </p>
              <p className="text-xs font-medium text-slate-400">
                Giọng tiếng Việt (vi-VN) sẽ tự động phát ngay khi kích hoạt
              </p>
            </div>
          )}
        </div>

        {/* Soundwave Animation */}
        <div className="mt-4">
          <SoundwaveVisualizer isActive={isSpeaking} />
        </div>

        {/* Replay / Stop Controls */}
        <div className="mt-4 flex items-center gap-2.5">
          <button
            type="button"
            disabled={!hasMessage}
            onClick={onReplay}
            className={`flex flex-1 items-center justify-center gap-2 rounded-2xl px-4 py-3.5 text-sm font-extrabold transition ${
              hasMessage
                ? 'cursor-pointer bg-[#126EBD] text-white shadow-md shadow-[#126EBD]/25 hover:bg-[#0E5DA2]'
                : 'cursor-not-allowed bg-slate-200 text-slate-400'
            }`}
          >
            <RotateCcw className="h-4 w-4" />
            <span>Đọc lại</span>
          </button>

          {isSpeaking && (
            <button
              type="button"
              onClick={onStopSpeaking}
              title="Dừng phát giọng nói"
              className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3.5 text-sm font-bold text-rose-600 transition hover:bg-rose-100"
            >
              <Square className="h-4 w-4 fill-current" />
              <span>Dừng</span>
            </button>
          )}
        </div>

        <div className="mt-3 flex items-center justify-between text-[11px] font-medium text-slate-500">
          <span className="inline-flex items-center gap-1 truncate">
            <Volume2 className="h-3.5 w-3.5 shrink-0 text-[#126EBD]" />
            <span className="truncate">{activeVoiceName}</span>
          </span>
        </div>

        {/* Helpful non-intrusive notice when vi-VN voice is missing on the computer */}
        {showMissingVoiceHint && (
          <div className="mt-3 rounded-2xl border border-amber-300/80 bg-amber-50/85 p-3 text-left text-xs text-amber-950">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-2">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <p className="leading-snug font-bold">
                  {!isSpeechSupported
                    ? 'Trình duyệt không hỗ trợ đọc giọng nói (Web Speech API).'
                    : 'Máy tính chưa có sẵn giọng đọc tiếng Việt (vi-VN).'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowVoiceGuide((prev) => !prev)}
                className="inline-flex shrink-0 cursor-pointer items-center gap-0.5 rounded-lg bg-white/90 px-2 py-1 text-[11px] font-extrabold text-[#126EBD] shadow-2xs transition hover:bg-white"
              >
                <span>{showVoiceGuide ? 'Ẩn' : 'Hướng dẫn'}</span>
                {showVoiceGuide ? (
                  <ChevronUp className="h-3 w-3" />
                ) : (
                  <ChevronDown className="h-3 w-3" />
                )}
              </button>
            </div>

            {showVoiceGuide && (
              <ol className="mt-2 list-decimal space-y-1 pl-5 text-[11px] leading-relaxed font-medium text-amber-900">
                <li>
                  <strong>Khuyên dùng nhanh:</strong> Mở ứng dụng bằng{' '}
                  <strong>Microsoft Edge</strong> để có sẵn giọng{' '}
                  <em>HoaiMy / NamMinh (vi-VN)</em> rất tự nhiên.
                </li>
                <li>
                  <strong>Cài trên Windows 10/11:</strong> Vào{' '}
                  <em>Settings → Time &amp; language → Speech → Add voices</em>, chọn{' '}
                  <strong>Vietnamese (Tiếng Việt)</strong> rồi tải lại trang.
                </li>
              </ol>
            )}
          </div>
        )}
      </section>

      {/* Recent History (4 most recent sentences) */}
      <section className="flex flex-1 flex-col rounded-3xl border border-slate-200/85 bg-white p-5 shadow-md shadow-[#0B1F3A]/[0.04]">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-[#126EBD]" />
            <h3 className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#0B1F3A]">
              Lịch sử 4 câu gần nhất
            </h3>
          </div>
          <span className="rounded-full bg-[#F4F8FC] px-2.5 py-0.5 font-mono text-xs font-bold text-[#126EBD]">
            {history.length}/4
          </span>
        </div>

        {history.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-[#F4F8FC]/60 px-4 py-6 text-center">
            <p className="text-sm font-semibold text-slate-500">Chưa có câu nào được phát</p>
            <p className="mt-1 text-xs text-slate-400">
              4 câu thoại gần nhất sẽ hiển thị tại đây để đọc lại nhanh.
            </p>
          </div>
        ) : (
          <ul className="space-y-2">
            {history.map((entry) => (
              <li key={entry.id}>
                <button
                  type="button"
                  onClick={() => onSelectHistory(entry)}
                  className="group flex w-full cursor-pointer items-start justify-between gap-3 rounded-2xl border border-slate-200/80 bg-[#F4F8FC]/65 px-3.5 py-2.5 text-left transition hover:border-[#126EBD]/45 hover:bg-white hover:shadow-sm"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-[#0B1F3A] group-hover:text-[#126EBD]">
                      {entry.text}
                    </p>
                    <div className="mt-1 flex items-center gap-2 text-[11px] font-medium text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {entry.timestamp}
                      </span>
                      <span>•</span>
                      <span>{entry.label}</span>
                    </div>
                  </div>
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-white text-[#126EBD] shadow-xs transition group-hover:bg-[#126EBD] group-hover:text-white">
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
