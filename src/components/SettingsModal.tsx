import { Grid2X2, LayoutGrid, Sliders, Volume2, X } from 'lucide-react';
import type { AppSettings, BoardLayout } from '../types';

interface SettingsModalProps {
  isOpen: boolean;
  settings: AppSettings;
  vietnameseVoices: SpeechSynthesisVoice[];
  allVoices: SpeechSynthesisVoice[];
  onClose: () => void;
  onChange: (next: AppSettings) => void;
}

export function SettingsModal({
  isOpen,
  settings,
  vietnameseVoices,
  allVoices,
  onClose,
  onChange,
}: SettingsModalProps) {
  if (!isOpen) return null;

  const setLayout = (layout: BoardLayout) => {
    onChange({ ...settings, layout });
  };

  const voiceList = vietnameseVoices.length > 0 ? vietnameseVoices : allVoices;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1F3A]/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Cài đặt hệ thống EyeSpeak AI"
    >
      <div className="animate-view-enter w-full max-w-xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between bg-[#0B1F3A] px-6 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <Sliders className="h-5 w-5 text-[#00C2FF]" />
            <h2 className="text-lg font-extrabold">Cài đặt giao tiếp & giọng nói</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl bg-white/10 text-white transition hover:bg-white/20"
            aria-label="Đóng cài đặt"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="max-h-[78vh] space-y-6 overflow-y-auto p-6">
          {/* Grid Layout Selection */}
          <div>
            <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-500">
              Bố cục lưới ô giao tiếp
            </label>
            <div className="mt-2.5 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setLayout('2x3')}
                className={`flex cursor-pointer flex-col items-start gap-2 rounded-2xl border-2 p-4 text-left transition ${
                  settings.layout === '2x3'
                    ? 'border-[#126EBD] bg-[#126EBD]/6 shadow-sm'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#126EBD]/12 text-[#126EBD]">
                  <LayoutGrid className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-extrabold text-[#0B1F3A]">6 ô tiêu chuẩn (2×3)</p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Hiển thị đầy đủ 6 nhu cầu cùng lúc
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setLayout('2x2')}
                className={`flex cursor-pointer flex-col items-start gap-2 rounded-2xl border-2 p-4 text-left transition ${
                  settings.layout === '2x2'
                    ? 'border-[#13A67B] bg-[#13A67B]/8 shadow-sm'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#13A67B]/14 text-[#13A67B]">
                  <Grid2X2 className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-extrabold text-[#0B1F3A]">4 ô lớn (2×2)</p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Kích thước siêu lớn, dễ tập trung ánh mắt
                  </p>
                </div>
              </button>
            </div>
          </div>

          {/* Dwell Time Slider */}
          <div className="rounded-2xl border border-slate-200 bg-[#F4F8FC] p-4">
            <div className="flex items-center justify-between">
              <label
                htmlFor="dwell-slider"
                className="text-sm font-extrabold text-[#0B1F3A]"
              >
                Thời gian giữ nhìn (Dwell Time)
              </label>
              <span className="rounded-full bg-[#126EBD] px-3 py-0.5 font-mono text-xs font-bold text-white">
                {(settings.dwellTimeMs / 1000).toFixed(1)}s
              </span>
            </div>
            <input
              id="dwell-slider"
              type="range"
              min={800}
              max={3000}
              step={100}
              value={settings.dwellTimeMs}
              onChange={(e) =>
                onChange({ ...settings, dwellTimeMs: Number(e.target.value) })
              }
              className="mt-3 w-full accent-[#126EBD]"
            />
            <div className="mt-1 flex justify-between text-[11px] font-medium text-slate-500">
              <span>0.8s (Nhanh)</span>
              <span>1.5s (Khuyên dùng)</span>
              <span>3.0s (Chắc chắn)</span>
            </div>

            <div className="mt-3 rounded-xl border border-[#00C2FF]/30 bg-white/80 px-3 py-2 text-[11px] font-semibold text-slate-600">
              Thuật toán <strong>Smart Gaze</strong>: Lọc Median (7 mẫu) + One Euro (0.55 /
              0.003) + Hút mục tiêu &amp; Vùng đệm 30px + Ân hạn 350ms giảm mượt + Khóa lặp 2.5s.
            </div>

            <label className="mt-3 flex cursor-pointer items-center justify-between gap-3 border-t border-slate-200/80 pt-3">
              <div>
                <p className="text-sm font-bold text-[#0B1F3A]">
                  Hiển thị khung Camera WebGazer (140×105px)
                </p>
                <p className="text-xs text-slate-500">
                  Ẩn hoặc hiện khung xem trước khuôn mặt ở góc dưới bên phải mà không tắt webcam.
                </p>
              </div>
              <input
                type="checkbox"
                checked={settings.showCameraPreview}
                onChange={(e) =>
                  onChange({ ...settings, showCameraPreview: e.target.checked })
                }
                className="h-5 w-5 accent-[#126EBD]"
              />
            </label>
          </div>

          {/* Speech Voice & Rate */}
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4">
            <div className="flex items-center gap-2 text-sm font-extrabold text-[#0B1F3A]">
              <Volume2 className="h-4 w-4 text-[#126EBD]" />
              <span>Cấu hình giọng đọc Web Speech API</span>
            </div>

            <div>
              <label
                htmlFor="voice-select"
                className="mb-1.5 block text-xs font-bold text-slate-600"
              >
                Giọng đọc ưu tiên (vi-VN)
              </label>
              <select
                id="voice-select"
                value={settings.voiceURI}
                onChange={(e) => onChange({ ...settings, voiceURI: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-[#F4F8FC] px-3.5 py-2.5 text-sm font-semibold text-[#0B1F3A] outline-none focus:border-[#126EBD]"
              >
                <option value="">Tự động chọn giọng tiếng Việt tốt nhất (vi-VN)</option>
                {voiceList.map((voice) => (
                  <option key={voice.voiceURI} value={voice.voiceURI}>
                    {voice.name} ({voice.lang})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <div className="flex justify-between text-xs font-bold text-slate-600">
                  <span>Tốc độ đọc</span>
                  <span className="font-mono text-[#126EBD]">
                    {settings.speechRate.toFixed(2)}x
                  </span>
                </div>
                <input
                  type="range"
                  min={0.7}
                  max={1.3}
                  step={0.05}
                  value={settings.speechRate}
                  onChange={(e) =>
                    onChange({ ...settings, speechRate: Number(e.target.value) })
                  }
                  className="mt-2 w-full accent-[#126EBD]"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs font-bold text-slate-600">
                  <span>Cao độ giọng</span>
                  <span className="font-mono text-[#126EBD]">
                    {settings.speechPitch.toFixed(2)}
                  </span>
                </div>
                <input
                  type="range"
                  min={0.8}
                  max={1.25}
                  step={0.05}
                  value={settings.speechPitch}
                  onChange={(e) =>
                    onChange({ ...settings, speechPitch: Number(e.target.value) })
                  }
                  className="mt-2 w-full accent-[#126EBD]"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end border-t border-slate-200 bg-[#F4F8FC] px-6 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-xl bg-[#126EBD] px-5 py-2.5 text-sm font-extrabold text-white transition hover:bg-[#0E5DA2]"
          >
            Xong
          </button>
        </div>
      </div>
    </div>
  );
}
