import {
  Activity,
  Crosshair,
  Eye,
  MousePointerClick,
  PauseCircle,
  PlayCircle,
  Settings,
} from 'lucide-react';
import type { TrackingStatus } from '../types';

interface TopNavBarProps {
  status: TrackingStatus;
  isDemoMode: boolean;
  onGoHome: () => void;
  onOpenCalibration: () => void;
  onTogglePause: () => void;
  onOpenSettings: () => void;
  onOpenMetrics: () => void;
  onToggleDemoMode: () => void;
}

const STATUS_META: Record<
  TrackingStatus,
  { label: string; dotClass: string; pillClass: string }
> = {
  uncalibrated: {
    label: 'Chưa hiệu chuẩn',
    dotClass: 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.9)]',
    pillClass: 'border-amber-400/35 bg-amber-400/12 text-amber-200',
  },
  calibrated: {
    label: 'Đã hiệu chuẩn',
    dotClass: 'bg-[#13A67B] shadow-[0_0_8px_rgba(19,166,123,0.95)]',
    pillClass: 'border-[#13A67B]/45 bg-[#13A67B]/18 text-emerald-200',
  },
  paused: {
    label: 'Đang tạm dừng',
    dotClass: 'bg-rose-400 shadow-[0_0_8px_rgba(251,113,133,0.9)]',
    pillClass: 'border-rose-400/40 bg-rose-400/15 text-rose-200',
  },
};

export function TopNavBar({
  status,
  isDemoMode,
  onGoHome,
  onOpenCalibration,
  onTogglePause,
  onOpenSettings,
  onOpenMetrics,
  onToggleDemoMode,
}: TopNavBarProps) {
  const statusInfo = STATUS_META[status];
  const isPaused = status === 'paused';

  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0B1F3A] text-white shadow-lg shadow-[#0B1F3A]/20">
      <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        {/* Left: Logo + Status Pill */}
        <div className="flex items-center gap-3 sm:gap-4">
          <button
            type="button"
            onClick={onGoHome}
            title="Quay lại màn hình mở đầu"
            className="group flex cursor-pointer items-center gap-2.5 rounded-xl pr-2 text-left transition hover:opacity-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00C2FF]"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#126EBD] to-[#00C2FF] text-white shadow-md shadow-[#00C2FF]/20 transition-transform duration-200 group-hover:scale-105">
              <Eye className="h-5 w-5" />
            </div>
            <div>
              <span className="block text-base font-extrabold leading-tight tracking-tight text-white">
                EyeSpeak <span className="text-[#00C2FF]">AI</span>
              </span>
              <span className="block text-[10px] font-medium tracking-wider text-slate-300">
                Quay lại trang mở đầu
              </span>
            </div>
          </button>

          {/* Status Pill */}
          <div
            className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-bold tracking-wide ${statusInfo.pillClass}`}
          >
            <span className={`h-2 w-2 rounded-full ${statusInfo.dotClass}`} />
            <span>{statusInfo.label}</span>
          </div>
        </div>

        {/* Right: Action Buttons & Demo Toggle */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenCalibration}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#00C2FF]/35 bg-[#126EBD]/90 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#126EBD] hover:shadow-[#00C2FF]/20 sm:text-sm"
          >
            <Crosshair className="h-4 w-4 text-[#00C2FF]" />
            <span>Hiệu chuẩn 9 điểm</span>
          </button>

          <button
            type="button"
            onClick={onTogglePause}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition sm:text-sm ${
              isPaused
                ? 'border-[#13A67B]/50 bg-[#13A67B] text-white hover:bg-[#108E69]'
                : 'border-white/15 bg-white/10 text-white hover:bg-white/15'
            }`}
          >
            {isPaused ? (
              <>
                <PlayCircle className="h-4 w-4" />
                <span>Tiếp tục mắt</span>
              </>
            ) : (
              <>
                <PauseCircle className="h-4 w-4 text-rose-300" />
                <span>Tạm dừng mắt</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-white/15 sm:text-sm"
          >
            <Settings className="h-4 w-4 text-slate-200" />
            <span>Cài đặt</span>
          </button>

          <button
            type="button"
            onClick={onOpenMetrics}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-white/15 sm:text-sm"
          >
            <Activity className="h-4 w-4 text-[#00C2FF]" />
            <span>Số liệu thực nghiệm</span>
          </button>

          {/* Demo Mouse Mode Switch */}
          <button
            type="button"
            role="switch"
            aria-checked={isDemoMode}
            onClick={onToggleDemoMode}
            className={`ml-0.5 inline-flex cursor-pointer items-center gap-2.5 rounded-full border px-3.5 py-1.5 text-xs font-bold transition sm:text-sm ${
              isDemoMode
                ? 'border-orange-400/75 bg-orange-500/25 text-orange-100'
                : 'border-white/15 bg-white/5 text-slate-200 hover:bg-white/10'
            }`}
          >
            <MousePointerClick
              className={`h-4 w-4 ${isDemoMode ? 'text-orange-300' : 'text-slate-300'}`}
            />
            <span>Chế độ Demo (Chuột)</span>
            <span
              className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                isDemoMode ? 'bg-orange-500' : 'bg-slate-600'
              }`}
            >
              <span
                className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform ${
                  isDemoMode ? 'translate-x-4.5' : 'translate-x-1'
                }`}
              />
            </span>
          </button>
        </div>
      </div>

      {/* Transparent Orange Demo Banner right on the Header Bar */}
      {isDemoMode && (
        <div className="border-t border-orange-400/40 bg-gradient-to-r from-orange-600 via-amber-500 to-orange-600 px-4 py-1.5 text-center text-white shadow-inner">
          <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-center gap-2 text-xs font-extrabold tracking-wide sm:text-[13px]">
            <MousePointerClick className="h-4 w-4 shrink-0" />
            <span>CHẾ ĐỘ MÔ PHỎNG (CHUỘT)</span>
            <span className="hidden opacity-85 sm:inline">•</span>
            <span className="font-semibold text-orange-50">
              Tọa độ chuột đang chạy qua thuật toán Smart Gaze (Median 5 + One Euro + Giữ nhìn)
            </span>
          </div>
        </div>
      )}
    </header>
  );
}
