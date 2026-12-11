import type { WebGazerAPI, WebGazerData } from '../webgazer';
import {
  SmartGazeFilter,
  type FilteredGazePoint,
} from '../utils/smartGaze';

export type CameraEngineState = 'idle' | 'starting' | 'ready' | 'paused' | 'error';

export type CameraErrorCode =
  | 'permission_denied'
  | 'no_camera'
  | 'camera_in_use'
  | 'script_unavailable'
  | 'unknown';

export interface CameraErrorInfo {
  code: CameraErrorCode;
  message: string;
}

export type GazePoint = FilteredGazePoint;

export interface WebGazerEngineSnapshot {
  state: CameraEngineState;
  faceDetected: boolean;
  error: CameraErrorInfo | null;
}

type StateListener = (snapshot: WebGazerEngineSnapshot) => void;
type GazeSampleListener = (point: GazePoint) => void;

const FACE_LOSS_TIMEOUT_MS = 2600;
const PREVIEW_WIDTH = 140;
const PREVIEW_HEIGHT = 105;
const MEDIAPIPE_FACE_MESH_CDN = 'https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh';

function mapCameraError(err: unknown): CameraErrorInfo {
  const errName =
    typeof err === 'object' && err !== null && 'name' in err
      ? String((err as { name: unknown }).name)
      : '';
  const errMsg =
    typeof err === 'object' && err !== null && 'message' in err
      ? String((err as { message: unknown }).message)
      : String(err ?? '');

  if (
    errName === 'NotAllowedError' ||
    errName === 'PermissionDeniedError' ||
    /permission|denied|not allowed/i.test(errMsg)
  ) {
    return {
      code: 'permission_denied',
      message:
        'Trình duyệt chưa được cấp quyền truy cập Webcam. Vui lòng cho phép Camera trên thanh địa chỉ rồi thử lại.',
    };
  }

  if (
    errName === 'NotFoundError' ||
    errName === 'DevicesNotFoundError' ||
    /not found|no device|requested device/i.test(errMsg)
  ) {
    return {
      code: 'no_camera',
      message:
        'Không tìm thấy thiết bị Webcam trên máy. Bạn vẫn có thể sử dụng Chế độ Demo (Chuột).',
    };
  }

  if (errName === 'NotReadableError' || errName === 'TrackStartError') {
    return {
      code: 'camera_in_use',
      message:
        'Webcam đang được ứng dụng khác sử dụng. Hãy đóng ứng dụng kia rồi thử khởi động lại.',
    };
  }

  return {
    code: 'unknown',
    message: errMsg
      ? `Không thể khởi động cảm biến ánh mắt (${errName || 'Lỗi kỹ thuật'}: ${errMsg}). Vui lòng thử lại hoặc dùng Chế độ Demo (Chuột).`
      : 'Không thể khởi động cảm biến ánh mắt từ Webcam. Vui lòng kiểm tra camera hoặc chuyển sang Chế độ Demo (Chuột).',
  };
}

async function waitForWebGazerScript(timeoutMs = 8000): Promise<WebGazerAPI> {
  if (typeof window !== 'undefined' && window.webgazer) {
    return window.webgazer;
  }

  const startedAt = Date.now();
  return new Promise<WebGazerAPI>((resolve, reject) => {
    const poll = () => {
      if (window.webgazer) {
        resolve(window.webgazer);
        return;
      }
      if (Date.now() - startedAt >= timeoutMs) {
        reject(new Error('WebGazer CDN script timeout'));
        return;
      }
      window.setTimeout(poll, 120);
    };
    poll();
  });
}

/**
 * Singleton manager for WebGazer.js.
 * Guarantees the webcam & face-mesh pipeline are initialized at most once
 * and keeps high-frequency 60fps gaze coordinates outside React state.
 */
class WebGazerManager {
  private snapshot: WebGazerEngineSnapshot = {
    state: 'idle',
    faceDetected: false,
    error: null,
  };

  private initialized = false;
  private startPromise: Promise<boolean> | null = null;
  private latestGaze: GazePoint | null = null;
  private lastSignalAt = 0;
  private faceMonitorTimer: number | null = null;
  private previewVisible = true;
  private readonly smartFilter = new SmartGazeFilter({
    medianWindow: 7,
    minCutoff: 0.55,
    beta: 0.003,
  });

  private stateListeners = new Set<StateListener>();
  private gazeListeners = new Set<GazeSampleListener>();

  public getSnapshot(): WebGazerEngineSnapshot {
    return this.snapshot;
  }

  public getLatestGaze(): GazePoint | null {
    return this.latestGaze;
  }

