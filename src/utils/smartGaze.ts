/**
 * Smart Gaze Algorithm Module — EyeSpeak AI (Vòng 3)
 *
 * 1. Signal Filter Pipeline:
 *    - Invalid / Out-of-viewport rejection (null, NaN, outside viewport)
 *    - Median Filter (window = 5) to suppress blink spikes & outliers
 *    - One Euro Filter (minCutoff = 1.0, beta = 0.007) for low-latency adaptive smoothing
 *
 * 2. Dwell-Time & Hysteresis State Machine:
 *    - Configurable dwell duration (default 1500ms; range 800ms–3000ms)
 *    - 18px spatial hysteresis margin around the active tile to tolerate micro-jitter
 *    - 180ms leave-grace window; leaving longer, pausing, or face loss immediately resets to 0
 *    - 2500ms per-tile anti-repeat cooldown after confirmation
 */

export interface RawGazeInput {
  x: number;
  y: number;
  timestampMs?: number;
}

export interface FilteredGazePoint {
  x: number;
  y: number;
  rawX: number;
  rawY: number;
  timestamp: number;
}

export interface SmartGazeFilterOptions {
  medianWindow?: number;
  minCutoff?: number;
  beta?: number;
  dCutoff?: number;
}

export interface TileBounds {
  id: string;
  left: number;
  right: number;
  top: number;
  bottom: number;
}

export interface SmartGazeDwellOptions {
  dwellTimeMs?: number;
  hysteresisPx?: number;
  leaveGraceMs?: number;
  cooldownMs?: number;
}

export interface SmartGazeFrameState {
  activeTileId: string | null;
  progress: number;
  triggeredTileId: string | null;
  triggeredDurationMs: number | null;
  cancelledTileId: string | null;
  cooldownTileIds: Set<string>;
}

/**
 * 1D One Euro Filter (Casiez et al., CHI 2012)
 */
class OneEuroFilter1D {
  private readonly minCutoff: number;
  private readonly beta: number;
  private readonly dCutoff: number;

  private prevX: number | null = null;
  private prevDx = 0;
  private prevTimeMs: number | null = null;

  constructor(minCutoff = 1.0, beta = 0.007, dCutoff = 1.0) {
    this.minCutoff = minCutoff;
    this.beta = beta;
    this.dCutoff = dCutoff;
  }

  private alpha(cutoffHz: number, dtSec: number): number {
    const tau = 1 / (2 * Math.PI * cutoffHz);
    return 1 / (1 + tau / dtSec);
  }

  public filter(value: number, timestampMs: number): number {
    if (this.prevX === null || this.prevTimeMs === null) {
      this.prevX = value;
      this.prevDx = 0;
      this.prevTimeMs = timestampMs;
      return value;
    }

    const dtMs = timestampMs - this.prevTimeMs;
    // Guard against duplicate or reversed timestamps
    if (dtMs <= 0) {
      return this.prevX;
    }

    // If signal paused for a long gap (> 600ms), re-anchor smoothly
    if (dtMs > 600) {
      this.prevX = value;
      this.prevDx = 0;
      this.prevTimeMs = timestampMs;
      return value;
    }

    const dtSec = Math.max(dtMs / 1000, 1 / 240);
    this.prevTimeMs = timestampMs;

    const rawDx = (value - this.prevX) / dtSec;
    const alphaD = this.alpha(this.dCutoff, dtSec);
    const filteredDx = alphaD * rawDx + (1 - alphaD) * this.prevDx;
    this.prevDx = filteredDx;

    const adaptiveCutoff = this.minCutoff + this.beta * Math.abs(filteredDx);
    const alphaX = this.alpha(adaptiveCutoff, dtSec);
    const filteredX = alphaX * value + (1 - alphaX) * this.prevX;
    this.prevX = filteredX;

    return filteredX;
  }

  public reset() {
    this.prevX = null;
    this.prevDx = 0;
    this.prevTimeMs = null;
  }
}

function computeMedian(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) {
    return sorted[mid];
  }
  return (sorted[mid - 1] + sorted[mid]) / 2;
}

/**
 * Signal pipeline:
 * Invalid/Out-of-viewport rejection -> Median Filter (5) -> One Euro Filter (1.0, 0.007)
 */
export class SmartGazeFilter {
  private readonly medianWindow: number;
  private readonly xBuffer: number[] = [];
  private readonly yBuffer: number[] = [];
  private readonly filterX: OneEuroFilter1D;
  private readonly filterY: OneEuroFilter1D;

