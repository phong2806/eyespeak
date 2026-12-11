import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Camera,
  CheckCircle2,
  Crosshair,
  Grid2X2,
  Loader2,
  MousePointerClick,
  RefreshCw,
  ScanFace,
  Sparkles,
  X,
} from 'lucide-react';
import type {
  CameraEngineState,
  CameraErrorInfo,
  GazePoint,
} from '../services/webgazerManager';

export interface CalibrationCompletionPayload {
  errorPx: number | null;
  accuracyPercent: number;
  switchToFourTileLayout?: boolean;
}

interface CalibrationModalProps {
  isOpen: boolean;
  gazeRef: React.MutableRefObject<GazePoint | null>;
  engineState: CameraEngineState;
  faceDetected: boolean;
  cameraError: CameraErrorInfo | null;
  onEnsureCamera: () => Promise<boolean>;
  onClearCalibrationData: () => void;
  onRecordSample: (x: number, y: number) => void;
  onClose: () => void;
  onFinish: (payload: CalibrationCompletionPayload) => void;
  onFallbackToDemo: () => void;
}

type ModalPhase =
  | 'initializing'
  | 'error'
  | 'ready_guide'
  | 'calibrating'
  | 'validating'
  | 'result';

interface CalibrationPoint {
  id: number;
  xPercent: number;
  yPercent: number;
}

// 3x3 Grid positioned 10% from screen edges
const CALIBRATION_POINTS: CalibrationPoint[] = [
  { id: 1, xPercent: 10, yPercent: 10 },
  { id: 2, xPercent: 50, yPercent: 10 },
  { id: 3, xPercent: 90, yPercent: 10 },
  { id: 4, xPercent: 10, yPercent: 50 },
  { id: 5, xPercent: 50, yPercent: 50 },
  { id: 6, xPercent: 90, yPercent: 50 },
  { id: 7, xPercent: 10, yPercent: 90 },
  { id: 8, xPercent: 50, yPercent: 90 },
  { id: 9, xPercent: 90, yPercent: 90 },
];

// 5 consecutive burst samples spaced 60ms apart per point = 45 clean samples total
const SAMPLES_PER_POINT = 5;
const BURST_INTERVAL_MS = 60;
const AUTO_DWELL_MS = 1500;
const AUTO_SETTLE_DELAY_MS = 320;
const VALIDATION_DURATION_MS = 2500;
const VALIDATION_SETTLE_MS = 500; // Skip first 500ms so eye saccades cleanly to center

function computeQualitySummary(errorPx: number | null): {
  label: string;
  accuracyPercent: number;
  tone: 'excellent' | 'good' | 'warn';
} {
  if (errorPx === null) {
    return {
      label: 'Chưa đủ tín hiệu',
      accuracyPercent: 65,
      tone: 'warn',
    };
  }
  if (errorPx < 120) {
    const acc = Math.max(90, Math.min(98, Math.round(100 - errorPx * 0.08)));
    return { label: 'Rất tốt', accuracyPercent: acc, tone: 'excellent' };
  }
  if (errorPx <= 210) {
    const acc = Math.max(82, Math.min(90, Math.round(100 - errorPx * 0.085)));
    return { label: 'Ổn định (Khuyên dùng)', accuracyPercent: acc, tone: 'good' };
  }
  const acc = Math.max(62, Math.min(81, Math.round(100 - errorPx * 0.09)));
  return { label: 'Độ lệch hơi cao', accuracyPercent: acc, tone: 'warn' };
}