  public subscribeState(listener: StateListener): () => void {
    this.stateListeners.add(listener);
    listener(this.snapshot);
    return () => {
      this.stateListeners.delete(listener);
    };
  }

  public subscribeGaze(listener: GazeSampleListener): () => void {
    this.gazeListeners.add(listener);
    return () => {
      this.gazeListeners.delete(listener);
    };
  }

  private emitState(partial: Partial<WebGazerEngineSnapshot>) {
    const next: WebGazerEngineSnapshot = {
      ...this.snapshot,
      ...partial,
    };

    const changed =
      next.state !== this.snapshot.state ||
      next.faceDetected !== this.snapshot.faceDetected ||
      next.error?.code !== this.snapshot.error?.code ||
      next.error?.message !== this.snapshot.error?.message;

    if (!changed) return;

    this.snapshot = next;
    for (const listener of this.stateListeners) {
      listener(this.snapshot);
    }
  }

  private startFaceMonitor() {
    if (this.faceMonitorTimer !== null) return;
    this.faceMonitorTimer = window.setInterval(() => {
      if (this.snapshot.state !== 'ready') return;
      const now = performance.now();
      const hasRecentFace =
        this.lastSignalAt > 0 && now - this.lastSignalAt <= FACE_LOSS_TIMEOUT_MS;
      if (this.snapshot.faceDetected !== hasRecentFace) {
        this.emitState({ faceDetected: hasRecentFace });
      }
    }, 650);
  }

  private stopFaceMonitor() {
    if (this.faceMonitorTimer !== null) {
      window.clearInterval(this.faceMonitorTimer);
      this.faceMonitorTimer = null;
    }
  }

  private applyPreviewVisibility() {
    if (typeof document === 'undefined') return;
    document.body.classList.toggle('hide-webgazer-preview', !this.previewVisible);
    const wg = window.webgazer;
    if (wg && this.initialized) {
      try {
        wg.showVideoPreview(this.previewVisible);
        wg.showFaceOverlay(this.previewVisible);
        wg.showFaceFeedbackBox(this.previewVisible);
        if (document.getElementById('webgazerVideoFeed')) {
          wg.setVideoViewerSize?.(PREVIEW_WIDTH, PREVIEW_HEIGHT);
        }
      } catch {
        // CSS rules in index.css already guarantee 140x105px rounded preview
      }
    }
  }

  public setPreviewVisible(visible: boolean) {
    this.previewVisible = visible;
    this.applyPreviewVisibility();
  }