  constructor(options: SmartGazeFilterOptions = {}) {
    this.medianWindow = options.medianWindow ?? 5;
    const minCutoff = options.minCutoff ?? 1.0;
    const beta = options.beta ?? 0.007;
    const dCutoff = options.dCutoff ?? 1.0;

    this.filterX = new OneEuroFilter1D(minCutoff, beta, dCutoff);
    this.filterY = new OneEuroFilter1D(minCutoff, beta, dCutoff);
  }

  public process(
    input: RawGazeInput | null | undefined,
    viewportWidth: number,
    viewportHeight: number
  ): FilteredGazePoint | null {
    // 1. Reject null, undefined, NaN, Infinity, or out-of-viewport coordinates
    if (!input) return null;
    const { x, y } = input;

    if (!Number.isFinite(x) || !Number.isFinite(y)) {
      return null;
    }

    if (x < 0 || y < 0 || x > viewportWidth || y > viewportHeight) {
      return null;
    }

    const nowMs = input.timestampMs ?? performance.now();

    // 2. Median Filter (window = 5) to reject blink spikes & sudden glitches
    this.xBuffer.push(x);
    this.yBuffer.push(y);
    if (this.xBuffer.length > this.medianWindow) {
      this.xBuffer.shift();
      this.yBuffer.shift();
    }

    const medianX = computeMedian(this.xBuffer);
    const medianY = computeMedian(this.yBuffer);

    // 3. One Euro Filter (minCutoff = 1.0, beta = 0.007)
    const smoothX = Math.max(
      0,
      Math.min(viewportWidth, this.filterX.filter(medianX, nowMs))
    );
    const smoothY = Math.max(
      0,
      Math.min(viewportHeight, this.filterY.filter(medianY, nowMs))
    );

    return {
      x: smoothX,
      y: smoothY,
      rawX: x,
      rawY: y,
      timestamp: nowMs,
    };
  }

  public reset() {
    this.xBuffer.length = 0;
    this.yBuffer.length = 0;
    this.filterX.reset();
    this.filterY.reset();
  }
}

function isPointInsideBounds(
  x: number,
  y: number,
  bounds: TileBounds,
  marginPx = 0
): boolean {
  return (
    x >= bounds.left - marginPx &&
    x <= bounds.right + marginPx &&
    y >= bounds.top - marginPx &&
    y <= bounds.bottom + marginPx
  );
}

/**
 * Dwell-time + 18px Hysteresis + 180ms Leave Grace + 2.5s Cooldown Engine
 */
export class SmartGazeDwellEngine {
  private readonly hysteresisPx: number;
  private readonly leaveGraceMs: number;
  private readonly cooldownMs: number;
  private readonly minCancelThresholdMs = 150;

  private activeTileId: string | null = null;
  private dwellStartedWallMs: number | null = null;
  private dwellAccumulatedMs = 0;
  private lastTickMs: number | null = null;
  private leftZoneAtMs: number | null = null;
  private readonly cooldownUntilMap = new Map<string, number>();

  constructor(options: SmartGazeDwellOptions = {}) {
    this.hysteresisPx = options.hysteresisPx ?? 22;
    this.leaveGraceMs = options.leaveGraceMs ?? 180;
    this.cooldownMs = options.cooldownMs ?? 2500;
  }

  public cancelActiveDwell(): string | null {
    const cancelled =
      this.activeTileId !== null &&
      this.dwellAccumulatedMs >= this.minCancelThresholdMs
        ? this.activeTileId
        : null;
    this.activeTileId = null;
    this.dwellStartedWallMs = null;
    this.dwellAccumulatedMs = 0;
    this.lastTickMs = null;
    this.leftZoneAtMs = null;
    return cancelled;
  }

  public resetAll() {
    this.cancelActiveDwell();
    this.cooldownUntilMap.clear();
  }

