import {
  Activity,
  Crosshair,
  Eye,
  Grid2X2,
  Keyboard,
  LayoutGrid,
  MousePointerClick,
  PauseCircle,
  PlayCircle,
  Settings,
} from 'lucide-react';
import type { BoardLayout, TrackingStatus } from '../types';

interface TopNavBarProps {
  status: TrackingStatus;
  layout: BoardLayout;
  isDemoMode: boolean;
  isKeyboardOpen: boolean;
  onGoHome: () => void;
  onOpenCalibration: () => void;
  onTogglePause: () => void;
  onToggleLayout: () => void;
  onToggleKeyboard: () => void;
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
  layout,
  isDemoMode,
  isKeyboardOpen,
  onGoHome,
  onOpenCalibration,
  onTogglePause,
  onToggleLayout,
  onToggleKeyboard,
  onOpenSettings,
  onOpenMetrics,
  onToggleDemoMode,
}: TopNavBarProps) {
  const statusInfo = STATUS_META[status];
  const isPaused = status === 'paused';
  const isFourTile = layout === '2x2';

  return (
    <header className="z-30 shrink-0 border-b border-white/10 bg-[#0B1F3A] text-white shadow-md shadow-[#0B1F3A]/20">
      <div className="mx-auto flex h-14 max-w-[1600px] items-center justify-between gap-2 px-3 sm:px-5">
        {/* Left: Logo + Status Pill */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
          <button
            type="button"
            onClick={onGoHome}
            title="Quay lại màn hình mở đầu"
            className="group flex cursor-pointer items-center gap-2 rounded-xl pr-1 text-left transition hover:opacity-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00C2FF]"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#126EBD] to-[#00C2FF] text-white shadow-sm transition-transform duration-200 group-hover:scale-105 xl:h-9 xl:w-9">
              <Eye className="h-4.5 w-4.5 xl:h-5 xl:w-5" />
            </div>
            <span className="hidden whitespace-nowrap text-sm font-extrabold tracking-tight text-white md:inline xl:text-base">
              EyeSpeak <span className="text-[#00C2FF]">AI</span>
            </span>
          </button>

          {/* Status Pill */}
          <div
            className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-bold tracking-wide xl:text-xs ${statusInfo.pillClass}`}
          >
            <span className={`h-2 w-2 shrink-0 rounded-full ${statusInfo.dotClass}`} />
            <span>{statusInfo.label}</span>
          </div>
        </div>

        {/* Right: Single-Row Controls (Guaranteed ZERO horizontal overflow from 1024px to 1920px+) */}
        <div className="flex shrink-0 items-center gap-1.5 xl:gap-2">
          <button
            type="button"
            onClick={onOpenCalibration}
            title="Hiệu chuẩn 9 điểm bằng webcam"
            className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#00C2FF]/35 bg-[#126EBD]/90 px-2.5 py-1.5 text-xs font-bold text-white shadow-xs transition hover:bg-[#126EBD] xl:px-3"
          >
            <Crosshair className="h-3.5 w-3.5 shrink-0 text-[#00C2FF]" />
            <span className="2xl:hidden">Hiệu chuẩn 9đ</span>
            <span className="hidden 2xl:inline">Hiệu chuẩn 9 điểm</span>
          </button>

          {/* Quick 4-tile / 6-tile toggle */}
          <button
            type="button"
            onClick={onToggleLayout}
            title="Chuyển nhanh giữa bố cục 4 ô lớn (dễ nhìn nhất cho webcam) và 6 ô"
            className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border px-2.5 py-1.5 text-xs font-bold transition xl:px-3 ${
              isFourTile
                ? 'border-[#13A67B]/60 bg-[#13A67B]/20 text-emerald-100 hover:bg-[#13A67B]/30'
                : 'border-white/15 bg-white/10 text-white hover:bg-white/15'
            }`}
          >
            {isFourTile ? (
              <>
                <Grid2X2 className="h-3.5 w-3.5 shrink-0 text-[#13A67B]" />
                <span>4 ô lớn</span>
              </>
            ) : (
              <>
                <LayoutGrid className="h-3.5 w-3.5 shrink-0 text-[#00C2FF]" />
                <span>6 ô</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onTogglePause}
            title="Tạm dừng / Tiếp tục theo dõi mắt (Phím tắt nhanh: Space)"
            className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border px-2.5 py-1.5 text-xs font-bold transition xl:px-3 ${
              isPaused
                ? 'border-[#13A67B]/50 bg-[#13A67B] text-white hover:bg-[#108E69]'
                : 'border-white/15 bg-white/10 text-white hover:bg-white/15'
            }`}
          >
            {isPaused ? (
              <>
                <PlayCircle className="h-3.5 w-3.5 shrink-0" />
                <span>Tiếp tục</span>
              </>
            ) : (
              <>
                <PauseCircle className="h-3.5 w-3.5 shrink-0 text-rose-300" />
                <span className="2xl:hidden">Tạm dừng</span>
                <span className="hidden 2xl:inline">Tạm dừng mắt</span>
              </>
            )}
          </button>

          {/* Extension Vietnamese Keyboard button (kept off main gaze grid for webcam precision) */}
          <button
            type="button"
            onClick={onToggleKeyboard}
            title="Mở Bàn phím tiếng Việt (Tính năng mở rộng cho chế độ Demo / cảm biến hồng ngoại)"
            className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border px-2.5 py-1.5 text-xs font-bold transition xl:px-3 ${
              isKeyboardOpen
                ? 'border-[#00C2FF]/75 bg-[#00C2FF]/22 text-sky-100'
                : 'border-white/15 bg-white/10 text-white hover:bg-white/15'
            }`}
          >
            <Keyboard className="h-3.5 w-3.5 shrink-0 text-[#00C2FF]" />
            <span>Bàn phím</span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            title="Cài đặt bố cục, thời gian giữ nhìn và giọng nói"
            className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border border-white/15 bg-white/10 px-2.5 py-1.5 text-xs font-bold text-white transition hover:bg-white/15 xl:px-3"
          >
            <Settings className="h-3.5 w-3.5 shrink-0 text-slate-200" />
            <span>Cài đặt</span>
          </button>

          <button
            type="button"
            onClick={onOpenMetrics}
            title="Mở ngăn kéo Số liệu thực nghiệm & xuất CSV"
            className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border border-white/15 bg-white/10 px-2.5 py-1.5 text-xs font-bold text-white transition hover:bg-white/15 xl:px-3"
          >
            <Activity className="h-3.5 w-3.5 shrink-0 text-[#00C2FF]" />
            <span className="2xl:hidden">Số liệu</span>
            <span className="hidden 2xl:inline">Số liệu thực nghiệm</span>
          </button>

          {/* Demo Mouse Mode Switch (Always visible on screen!) */}
          <button
            type="button"
            role="switch"
            aria-checked={isDemoMode}
            onClick={onToggleDemoMode}
            title="Bật/tắt Chế độ Demo mô phỏng bằng chuột"
            className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-bold transition xl:gap-2 xl:px-3 ${
              isDemoMode
                ? 'border-orange-400/75 bg-orange-500/25 text-orange-100'
                : 'border-white/15 bg-white/5 text-slate-200 hover:bg-white/10'
            }`}
          >
            <MousePointerClick
              className={`h-3.5 w-3.5 shrink-0 ${isDemoMode ? 'text-orange-300' : 'text-slate-300'}`}
            />
            <span>Demo (Chuột)</span>
            <span
              className={`relative inline-flex h-4 w-8 shrink-0 items-center rounded-full transition-colors ${
                isDemoMode ? 'bg-orange-500' : 'bg-slate-600'
              }`}
            >
              <span
                className={`inline-block h-3 w-3 transform rounded-full bg-white shadow transition-transform ${
                  isDemoMode ? 'translate-x-4' : 'translate-x-0.5'
                }`}
              />
            </span>
          </button>
        </div>
      </div>

      {/* Slim Transparent Orange Demo Banner right on the Header Bar */}
      {isDemoMode && (
        <div className="border-t border-orange-400/40 bg-gradient-to-r from-orange-600 via-amber-500 to-orange-600 px-4 py-1 text-center text-white">
          <div className="mx-auto flex max-w-[1600px] items-center justify-center gap-2 text-[11px] font-extrabold tracking-wide">
            <MousePointerClick className="h-3.5 w-3.5 shrink-0" />
            <span>CHẾ ĐỘ MÔ PHỎNG (CHUỘT)</span>
            <span className="hidden opacity-85 sm:inline">•</span>
            <span className="hidden truncate font-semibold text-orange-50 sm:inline">
              Tọa độ chuột chạy qua đúng thuật toán Smart Gaze (Median 7 + One Euro + Giữ nhìn) • Bấm Space để tạm dừng nhanh
            </span>
          </div>
        </div>
      )}
    </header>
  );
}
