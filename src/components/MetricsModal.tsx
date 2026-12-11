import { useEffect, useState } from 'react';
import {
  Activity,
  Camera,
  CheckCircle2,
  Clock,
  Crosshair,
  Download,
  Gauge,
  MousePointerClick,
  RotateCcw,
  ShieldAlert,
  X,
} from 'lucide-react';
import type { CameraEngineState } from '../services/webgazerManager';
import type {
  AppSettings,
  LiveGazeTelemetry,
  SessionMetrics,
  TrackingStatus,
} from '../types';

interface MetricsModalProps {
  isOpen: boolean;
  metrics: SessionMetrics;
  telemetryRef: React.MutableRefObject<LiveGazeTelemetry>;
  engineState: CameraEngineState;
  faceDetected: boolean;
  status: TrackingStatus;
  isDemoMode: boolean;
  settings: AppSettings;
  activeVoiceName: string;
  onClose: () => void;
  onResetMetrics: () => void;
}

function escapeCsvCell(value: string | number | null | undefined): string {
  const str = value === null || value === undefined ? '' : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function formatCameraStatus(
  engineState: CameraEngineState,
  faceDetected: boolean,
  isDemoMode: boolean
): { label: string; badgeClass: string } {
  if (isDemoMode) {
    return {
      label: 'Đang mô phỏng (Chuột)',
      badgeClass: 'bg-orange-100 text-orange-800 border-orange-300',
    };
  }
  switch (engineState) {
    case 'idle':
      return {
        label: 'Chưa bật camera',
        badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
      };
    case 'starting':
      return {
        label: 'Đang khởi động...',
        badgeClass: 'bg-sky-100 text-sky-800 border-sky-300',
      };
    case 'paused':
      return {
        label: 'Đang tạm dừng',
        badgeClass: 'bg-rose-100 text-rose-700 border-rose-300',
      };
    case 'error':
      return {
        label: 'Lỗi / Chưa cấp quyền',
        badgeClass: 'bg-rose-100 text-rose-700 border-rose-300',
      };
    case 'ready':
      return faceDetected
        ? {
            label: 'Hoạt động (Có khuôn mặt)',
            badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-300',
          }
        : {
            label: 'Mất tín hiệu khuôn mặt',
            badgeClass: 'bg-amber-100 text-amber-800 border-amber-300',
          };
  }
}

/**
 * Slide-over Experimental Metrics Drawer (hidden by default to keep main workspace clean).
 * Reads real-time telemetryRef at 5Hz ONLY while open so there is zero background render cost.
 */
export function MetricsModal({
  isOpen,
  metrics,
  telemetryRef,
  engineState,
  faceDetected,
  status,
  isDemoMode,
  settings,
  activeVoiceName,
  onClose,
  onResetMetrics,
}: MetricsModalProps) {
  const [live, setLive] = useState<LiveGazeTelemetry>(() => telemetryRef.current);

  useEffect(() => {
    if (!isOpen) return;
    setLive({ ...telemetryRef.current });

    const intervalId = window.setInterval(() => {
      setLive({ ...telemetryRef.current });
    }, 200);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [isOpen, telemetryRef]);

  if (!isOpen) return null;

  const avgCompletionSec =
    metrics.timedSelectionsCount > 0
      ? metrics.totalCompletionMs / metrics.timedSelectionsCount / 1000
      : null;

  const cameraBadge = formatCameraStatus(engineState, faceDetected, isDemoMode);
  const modeLabel = isDemoMode
    ? 'Chế độ Mô phỏng (Chuột)'
    : 'Webcam thật (WebGazer.js)';

  const filterDeltaPx =
    live.rawX !== null &&
    live.rawY !== null &&
    live.filteredX !== null &&
    live.filteredY !== null
      ? Math.round(Math.hypot(live.rawX - live.filteredX, live.rawY - live.filteredY))
      : null;

  const handleExportCsv = () => {
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    const stamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;

    const rows: string[][] = [
      ['BÁO CÁO SỐ LIỆU THỰC NGHIỆM — EYESPEAK AI'],
      ['Thời điểm xuất báo cáo', now.toLocaleString('vi-VN')],
      ['Bắt đầu phiên', metrics.sessionStartedAt],
      ['Chế độ đang dùng', modeLabel],
      ['Trạng thái hệ thống', status],
      ['Trạng thái camera', cameraBadge.label],
      ['Bố cục lưới', settings.layout === '2x3' ? '6 ô (2x3)' : '4 ô lớn (2x2)'],
      ['Ngưỡng giữ nhìn (giây)', (settings.dwellTimeMs / 1000).toFixed(1)],
      [
        'Độ lệch hiệu chuẩn (px)',
        metrics.calibrationErrorPx !== null ? String(metrics.calibrationErrorPx) : 'Chưa đo',
      ],
      ['Số lần chọn thành công', String(metrics.successfulSelections)],
      ['Số lần hủy sớm (tránh chọn nhầm)', String(metrics.earlyCancels)],
      [
        'Thời gian hoàn thành trung bình (giây)',
        avgCompletionSec !== null ? avgCompletionSec.toFixed(2) : '0.00',
      ],
      ['Tổng câu đã phát âm', String(metrics.totalSpoken)],
      ['Giọng đọc TTS', activeVoiceName],
      [],
      [
        'STT',
        'Thời gian',
        'Loại sự kiện',
        'Mục tiêu / Nội dung',
        'Chế độ',
        'Thời gian hoàn thành (giây)',
        'Độ lệch hiệu chuẩn (px)',
      ],
    ];

    metrics.events.forEach((ev, idx) => {
      rows.push([
        String(idx + 1),
        ev.timestamp,
        ev.eventType === 'selection_success'
          ? 'Chọn thành công'
          : 'Hủy sớm (tránh chọn nhầm)',
        ev.target,
        ev.mode === 'demo_mouse' ? 'Chế độ Mô phỏng (Chuột)' : 'Webcam thật',
        ev.durationSec !== null ? ev.durationSec.toFixed(2) : '',
        ev.calibrationErrorPx !== null ? String(ev.calibrationErrorPx) : '',
      ]);
    });

    const csvContent =
      '\uFEFF' +
      rows.map((row) => row.map(escapeCsvCell).join(',')).join('\r\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `eyespeak-experiment-report-${stamp}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#0B1F3A]/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Ngăn kéo Số liệu thực nghiệm EyeSpeak AI"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside className="animate-view-enter flex h-full w-full max-w-md flex-col border-l border-slate-200 bg-white shadow-2xl">
        {/* Drawer Header */}
        <div className="flex items-center justify-between bg-[#0B1F3A] px-5 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#126EBD] text-[#00C2FF]">
              <Activity className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold">Số liệu thực nghiệm</h2>
              <p className="text-[11px] text-slate-300">
                Thông số thời gian thực & báo cáo khoa học
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl bg-white/10 text-white transition hover:bg-white/20"
            aria-label="Đóng ngăn kéo số liệu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Drawer Scrollable Content */}
        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {/* SECTION 1: REAL-TIME TELEMETRY */}
          <section>
            <h3 className="mb-2.5 text-[11px] font-extrabold uppercase tracking-[0.15em] text-[#126EBD]">
              Thông số thời gian thực
            </h3>

            <div className="space-y-2.5 rounded-2xl border border-slate-200 bg-[#F4F8FC] p-4">
              {/* Camera Status */}
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600">
                  <Camera className="h-4 w-4 text-[#126EBD]" />
                  Trạng thái camera
                </span>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-xs font-extrabold ${cameraBadge.badgeClass}`}
                >
                  {cameraBadge.label}
                </span>
              </div>

              {/* FPS & Calibration Error */}
              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <div className="rounded-xl border border-slate-200 bg-white p-3">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500">
                    <Gauge className="h-3.5 w-3.5 text-[#00A8DE]" />
                    <span>FPS dự đoán</span>
                  </div>
                  <p className="mt-1 font-mono text-2xl font-extrabold text-[#0B1F3A]">
                    {live.fps}{' '}
                    <span className="text-xs font-bold text-slate-400">fps</span>
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-3">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500">
                    <Crosshair className="h-3.5 w-3.5 text-[#13A67B]" />
                    <span>Độ lệch hiệu chuẩn</span>
                  </div>
                  <p className="mt-1 font-mono text-2xl font-extrabold text-[#0B1F3A]">
                    {metrics.calibrationErrorPx !== null
                      ? `${metrics.calibrationErrorPx}`
                      : '—'}
                    {metrics.calibrationErrorPx !== null && (
                      <span className="ml-1 text-xs font-bold text-slate-400">px</span>
                    )}
                  </p>
                </div>
              </div>

              {/* Raw vs Smart Gaze Filtered Coordinates */}
              <div className="rounded-xl border border-[#00C2FF]/30 bg-white p-3">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                    Tọa độ thô vs Sau lọc Smart Gaze
                  </span>
                  {filterDeltaPx !== null && (
                    <span className="rounded-full bg-[#00C2FF]/15 px-2 py-0.5 font-mono text-[10px] font-extrabold text-[#0B6A8E]">
                      Δ lọc {filterDeltaPx} px
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2 font-mono text-xs">
                  <div className="rounded-lg bg-slate-100 px-2.5 py-2">
                    <span className="block text-[10px] font-bold text-slate-500">
                      THÔ (RAW)
                    </span>
                    <span className="font-extrabold text-slate-700">
                      {live.rawX !== null && live.rawY !== null
                        ? `(${live.rawX}, ${live.rawY})`
                        : '(—, —)'}
                    </span>
                  </div>

                  <div className="rounded-lg bg-[#126EBD]/10 px-2.5 py-2">
                    <span className="block text-[10px] font-bold text-[#126EBD]">
                      SMART GAZE
                    </span>
                    <span className="font-extrabold text-[#0B1F3A]">
                      {live.filteredX !== null && live.filteredY !== null
                        ? `(${live.filteredX}, ${live.filteredY})`
                        : '(—, —)'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* SECTION 2: SESSION STATISTICS */}
          <section>
            <h3 className="mb-2.5 text-[11px] font-extrabold uppercase tracking-[0.15em] text-[#126EBD]">
              Thống kê phiên hiện tại
            </h3>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-2xl border border-[#13A67B]/25 bg-emerald-50/70 p-3.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#0E7E5D]">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Chọn thành công</span>
                </div>
                <p className="mt-1.5 font-mono text-3xl font-extrabold text-[#0B1F3A]">
                  {metrics.successfulSelections}
                </p>
              </div>

              <div className="rounded-2xl border border-amber-300/60 bg-amber-50/75 p-3.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-amber-800">
                  <ShieldAlert className="h-4 w-4" />
                  <span>Hủy sớm (chống nhầm)</span>
                </div>
                <p className="mt-1.5 font-mono text-3xl font-extrabold text-[#0B1F3A]">
                  {metrics.earlyCancels}
                </p>
              </div>

              <div className="rounded-2xl border border-[#126EBD]/20 bg-[#F4F8FC] p-3.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#126EBD]">
                  <Clock className="h-4 w-4" />
                  <span>TB hoàn thành</span>
                </div>
                <p className="mt-1.5 font-mono text-2xl font-extrabold text-[#0B1F3A]">
                  {avgCompletionSec !== null ? `${avgCompletionSec.toFixed(2)}s` : '—'}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-3.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-600">
                  <MousePointerClick className="h-4 w-4 text-orange-500" />
                  <span>Chế độ đang dùng</span>
                </div>
                <p className="mt-1.5 text-xs leading-snug font-extrabold text-[#0B1F3A]">
                  {modeLabel}
                </p>
              </div>
            </div>

            {/* Secondary Details */}
            <div className="mt-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs">
              <div className="flex justify-between py-1">
                <span className="font-semibold text-slate-500">Bắt đầu phiên</span>
                <span className="font-mono font-bold text-[#0B1F3A]">
                  {metrics.sessionStartedAt}
                </span>
              </div>
              <div className="flex justify-between border-t border-slate-100 py-1">
                <span className="font-semibold text-slate-500">Ngưỡng giữ nhìn</span>
                <span className="font-mono font-bold text-[#126EBD]">
                  {(settings.dwellTimeMs / 1000).toFixed(1)}s
                </span>
              </div>
              <div className="flex justify-between border-t border-slate-100 py-1">
                <span className="font-semibold text-slate-500">Bản ghi nhật ký CSV</span>
                <span className="font-mono font-bold text-[#0B1F3A]">
                  {metrics.events.length} sự kiện
                </span>
              </div>
            </div>
          </section>

          {/* SECTION 3: RECENT EXPERIMENT LOG PREVIEW */}
          {metrics.events.length > 0 && (
            <section>
              <h3 className="mb-2 text-[11px] font-extrabold uppercase tracking-[0.15em] text-slate-500">
                Nhật ký sự kiện gần nhất
              </h3>
              <ul className="max-h-40 space-y-1.5 overflow-y-auto rounded-2xl border border-slate-200 bg-[#F4F8FC] p-2.5 text-xs">
                {metrics.events.slice(0, 8).map((ev) => (
                  <li
                    key={ev.id}
                    className="flex items-center justify-between gap-2 rounded-xl bg-white px-3 py-2 shadow-2xs"
                  >
                    <div className="min-w-0">
                      <span
                        className={`inline-block font-extrabold ${
                          ev.eventType === 'selection_success'
                            ? 'text-[#0E7E5D]'
                            : 'text-amber-700'
                        }`}
                      >
                        {ev.eventType === 'selection_success' ? '✓ Chọn:' : '↺ Hủy sớm:'}
                      </span>{' '}
                      <span className="font-bold text-[#0B1F3A]">{ev.target}</span>
                    </div>
                    <span className="shrink-0 font-mono text-[11px] text-slate-500">
                      {ev.durationSec !== null ? `${ev.durationSec.toFixed(2)}s` : ev.timestamp}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        {/* Drawer Footer Actions: Export CSV + Reset Stats */}
        <div className="space-y-2.5 border-t border-slate-200 bg-[#F4F8FC] p-4">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#126EBD] px-5 py-3.5 text-sm font-extrabold text-white shadow-md shadow-[#126EBD]/25 transition hover:bg-[#0E5DA2]"
          >
            <Download className="h-4 w-4" />
            <span>Xuất báo cáo CSV</span>
          </button>

          <button
            type="button"
            onClick={onResetMetrics}
            className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border border-slate-300 bg-white px-5 py-2.5 text-xs font-extrabold text-slate-700 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Đặt lại thống kê</span>
          </button>
        </div>
      </aside>
    </div>
  );
}