  public update(
    point: FilteredGazePoint | null,
    tiles: TileBounds[],
    nowMs: number,
    runtime: {
      dwellTimeMs: number;
      paused: boolean;
      faceLost: boolean;
    }
  ): SmartGazeFrameState {
    let cancelledTileId: string | null = null;

    // Purge expired cooldowns
    const activeCooldowns = new Set<string>();
    for (const [tileId, until] of this.cooldownUntilMap.entries()) {
      if (until <= nowMs) {
        this.cooldownUntilMap.delete(tileId);
      } else {
        activeCooldowns.add(tileId);
      }
    }

    // Immediately cancel & reset dwell if paused, face lost, or no valid point
    if (runtime.paused || runtime.faceLost || !point) {
      cancelledTileId = this.cancelActiveDwell();
      return {
        activeTileId: null,
        progress: 0,
        triggeredTileId: null,
        triggeredDurationMs: null,
        cancelledTileId,
        cooldownTileIds: activeCooldowns,
      };
    }

    const dwellDuration = Math.max(800, Math.min(3000, runtime.dwellTimeMs));

    // Check active tile with 18px Hysteresis margin & 180ms leave grace
    if (this.activeTileId !== null) {
      const currentTile = tiles.find((t) => t.id === this.activeTileId);

      if (!currentTile || activeCooldowns.has(this.activeTileId)) {
        cancelledTileId = this.cancelActiveDwell();
      } else {
        const insideWithHysteresis = isPointInsideBounds(
          point.x,
          point.y,
          currentTile,
          this.hysteresisPx
        );

        if (insideWithHysteresis) {
          const dt =
            this.lastTickMs !== null ? Math.max(0, Math.min(120, nowMs - this.lastTickMs)) : 0;
          this.dwellAccumulatedMs += dt;
          this.lastTickMs = nowMs;
          this.leftZoneAtMs = null;
        } else {
          // Gaze moved outside 18px hysteresis margin — check 180ms grace window
          if (this.leftZoneAtMs === null) {
            this.leftZoneAtMs = nowMs;
          }
          this.lastTickMs = nowMs;

          if (nowMs - this.leftZoneAtMs > this.leaveGraceMs) {
            cancelledTileId = this.cancelActiveDwell();
          }
        }
      }
    }

    // If no active tile is dwelling, test exact bounding rect for a new tile
    if (this.activeTileId === null) {
      const hit = tiles.find(
        (t) => !activeCooldowns.has(t.id) && isPointInsideBounds(point.x, point.y, t, 0)
      );
      if (hit) {
        this.activeTileId = hit.id;
        this.dwellStartedWallMs = nowMs;
        this.dwellAccumulatedMs = 0;
        this.lastTickMs = nowMs;
        this.leftZoneAtMs = null;
      }
    }

    if (this.activeTileId === null) {
      return {
        activeTileId: null,
        progress: 0,
        triggeredTileId: null,
        triggeredDurationMs: null,
        cancelledTileId,
        cooldownTileIds: activeCooldowns,
      };
    }

    const progress = Math.min(1, this.dwellAccumulatedMs / dwellDuration);

    if (progress >= 1) {
      const confirmedId = this.activeTileId;
      const wallDurationMs =
        this.dwellStartedWallMs !== null
          ? Math.max(dwellDuration, nowMs - this.dwellStartedWallMs)
          : dwellDuration;
      this.cooldownUntilMap.set(confirmedId, nowMs + this.cooldownMs);
      activeCooldowns.add(confirmedId);
      // Confirmed selection is NOT an early cancel
      this.activeTileId = null;
      this.dwellStartedWallMs = null;
      this.dwellAccumulatedMs = 0;
      this.lastTickMs = null;
      this.leftZoneAtMs = null;

      return {
        activeTileId: null,
        progress: 0,
        triggeredTileId: confirmedId,
        triggeredDurationMs: wallDurationMs,
        cancelledTileId: null,
        cooldownTileIds: activeCooldowns,
      };
    }

    return {
      activeTileId: this.activeTileId,
      progress,
      triggeredTileId: null,
      triggeredDurationMs: null,
      cancelledTileId,
      cooldownTileIds: activeCooldowns,
    };
  }
}

/**
 * Gentle "tinh" confirmation chime synthesized via Web Audio API (no external MP3).
 */
let sharedAudioCtx: AudioContext | null = null;

export function playSmartGazeChime(): void {
  if (typeof window === 'undefined') return;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;

  try {
    if (!sharedAudioCtx) {
      sharedAudioCtx = new AudioCtx();
    }
    if (sharedAudioCtx.state === 'suspended') {
      void sharedAudioCtx.resume();
    }

    const now = sharedAudioCtx.currentTime;

    // Primary crystalline bell tone (C6 = 1046.5Hz)
    const osc1 = sharedAudioCtx.createOscillator();
    const gain1 = sharedAudioCtx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(1046.5, now);
    gain1.gain.setValueAtTime(0.0001, now);
    gain1.gain.exponentialRampToValueAtTime(0.14, now + 0.015);
    gain1.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);

    osc1.connect(gain1);
    gain1.connect(sharedAudioCtx.destination);
    osc1.start(now);
    osc1.stop(now + 0.38);

    // Subtle bright harmonic shimmer (E6 = 1318.5Hz)
    const osc2 = sharedAudioCtx.createOscillator();
    const gain2 = sharedAudioCtx.createGain();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(1318.5, now + 0.03);
    gain2.gain.setValueAtTime(0.0001, now + 0.03);
    gain2.gain.exponentialRampToValueAtTime(0.06, now + 0.05);
    gain2.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);

    osc2.connect(gain2);
    gain2.connect(sharedAudioCtx.destination);
    osc2.start(now + 0.03);
    osc2.stop(now + 0.34);
  } catch {
    // Ignore autoplay restrictions safely
  }
}
