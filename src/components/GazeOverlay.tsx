import { useEffect, useRef } from 'react';
import type { GazePoint } from '../services/webgazerManager';
import type { LiveGazeTelemetry } from '../types';
import {
  playSmartGazeChime,
  SmartGazeDwellEngine,
  SmartGazeFilter,
  type FilteredGazePoint,
  type TileBounds,
} from '../utils/smartGaze';

export type SmartGazeInputMode = 'webcam' | 'mouse';

interface GazeOverlayProps {
  gazeRef: React.MutableRefObject<GazePoint | null>;
  telemetryRef: React.MutableRefObject<LiveGazeTelemetry>;
  inputMode: SmartGazeInputMode;
  visible: boolean;
  enableTileDwell: boolean;
  isPaused: boolean;
  faceLost: boolean;
  dwellTimeMs: number;
  onGazeTriggerTile?: (tileId: string, durationMs: number) => void;
  onGazeEarlyCancel?: (tileId: string) => void;
}

const DOT_RADIUS_PX = 14;
// Must match the enlarged high-visibility SVG ring radius (r = 36) inside CommunicationTile.tsx
export const TILE_DWELL_RING_RADIUS = 36;
export const TILE_DWELL_RING_CIRCUMFERENCE = 2 * Math.PI * TILE_DWELL_RING_RADIUS;

/**
 * Unified Smart Gaze rAF Renderer & Dwell Controller.
 *
 * - Runs BOTH Webcam gaze and Demo (Mouse) cursor through the exact Smart Gaze pipeline
 *   (Invalid rejection -> Median(5) -> One Euro(1.0, 0.007) -> Dwell + 18px Hysteresis
 *    + 180ms Leave Grace + 2.5s Cooldown).
 * - Updates the glowing Cyan gaze dot, tile/key SVG progress rings, cyan borders,
 *   emerald flashes, "Đã chọn" cooldown states, and live telemetry ref directly in rAF
 *   with ZERO 60fps React re-renders.
 */