export function CalibrationModal({
  isOpen,
  gazeRef,
  engineState,
  faceDetected,
  cameraError,
  onEnsureCamera,
  onClearCalibrationData,
  onRecordSample,
  onClose,
  onFinish,
  onFallbackToDemo,
}: CalibrationModalProps) {
  const [phase, setPhase] = useState<ModalPhase>('initializing');
  const [pointIndex, setPointIndex] = useState(0);
  const [burstCount, setBurstCount] = useState(0);
  const [isBursting, setIsBursting] = useState(false);
  const [autoSampleMode, setAutoSampleMode] = useState(false);
  const [autoProgress, setAutoProgress] = useState(0);

  // Validation state
  const [validationProgress, setValidationProgress] = useState(0);
  const [validationRemainingSec, setValidationRemainingSec] = useState(2.5);
  const [measuredErrorPx, setMeasuredErrorPx] = useState<number | null>(null);
  const [measuredSampleCount, setMeasuredSampleCount] = useState(0);

  const activeButtonRef = useRef<HTMLButtonElement | null>(null);
  const validationTargetRef = useRef<HTMLDivElement | null>(null);
  const burstTimersRef = useRef<number[]>([]);

  const clearBurstTimers = useCallback(() => {
    burstTimersRef.current.forEach((id) => window.clearTimeout(id));
    burstTimersRef.current = [];
  }, []);

  const prepareCameraAndGuide = useCallback(async () => {
    clearBurstTimers();
    setPhase('initializing');
    setPointIndex(0);
    setBurstCount(0);
    setIsBursting(false);
    setAutoProgress(0);
    setValidationProgress(0);
    setValidationRemainingSec(2.5);
    setMeasuredErrorPx(null);
    setMeasuredSampleCount(0);

    const started = await onEnsureCamera();
    if (!started) {
      setPhase('error');
      return;
    }

    setPhase('ready_guide');
  }, [onEnsureCamera, clearBurstTimers]);

  const startNinePointSequence = useCallback(() => {
    clearBurstTimers();
    // Clear any stale regression data so all 45 new samples are 100% clean
    onClearCalibrationData();
    setPointIndex(0);
    setBurstCount(0);
    setIsBursting(false);
    setAutoProgress(0);
    setPhase('calibrating');
  }, [onClearCalibrationData, clearBurstTimers]);

  useEffect(() => {
    if (!isOpen) return;
    document.body.classList.add('calibrating-gaze');
    void prepareCameraAndGuide();
    return () => {
      clearBurstTimers();
      document.body.classList.remove('calibrating-gaze');
    };
  }, [isOpen, prepareCameraAndGuide, clearBurstTimers]);

  // Compute exact screen coordinates of the active calibration target center
  const getActiveTargetCoords = useCallback((pt: CalibrationPoint) => {
    if (activeButtonRef.current) {
      const rect = activeButtonRef.current.getBoundingClientRect();
      return {
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2,
      };
    }
    return {
      x: (window.innerWidth * pt.xPercent) / 100,
      y: (window.innerHeight * pt.yPercent) / 100,
    };
  }, []);

  const advanceToNextPoint = useCallback((currentIdx: number) => {
    setIsBursting(false);
    setBurstCount(0);
    setAutoProgress(0);
    if (currentIdx + 1 >= CALIBRATION_POINTS.length) {
      setPhase('validating');
    } else {
      setPointIndex(currentIdx + 1);
    }
  }, []);

  // Fires 5 clean consecutive samples spaced 60ms apart for the active point
  const runFiveSampleBurst = useCallback(
    (pt: CalibrationPoint, currentIdx: number) => {
      clearBurstTimers();
      setIsBursting(true);
      setBurstCount(0);

      for (let step = 0; step < SAMPLES_PER_POINT; step++) {
        const timerId = window.setTimeout(() => {
          const { x, y } = getActiveTargetCoords(pt);
          onRecordSample(x, y);
          setBurstCount(step + 1);

          if (step === SAMPLES_PER_POINT - 1) {
            const finishId = window.setTimeout(() => {
              advanceToNextPoint(currentIdx);
            }, 90);
            burstTimersRef.current.push(finishId);
          }
        }, step * BURST_INTERVAL_MS);

        burstTimersRef.current.push(timerId);
      }
    },
    [clearBurstTimers, getActiveTargetCoords, onRecordSample, advanceToNextPoint]
  );

  // Manual click handler: 1 focused click triggers 5 clean samples (60ms apart)
  const handleTargetClick = () => {
    if (phase !== 'calibrating' || autoSampleMode || isBursting) return;
    const pt = CALIBRATION_POINTS[pointIndex];
    if (!pt) return;
    runFiveSampleBurst(pt, pointIndex);
  };

  // Auto-sampling mode: hold gaze 1.5s, then automatically fire 5 clean samples (60ms apart)
  useEffect(() => {
    if (!isOpen || phase !== 'calibrating' || !autoSampleMode || isBursting) {
      return;
    }

    const pt = CALIBRATION_POINTS[pointIndex];
    if (!pt) return;

    let rafId = 0;
    const startedAt = performance.now();

    const tick = (now: number) => {
      const elapsedSinceMount = now - startedAt;
      if (elapsedSinceMount < AUTO_SETTLE_DELAY_MS) {
        setAutoProgress(0);
        rafId = requestAnimationFrame(tick);
        return;
      }

      const dwellElapsed = elapsedSinceMount - AUTO_SETTLE_DELAY_MS;
      const ratio = Math.min(1, dwellElapsed / AUTO_DWELL_MS);
      setAutoProgress(ratio);

      if (ratio >= 1) {
        runFiveSampleBurst(pt, pointIndex);
        return;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
    };
  }, [isOpen, phase, autoSampleMode, isBursting, pointIndex, runFiveSampleBurst]);

  // Validation phase: 1 center point for 2.5s; skips first 500ms; uses Smart-Gaze-filtered coordinates
  useEffect(() => {
    if (!isOpen || phase !== 'validating') return;

    let rafId = 0;
    const startedAt = performance.now();
    const distances: number[] = [];
    let lastSampleTimestamp = -1;

    const tick = (now: number) => {
      const elapsed = now - startedAt;
      const ratio = Math.min(1, elapsed / VALIDATION_DURATION_MS);
      setValidationProgress(ratio);
      setValidationRemainingSec(Math.max(0, (VALIDATION_DURATION_MS - elapsed) / 1000));

      // Skip first 500ms so user's eyes comfortably move to center before measuring
      if (elapsed >= VALIDATION_SETTLE_MS) {
        const pt = gazeRef.current;
        if (pt && pt.timestamp !== lastSampleTimestamp && now - pt.timestamp < 1000) {
          lastSampleTimestamp = pt.timestamp;

          let centerX = window.innerWidth / 2;
          let centerY = window.innerHeight / 2;
          if (validationTargetRef.current) {
            const rect = validationTargetRef.current.getBoundingClientRect();
            centerX = rect.left + rect.width / 2;
            centerY = rect.top + rect.height / 2;
          }

          // Use Smart-Gaze-filtered (pt.x, pt.y) rather than noisy raw coordinates
          const dx = pt.x - centerX;
          const dy = pt.y - centerY;
          distances.push(Math.hypot(dx, dy));
        }
      }

      if (elapsed >= VALIDATION_DURATION_MS) {
        if (distances.length > 0) {
          const avg = distances.reduce((sum, d) => sum + d, 0) / distances.length;
          setMeasuredErrorPx(Math.round(avg));
          setMeasuredSampleCount(distances.length);
        } else {
          setMeasuredErrorPx(null);
          setMeasuredSampleCount(0);
        }
        setPhase('result');
        return;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
    };
  }, [isOpen, phase, gazeRef]);

  if (!isOpen) return null;

  const activePoint = CALIBRATION_POINTS[pointIndex];
  const quality = computeQualitySummary(measuredErrorPx);
  const needsFriendlySuggestion = measuredErrorPx === null || measuredErrorPx > 210;
  const totalCollectedSamples = pointIndex * SAMPLES_PER_POINT + burstCount;

  return (
    <div
      className="fixed inset-0 z-50 flex h-dvh w-screen flex-col overflow-hidden bg-[#0B1F3A]/95 text-white backdrop-blur-md select-none"
      role="dialog"
      aria-modal="true"
      aria-label="Hiệu chuẩn 9 điểm và kiểm tra sai số EyeSpeak AI"
    >
      {/* Floating HUD: during 9-point calibration sits in the empty 28% band (strictly between Row 1 at 10%
          and Row 2 at 50%) so Point #2 (50%, 10%) and Point #5 (50%, 50%) are NEVER covered. */}
      <div
        className={`pointer-events-none fixed left-1/2 z-30 flex w-full max-w-3xl -translate-x-1/2 justify-center px-4 transition-all duration-200 ${
          phase === 'calibrating' ? 'top-[28%] -translate-y-1/2' : 'top-4'
        }`}
      >
        <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2.5 rounded-2xl border border-white/15 bg-[#07162B]/92 px-4 py-2 shadow-2xl backdrop-blur">
          <div className="flex items-center gap-2">
            <Crosshair className="h-4 w-4 text-[#00C2FF]" />
            <span className="text-xs font-extrabold tracking-wide text-white sm:text-sm">
              {phase === 'calibrating'
                ? `Điểm ${pointIndex + 1}/9 (${totalCollectedSamples}/45 mẫu)`
                : phase === 'validating'
                  ? 'Kiểm tra sai số (2.5s)'
                  : phase === 'result'
                    ? 'Kết quả hiệu chuẩn'
                    : 'Hiệu chuẩn 9 điểm'}
            </span>
          </div>

          {phase === 'calibrating' && (
            <>
              <span className="h-4 w-px bg-white/15" />

              <button
                type="button"
                role="switch"
                aria-checked={autoSampleMode}
                onClick={() => {
                  clearBurstTimers();
                  setIsBursting(false);
                  setBurstCount(0);
                  setAutoProgress(0);
                  setAutoSampleMode((prev) => !prev);
                }}
                className={`inline-flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1 text-xs font-bold transition ${
                  autoSampleMode
                    ? 'border-[#13A67B]/60 bg-[#13A67B]/20 text-emerald-200'
                    : 'border-white/15 bg-white/5 text-slate-200 hover:bg-white/10'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5 text-[#00C2FF]" />
                <span>Tự động (1.5s/điểm)</span>
                <span
                  className={`relative inline-flex h-4 w-7 items-center rounded-full transition-colors ${
                    autoSampleMode ? 'bg-[#13A67B]' : 'bg-slate-600'
                  }`}
                >
                  <span
                    className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform ${
                      autoSampleMode ? 'translate-x-3.5' : 'translate-x-0.5'
                    }`}
                  />
                </span>
              </button>

              <span className="h-4 w-px bg-white/15" />

              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                  faceDetected
                    ? 'bg-[#13A67B]/20 text-emerald-200'
                    : 'bg-amber-500/20 text-amber-200'
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    faceDetected ? 'bg-[#13A67B]' : 'animate-pulse bg-amber-400'
                  }`}
                />
                {faceDetected ? 'Đã nhận diện khuôn mặt' : 'Đang tìm khuôn mặt...'}
              </span>
            </>
          )}

          <button
            type="button"
            onClick={onClose}
            className="ml-1 flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl bg-white/10 text-white transition hover:bg-white/20"
            aria-label="Đóng hiệu chuẩn"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* PHASE 1: INITIALIZING CAMERA */}
      {phase === 'initializing' && (
        <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
          <div className="flex max-w-md flex-col items-center rounded-3xl border border-white/15 bg-white/5 p-7 shadow-2xl backdrop-blur">
            <div className="flex h-15 w-15 items-center justify-center rounded-2xl bg-[#126EBD]/30 text-[#00C2FF]">
              <Loader2 className="h-8 w-8 animate-spin" />
            </div>
            <h2 className="mt-4 text-xl font-extrabold">
              Đang bật Webcam & khởi động WebGazer AI
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              Vui lòng bấm <strong>Cho phép (Allow)</strong> nếu trình duyệt yêu cầu quyền
              truy cập camera. Giữ khuôn mặt ở chính giữa và đủ ánh sáng.
            </p>
            <p className="mt-3 font-mono text-xs text-[#00C2FF]">
              Trạng thái:{' '}
              {engineState === 'starting'
                ? 'Đang tải mô hình MediaPipe FaceMesh...'
                : 'Đang kết nối camera...'}
            </p>
          </div>
        </div>
      )}

      {/* PHASE 2: CAMERA ERROR */}
      {phase === 'error' && (
        <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
          <div className="flex max-w-lg flex-col items-center rounded-3xl border border-rose-400/35 bg-[#0F2747] p-7 shadow-2xl">
            <div className="flex h-15 w-15 items-center justify-center rounded-2xl bg-rose-500/20 text-rose-300">
              <Camera className="h-8 w-8" />
            </div>
            <h2 className="mt-4 text-xl font-extrabold text-white">
              Không thể bật Webcam theo dõi ánh mắt
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-200">
              {cameraError?.message ??
                'Vui lòng kiểm tra quyền camera của trình duyệt hoặc thử lại.'}
            </p>

            <div className="mt-6 flex w-full flex-col gap-3 sm:flex-row">
              <button
                type="button"
                onClick={() => void prepareCameraAndGuide()}
                className="inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#126EBD] px-5 py-3.5 text-sm font-extrabold text-white transition hover:bg-[#177FD8]"
              >
                <RefreshCw className="h-4 w-4" />
                <span>Thử bật lại camera</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onFallbackToDemo();
                  onClose();
                }}
                className="inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-2xl border border-[#13A67B]/50 bg-[#13A67B]/20 px-5 py-3.5 text-sm font-extrabold text-emerald-200 transition hover:bg-[#13A67B] hover:text-white"
              >
                <MousePointerClick className="h-4 w-4" />
                <span>Dùng Chế độ Demo (Chuột)</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PHASE 2.5: PRE-CALIBRATION HEAD-CENTERING GUIDE */}
      {phase === 'ready_guide' && (
        <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
          <div className="animate-view-enter w-full max-w-xl rounded-3xl border border-[#00C2FF]/30 bg-[#0F2747] p-6 shadow-2xl sm:p-7">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#126EBD]/30 text-[#00C2FF]">
              <ScanFace className="h-8 w-8" />
            </div>

            <h2 className="mt-3 text-xl font-extrabold text-white sm:text-2xl">
              Căn chỉnh khuôn mặt trước khi hiệu chuẩn
            </h2>
            <p className="mt-1.5 text-sm text-slate-300">
              Hệ thống sẽ xóa dữ liệu cũ và thu thập <strong>45 mẫu sạch</strong> (5 mẫu liên tiếp / điểm)
              để đạt độ ổn định cao nhất.
            </p>

            {/* Live Face Status Pill */}
            <div className="mt-4 flex justify-center">
              <span
                className={`inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-extrabold ${
                  faceDetected
                    ? 'border-[#13A67B]/60 bg-[#13A67B]/20 text-emerald-200'
                    : 'border-amber-400/50 bg-amber-400/15 text-amber-200'
                }`}
              >
                <span
                  className={`h-2.5 w-2.5 rounded-full ${
                    faceDetected ? 'bg-[#13A67B]' : 'animate-pulse bg-amber-400'
                  }`}
                />
                {faceDetected
                  ? 'Đã nhận diện khuôn mặt ổn định — Sẵn sàng hiệu chuẩn'
                  : 'Hãy đưa khuôn mặt vào chính giữa khung camera phía dưới...'}
              </span>
            </div>

            {/* 3 Clear Posture Tips */}
            <div className="mt-4 grid gap-2.5 text-left sm:grid-cols-3">
              <div className="rounded-2xl border border-white/10 bg-white/5 p-3">
                <p className="text-xs font-extrabold text-[#00C2FF]">1. Giữ đầu ổn định</p>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-300">
                  Đặt khuôn mặt nằm gọn trong khung viền xanh lá ở camera nhỏ, hạn chế lắc đầu.
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/5 p-3">
                <p className="text-xs font-extrabold text-[#13A67B]">2. Đủ ánh sáng</p>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-300">
                  Ánh sáng chiếu đều phía trước mặt, tránh ngồi ngược sáng cửa sổ phía sau.
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/5 p-3">
                <p className="text-xs font-extrabold text-amber-300">3. Nhìn thẳng tâm</p>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-300">
                  Chỉ cần click 1 lần vào mỗi điểm và giữ mắt 0.3s để lấy đủ 5 mẫu liên tiếp.
                </p>
              </div>
            </div>

            {/* Optional Auto-sampling switch before starting */}
            <div className="mt-4 flex items-center justify-between rounded-2xl border border-white/10 bg-white/5 px-4 py-2.5 text-left">
              <div>
                <p className="text-xs font-extrabold text-white">
                  Lấy mẫu tự động không cần click (1.5s/điểm)
                </p>
                <p className="text-[11px] text-slate-300">
                  Bật nếu người dùng không sử dụng chuột khi hiệu chuẩn
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={autoSampleMode}
                onClick={() => setAutoSampleMode((prev) => !prev)}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                  autoSampleMode ? 'bg-[#13A67B]' : 'bg-slate-600'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    autoSampleMode ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            <button
              type="button"
              onClick={startNinePointSequence}
              className="mt-5 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#126EBD] px-6 py-3.5 text-base font-extrabold text-white shadow-lg shadow-[#126EBD]/35 transition hover:bg-[#177FD8]"
            >
              <span>Bắt đầu hiệu chuẩn 9 điểm</span>
              <ArrowRight className="h-5 w-5" />
            </button>
          </div>
        </div>
      )}

      {/* PHASE 3: 9-POINT SEQUENTIAL CALIBRATION (5 BURST SAMPLES PER POINT = 45 CLEAN SAMPLES) */}
      {phase === 'calibrating' && activePoint && (
        <div className="relative flex-1">
          {/* Instruction card strictly in the empty 70% band */}
          <div className="pointer-events-none absolute top-[70%] left-1/2 -translate-x-1/2 -translate-y-1/2 text-center">
            <div className="rounded-2xl border border-white/10 bg-white/5 px-6 py-3 backdrop-blur-sm">
              <p className="font-mono text-xs font-bold uppercase tracking-[0.18em] text-[#00C2FF]">
                Điểm {pointIndex + 1} / 9 • Mẫu {burstCount}/{SAMPLES_PER_POINT}
              </p>
              <p className="mt-1 text-sm font-semibold text-slate-200">
                {isBursting
                  ? 'Giữ nguyên ánh mắt — đang ghi 5 mẫu liên tiếp (60ms)...'
                  : autoSampleMode
                    ? 'Nhìn thẳng vào vòng tròn phát sáng trong 1.5s để tự động lấy 5 mẫu'
                    : 'Nhìn thẳng vào tâm vòng tròn phát sáng rồi bấm 1 lần (tự lấy 5 mẫu)'}
              </p>
            </div>
          </div>

          {/* Completed markers */}
          {CALIBRATION_POINTS.slice(0, pointIndex).map((donePt) => (
            <div
              key={donePt.id}
              style={{ left: `${donePt.xPercent}%`, top: `${donePt.yPercent}%` }}
              className="pointer-events-none absolute z-20 flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-[#13A67B]/60 bg-[#13A67B]/25 text-xs font-bold text-emerald-200"
            >
              ✓
            </div>
          ))}

          {/* Active Sequential Target with Concentric Rings */}
          <div
            style={{
              left: `${activePoint.xPercent}%`,
              top: `${activePoint.yPercent}%`,
            }}
            className="absolute z-40 -translate-x-1/2 -translate-y-1/2"
          >
            <span className="animate-calib-ripple pointer-events-none absolute inset-0 rounded-full border-2 border-[#00C2FF]/80" />
            <span className="animate-calib-ripple-delayed pointer-events-none absolute inset-0 rounded-full border-2 border-[#13A67B]/70" />

            {(autoSampleMode || isBursting) && (
              <svg
                className="pointer-events-none absolute -inset-3 h-[88px] w-[88px] -rotate-90"
                viewBox="0 0 88 88"
              >
                <circle
                  cx="44"
                  cy="44"
                  r="38"
                  fill="none"
                  stroke="rgba(255,255,255,0.16)"
                  strokeWidth="4.5"
                />
                <circle
                  cx="44"
                  cy="44"
                  r="38"
                  fill="none"
                  stroke={isBursting ? '#13A67B' : '#00C2FF'}
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeDasharray={2 * Math.PI * 38}
                  strokeDashoffset={
                    2 *
                    Math.PI *
                    38 *
                    (1 - (isBursting ? burstCount / SAMPLES_PER_POINT : autoProgress))
                  }
                />
              </svg>
            )}

            <button
              ref={activeButtonRef}
              type="button"
              onClick={handleTargetClick}
              disabled={isBursting}
              className={`relative flex h-16 w-16 items-center justify-center rounded-full border-3 border-white shadow-[0_0_32px_rgba(0,194,255,0.95)] transition-transform duration-150 ${
                isBursting
                  ? 'scale-95 cursor-wait bg-[#13A67B]'
                  : autoSampleMode
                    ? 'cursor-default bg-gradient-to-br from-[#00C2FF] to-[#13A67B]'
                    : 'cursor-pointer bg-gradient-to-br from-[#00C2FF] to-[#126EBD] hover:scale-105 active:scale-95'
              }`}
              aria-label={`Điểm hiệu chuẩn ${pointIndex + 1} trên 9`}
            >
              <span className="pointer-events-none absolute h-9 w-9 rounded-full border border-white/65" />
              <span className="relative z-10 font-mono text-sm font-extrabold text-white drop-shadow">
                {isBursting ? `${burstCount}/${SAMPLES_PER_POINT}` : `${pointIndex + 1}`}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* PHASE 4: 2.5s CENTER VALIDATION (skips first 500ms, evaluates Smart-Gaze-filtered coords) */}
      {phase === 'validating' && (
        <div className="relative flex flex-1 flex-col items-center justify-center">
          <div className="mb-8 text-center">
            <p className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-[#00C2FF]">
              Kiểm tra độ ổn định ánh nhìn (Smart Gaze)
            </p>
            <h2 className="mt-1.5 text-2xl font-extrabold text-white">
              Nhìn thẳng vào tâm điểm giữa màn hình
            </h2>
            <p className="mt-1 text-sm text-slate-300">
              Còn lại{' '}
              <span className="font-mono font-bold text-[#00C2FF]">
                {validationRemainingSec.toFixed(1)}s
              </span>{' '}
              — đo sai số trên tọa độ đã lọc Smart Gaze
            </p>
          </div>

          <div
            ref={validationTargetRef}
            className="relative flex h-24 w-24 items-center justify-center"
          >
            <span className="animate-calib-ripple pointer-events-none absolute inset-2 rounded-full border-2 border-[#00C2FF]" />
            <svg
              className="pointer-events-none absolute inset-0 h-24 w-24 -rotate-90"
              viewBox="0 0 96 96"
            >
              <circle
                cx="48"
                cy="48"
                r="42"
                fill="none"
                stroke="rgba(255,255,255,0.16)"
                strokeWidth="5"
              />
              <circle
                cx="48"
                cy="48"
                r="42"
                fill="none"
                stroke="#00C2FF"
                strokeWidth="5.5"
                strokeLinecap="round"
                strokeDasharray={2 * Math.PI * 42}
                strokeDashoffset={2 * Math.PI * 42 * (1 - validationProgress)}
              />
            </svg>
            <div className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-white bg-[#13A67B] shadow-[0_0_24px_rgba(19,166,123,0.9)]">
              <span className="h-3 w-3 rounded-full bg-white" />
            </div>
          </div>
        </div>
      )}

      {/* PHASE 5: REALISTIC LAPTOP WEBCAM RESULT */}
      {phase === 'result' && (
        <div className="flex flex-1 flex-col items-center justify-center px-6">
          <div className="animate-view-enter w-full max-w-lg rounded-3xl border border-white/15 bg-[#0F2747] p-6 text-center shadow-2xl sm:p-7">
            <div
              className={`mx-auto flex h-14 w-14 items-center justify-center rounded-2xl ${
                quality.tone === 'excellent'
                  ? 'bg-[#13A67B]/20 text-[#13A67B]'
                  : quality.tone === 'good'
                    ? 'bg-[#00C2FF]/20 text-[#00C2FF]'
                    : 'bg-amber-400/20 text-amber-300'
              }`}
            >
              {quality.tone === 'warn' ? (
                <AlertTriangle className="h-8 w-8" />
              ) : (
                <CheckCircle2 className="h-8 w-8" />
              )}
            </div>

            <p className="mt-3 font-mono text-xs font-bold uppercase tracking-[0.18em] text-[#00C2FF]">
              Hoàn tất 45 mẫu hiệu chuẩn sạch
            </p>

            <h2 className="mt-1.5 text-2xl font-extrabold text-white sm:text-[1.7rem]">
              {measuredErrorPx !== null
                ? `Độ lệch: ${measuredErrorPx} px — ${quality.label}`
                : 'Chưa đo được đủ mẫu khuôn mặt'}
            </h2>

            <p className="mt-2 text-xs leading-relaxed text-slate-300 sm:text-sm">
              {measuredErrorPx !== null
                ? `Đo trên ${measuredSampleCount} khung hình đã lọc Smart Gaze (bỏ qua 500ms đầu). Ngưỡng laptop chuẩn: < 120px Rất tốt • 120–210px Ổn định.`
                : 'Hệ thống chưa nhận đủ tín hiệu khuôn mặt trong bước kiểm tra. Bạn vẫn có thể hiệu chuẩn lại hoặc vào giao tiếp ngay.'}
            </p>

            {/* Friendly suggestion when > 210px */}
            {needsFriendlySuggestion && (
              <div className="mt-4 rounded-2xl border border-amber-400/35 bg-amber-400/12 p-3.5 text-left">
                <p className="text-xs font-extrabold text-amber-200 sm:text-sm">
                  Gợi ý tối ưu cho webcam laptop:
                </p>
                <p className="mt-1 text-xs leading-relaxed text-amber-100/90">
                  Độ lệch hơi cao — gợi ý <strong>chuyển sang bố cục 4 ô lớn (2×2)</strong> ở 4 góc
                  màn hình để webcam nhận diện cực kỳ chính xác hoặc <strong>ngồi nơi đủ sáng hơn</strong>{' '}
                  rồi hiệu chuẩn lại.
                </p>
              </div>
            )}

            <div className="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() =>
                  onFinish({
                    errorPx: measuredErrorPx,
                    accuracyPercent: quality.accuracyPercent,
                    switchToFourTileLayout: false,
                  })
                }
                className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#13A67B] px-6 py-3.5 text-base font-extrabold text-white shadow-lg shadow-[#13A67B]/30 transition hover:bg-[#108E69]"
              >
                <span>Vào giao tiếp ngay</span>
                <ArrowRight className="h-5 w-5" />
              </button>

              <div className="grid gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() =>
                    onFinish({
                      errorPx: measuredErrorPx,
                      accuracyPercent: quality.accuracyPercent,
                      switchToFourTileLayout: true,
                    })
                  }
                  className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-2xl border border-[#00C2FF]/45 bg-[#126EBD]/35 px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-[#126EBD]"
                >
                  <Grid2X2 className="h-4 w-4 text-[#00C2FF]" />
                  <span>Dùng bố cục 4 ô lớn</span>
                </button>

                <button
                  type="button"
                  onClick={startNinePointSequence}
                  className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-2xl border border-white/15 bg-white/10 px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-white/20"
                >
                  <RefreshCw className="h-4 w-4" />
                  <span>Hiệu chuẩn lại</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