  public async ensureStarted(): Promise<boolean> {
    if (this.initialized) {
      if (this.snapshot.state === 'paused') {
        this.resume();
      }
      this.applyPreviewVisibility();
      return true;
    }

    if (this.startPromise) {
      return this.startPromise;
    }

    this.emitState({ state: 'starting', error: null, faceDetected: false });

    this.startPromise = (async () => {
      try {
        // 1. Check browser mediaDevices support (requires HTTPS or localhost)
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          this.emitState({
            state: 'error',
            faceDetected: false,
            error: {
              code: 'no_camera',
              message:
                'Trình duyệt không hỗ trợ API Webcam (hoặc đang chạy trên kết nối không bảo mật).',
            },
          });
          return false;
        }

        // Check if camera permission is already explicitly blocked in browser settings
        try {
          if (navigator.permissions?.query) {
            const perm = await navigator.permissions.query({
              name: 'camera' as PermissionName,
            });
            if (perm.state === 'denied') {
              this.emitState({
                state: 'error',
                faceDetected: false,
                error: {
                  code: 'permission_denied',
                  message:
                    'Trình duyệt đang chặn quyền Camera cho trang này. Hãy bấm biểu tượng ổ khóa trên thanh địa chỉ → Cho phép Camera rồi tải lại trang.',
                },
              });
              return false;
            }
          }
        } catch {
          // Some browsers do not support querying 'camera' permission; continue normally
        }

        // 2. Ensure WebGazer CDN script is ready
        let wg: WebGazerAPI;
        try {
          wg = await waitForWebGazerScript();
        } catch {
          this.emitState({
            state: 'error',
            faceDetected: false,
            error: {
              code: 'script_unavailable',
              message:
                'Không tải được thư viện WebGazer.js từ CDN chính thức. Vui lòng kiểm tra kết nối Internet.',
            },
          });
          return false;
        }

        // 3. Configure WebGazer safely BEFORE begin()
        // CRITICAL: WebGazer CDN defaults `faceMeshSolutionPath` to relative `./mediapipe/face_mesh`,
        // which does not exist on static hosts like Cloudflare Pages (causing MediaPipe WASM loader
        // to fail with "TypeError: t is not a function"). Point it to jsDelivr CDN with CORS=*.
        // Also configure 140x105 viewer dimensions via params so the face feedback box centers cleanly.
        try {
          if (wg.params) {
            wg.params.faceMeshSolutionPath = MEDIAPIPE_FACE_MESH_CDN;
            wg.params.videoViewerWidth = PREVIEW_WIDTH;
            wg.params.videoViewerHeight = PREVIEW_HEIGHT;
          }
          // Clean up any orphaned container from a previous interrupted startup attempt
          const staleContainer = document.getElementById('webgazerVideoContainer');
          if (staleContainer && !this.initialized) {
            staleContainer.remove();
          }

          wg.saveDataAcrossSessions?.(false);
          wg.setRegression?.('ridge');
          wg.applyKalmanFilter?.(true);
          wg.showPredictionPoints?.(false);
          wg.showVideoPreview?.(this.previewVisible);
          wg.showFaceOverlay?.(this.previewVisible);
          wg.showFaceFeedbackBox?.(this.previewVisible);
        } catch {
          // Safe guard for minor WebGazer CDN version differences
        }

        wg.setGazeListener((data: WebGazerData | null) => {
          if (!data) return;

          const now = performance.now();
          // Run through Smart Gaze pipeline: Invalid/Viewport Reject -> Median(5) -> One Euro(1.0, 0.007)
          const filtered = this.smartFilter.process(
            { x: data.x, y: data.y, timestampMs: now },
            window.innerWidth,
            window.innerHeight
          );

          if (!filtered) {
            return;
          }

          this.lastSignalAt = now;
          this.latestGaze = filtered;

          if (!this.snapshot.faceDetected && this.snapshot.state === 'ready') {
            this.emitState({ faceDetected: true });
          }

          for (const listener of this.gazeListeners) {
            listener(filtered);
          }
        });

        // 4. Open webcam ONCE directly inside WebGazer (avoid double getUserMedia hardware lock race)
        await wg.begin();

        // 5. Post-begin configuration (now video DOM elements exist safely)
        try {
          wg.removeMouseEventListeners?.();
          wg.showPredictionPoints?.(false);
          if (document.getElementById('webgazerVideoFeed')) {
            wg.setVideoViewerSize?.(PREVIEW_WIDTH, PREVIEW_HEIGHT);
          }
        } catch {
          // CSS overrides in index.css guarantee 140x105px preview styling
        }

        this.initialized = true;
        this.applyPreviewVisibility();
        this.emitState({ state: 'ready', error: null });
        this.startFaceMonitor();

        return true;
      } catch (err) {
        console.error('[EyeSpeak AI] WebGazer startup failed:', err);
        this.emitState({
          state: 'error',
          faceDetected: false,
          error: mapCameraError(err),
        });
        return false;
      } finally {
        this.startPromise = null;
      }
    })();

    return this.startPromise;
  }

  public clearCalibrationData() {
    this.smartFilter.reset();
    const wg = window.webgazer;
    if (wg && this.initialized) {
      try {
        wg.saveDataAcrossSessions?.(false);
        wg.removeMouseEventListeners?.();
        void wg.clearData();
      } catch {
        // Ignore if internal storage is empty
      }
    }
  }

  public recordCalibrationSample(targetX: number, targetY: number) {
    const wg = window.webgazer;
    if (!wg || !this.initialized) return;
    try {
      wg.recordScreenPosition(targetX, targetY, 'click');
    } catch {
      // Safe fallback if tracker is warming up
    }
  }

  public pause() {
    this.smartFilter.reset();
    const wg = window.webgazer;
    if (!wg || !this.initialized) return;
    try {
      wg.pause();
      this.emitState({ state: 'paused' });
    } catch {
      // Ignore pause race
    }
  }

  public resume() {
    this.smartFilter.reset();
    const wg = window.webgazer;
    if (!wg || !this.initialized) return;
    try {
      wg.resume();
      this.lastSignalAt = performance.now();
      this.emitState({ state: 'ready', error: null });
      this.startFaceMonitor();
    } catch {
      // Ignore resume race
    }
  }

  public dispose() {
    this.stopFaceMonitor();
    this.smartFilter.reset();
    const wg = window.webgazer;
    if (wg && this.initialized) {
      try {
        wg.clearGazeListener();
        wg.end();
      } catch {
        // Ignore teardown issues
      }
    }
    this.initialized = false;
    this.latestGaze = null;
    this.emitState({ state: 'idle', faceDetected: false, error: null });
  }
}

export const webgazerManager = new WebGazerManager();