export function GazeOverlay({
  gazeRef,
  telemetryRef,
  inputMode,
  visible,
  enableTileDwell,
  isPaused,
  faceLost,
  dwellTimeMs,
  onGazeTriggerTile,
  onGazeEarlyCancel,
}: GazeOverlayProps) {
  const dotRef = useRef<HTMLDivElement | null>(null);
  const onTriggerRef = useRef(onGazeTriggerTile);
  const onCancelRef = useRef(onGazeEarlyCancel);
  onTriggerRef.current = onGazeTriggerTile;
  onCancelRef.current = onGazeEarlyCancel;

  const runtimeRef = useRef({
    enableTileDwell,
    isPaused,
    faceLost,
    dwellTimeMs,
  });
  runtimeRef.current = {
    enableTileDwell,
    isPaused,
    faceLost,
    dwellTimeMs,
  };

  useEffect(() => {
    const clearAllTileVisuals = () => {
      const tiles = document.querySelectorAll<HTMLElement>('[data-gaze-tile]');
      tiles.forEach((tile) => {
        const id = tile.dataset.gazeTile;
        tile.removeAttribute('data-gaze-focused');
        tile.removeAttribute('data-gaze-cooldown');
        if (!id) return;

        const bar = tile.querySelector<HTMLElement>(`[data-gaze-progress="${id}"]`);
        if (bar) bar.style.width = '0%';

        const ringWrap = tile.querySelector<HTMLElement>(`[data-gaze-ring-wrap="${id}"]`);
        if (ringWrap) ringWrap.style.opacity = '0';

        const ringCircle = tile.querySelector<SVGCircleElement>(
          `[data-gaze-ring-circle="${id}"]`
        );
        if (ringCircle) {
          ringCircle.style.strokeDashoffset = `${TILE_DWELL_RING_CIRCUMFERENCE}`;
        }

        const ringText = tile.querySelector<HTMLElement>(`[data-gaze-ring-text="${id}"]`);
        if (ringText) ringText.textContent = '0%';
      });
    };

    if (!visible) {
      if (dotRef.current) {
        dotRef.current.style.opacity = '0';
      }
      telemetryRef.current = {
        fps: 0,
        rawX: null,
        rawY: null,
        filteredX: null,
        filteredY: null,
        source: 'none',
        updatedAt: performance.now(),
      };
      clearAllTileVisuals();
      return;
    }

    const mouseFilter = new SmartGazeFilter({
      medianWindow: 7,
      minCutoff: 0.55,
      beta: 0.003,
    });
    const dwellEngine = new SmartGazeDwellEngine({
      hysteresisPx: 30,
      gracePeriodMs: 350,
      decaySpeedMultiplier: 1.8,
      cooldownMs: 2500,
    });

    let rawMousePos: { x: number; y: number } | null = null;
    const flashTimers = new Map<string, number>();

    // Rolling 1000ms timestamps for accurate prediction FPS calculation
    const sampleTimestamps: number[] = [];
    let lastWebcamSampleTs = -1;

    const handleMouseMove = (e: MouseEvent) => {
      rawMousePos = { x: e.clientX, y: e.clientY };
    };

    const handleMouseLeave = () => {
      rawMousePos = null;
      mouseFilter.reset();
    };

    if (inputMode === 'mouse') {
      window.addEventListener('mousemove', handleMouseMove, { passive: true });
      document.addEventListener('mouseleave', handleMouseLeave);
    }

    const triggerFlash = (tileId: string) => {
      const tile = document.querySelector<HTMLElement>(`[data-gaze-tile="${tileId}"]`);
      if (!tile) return;

      const existing = flashTimers.get(tileId);
      if (existing !== undefined) {
        window.clearTimeout(existing);
      }

      tile.setAttribute('data-gaze-flash', 'true');
      const timerId = window.setTimeout(() => {
        tile.removeAttribute('data-gaze-flash');
        flashTimers.delete(tileId);
      }, 650);
      flashTimers.set(tileId, timerId);
    };

    let rafId = 0;

    const tick = (now: number) => {
      const {
        enableTileDwell: canDwell,
        isPaused: pausedNow,
        faceLost: faceLostNow,
        dwellTimeMs: targetDwellMs,
      } = runtimeRef.current;

      // 1. Obtain Smart-Gaze-filtered point from active source (Webcam OR Demo Mouse)
      let activePoint: FilteredGazePoint | null = null;

      if (inputMode === 'mouse') {
        if (rawMousePos && !pausedNow) {
          activePoint = mouseFilter.process(
            { x: rawMousePos.x, y: rawMousePos.y, timestampMs: now },
            window.innerWidth,
            window.innerHeight
          );
          if (activePoint) {
            sampleTimestamps.push(now);
          }
        }
      } else {
        const pt = gazeRef.current;
        if (pt && !pausedNow && !faceLostNow && now - pt.timestamp < 1400) {
          activePoint = pt;
          if (pt.timestamp !== lastWebcamSampleTs) {
            lastWebcamSampleTs = pt.timestamp;
            sampleTimestamps.push(now);
          }
        }
      }

      // Compute rolling 1-second FPS
      while (sampleTimestamps.length > 0 && now - sampleTimestamps[0] > 1000) {
        sampleTimestamps.shift();
      }

      // Write real-time telemetry directly into ref (0 React re-renders)
      telemetryRef.current = {
        fps: sampleTimestamps.length,
        rawX: activePoint ? Math.round(activePoint.rawX) : null,
        rawY: activePoint ? Math.round(activePoint.rawY) : null,
        filteredX: activePoint ? Math.round(activePoint.x) : null,
        filteredY: activePoint ? Math.round(activePoint.y) : null,
        source: activePoint ? inputMode : 'none',
        updatedAt: now,
      };

      // 2. Update glowing Cyan gaze dot directly via DOM transform (0 React re-renders)
      const dotEl = dotRef.current;
      if (dotEl) {
        if (activePoint) {
          const tx = activePoint.x - DOT_RADIUS_PX;
          const ty = activePoint.y - DOT_RADIUS_PX;
          dotEl.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0)`;
          dotEl.style.opacity = '1';
        } else {
          dotEl.style.opacity = '0';
        }
      }

      // 3. Collect all currently visible [data-gaze-tile] elements (main board OR keyboard)
      const tileElements = document.querySelectorAll<HTMLElement>('[data-gaze-tile]');
      const tileBounds: TileBounds[] = [];
      for (let i = 0; i < tileElements.length; i++) {
        const el = tileElements[i];
        const id = el.dataset.gazeTile;
        if (!id) continue;
        const r = el.getBoundingClientRect();
        if (r.width <= 0 || r.height <= 0) continue;
        tileBounds.push({
          id,
          left: r.left,
          right: r.right,
          top: r.top,
          bottom: r.bottom,
        });
      }

      const frame = dwellEngine.update(
        canDwell ? activePoint : null,
        tileBounds,
        now,
        {
          dwellTimeMs: targetDwellMs,
          paused: pausedNow || !canDwell,
          faceLost: inputMode === 'webcam' ? faceLostNow : false,
        }
      );

      // 4. Sync SVG circular ring, cyan focus border, progress bar, & cooldown badges via DOM
      for (let i = 0; i < tileElements.length; i++) {
        const tile = tileElements[i];
        const id = tile.dataset.gazeTile;
        if (!id) continue;

        const isFocused = frame.activeTileId === id;
        const isInCooldown = frame.cooldownTileIds.has(id);

        if (isFocused) {
          tile.setAttribute('data-gaze-focused', 'true');
        } else {
          tile.removeAttribute('data-gaze-focused');
        }

        if (isInCooldown) {
          tile.setAttribute('data-gaze-cooldown', 'true');
        } else {
          tile.removeAttribute('data-gaze-cooldown');
        }

        const pct = isFocused ? frame.progress : 0;
        const bar = tile.querySelector<HTMLElement>(`[data-gaze-progress="${id}"]`);
        if (bar) {
          bar.style.width = `${(pct * 100).toFixed(1)}%`;
        }

        const ringWrap = tile.querySelector<HTMLElement>(`[data-gaze-ring-wrap="${id}"]`);
        if (ringWrap) {
          ringWrap.style.opacity = isFocused && pct > 0.02 ? '1' : '0';
        }

        const ringCircle = tile.querySelector<SVGCircleElement>(
          `[data-gaze-ring-circle="${id}"]`
        );
        if (ringCircle) {
          const dashOffset = TILE_DWELL_RING_CIRCUMFERENCE * (1 - pct);
          ringCircle.style.strokeDashoffset = `${dashOffset.toFixed(2)}`;
        }

        const ringText = tile.querySelector<HTMLElement>(`[data-gaze-ring-text="${id}"]`);
        if (ringText) {
          ringText.textContent = `${Math.round(pct * 100)}%`;
        }
      }

      // 5. Track early cancellation (false-activation prevented)
      if (frame.cancelledTileId) {
        onCancelRef.current?.(frame.cancelledTileId);
      }

      // 6. Handle confirmed selection: Emerald flash + Web Audio "tinh" chime + callback
      if (frame.triggeredTileId) {
        playSmartGazeChime();
        triggerFlash(frame.triggeredTileId);
        onTriggerRef.current?.(
          frame.triggeredTileId,
          frame.triggeredDurationMs ?? targetDwellMs
        );
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      if (inputMode === 'mouse') {
        window.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseleave', handleMouseLeave);
      }
      flashTimers.forEach((timerId) => window.clearTimeout(timerId));
      flashTimers.clear();
      clearAllTileVisuals();
    };
  }, [gazeRef, telemetryRef, inputMode, visible]);

  return (
    <div
      ref={dotRef}
      aria-hidden="true"
      className="pointer-events-none fixed top-0 left-0 z-[70] flex h-7 w-7 items-center justify-center rounded-full opacity-0 transition-opacity duration-150 will-change-transform"
      style={{
        transform: 'translate3d(-100px, -100px, 0)',
        background:
          'radial-gradient(circle, rgba(255,255,255,0.96) 0%, rgba(0,194,255,0.92) 44%, rgba(0,194,255,0.22) 76%, transparent 100%)',
        boxShadow:
          '0 0 18px rgba(0, 194, 255, 0.95), 0 0 36px rgba(18, 110, 189, 0.55)',
      }}
    >
      <span className="h-2 w-2 rounded-full bg-white shadow-[0_0_6px_#ffffff]" />
    </div>
  );
}
