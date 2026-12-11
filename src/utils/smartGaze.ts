/**
 * Smart Gaze Algorithm Module — EyeSpeak AI (Vòng 6 Upgrade)
 *
 * 1. Signal Filter Pipeline:
 *    - Invalid / Out-of-viewport rejection (null, NaN, outside viewport)
 *    - Median Filter (window = 7) to strongly suppress blink spikes & micro-glitches
 *    - One Euro Filter (minCutoff = 0.55, beta = 0.003) for ultra-steady fixation smoothing
 *
 * 2. Magnetic Dwell-Time, Wide Hysteresis & Grace + Smooth Decay State Machine:
 *    - Configurable dwell duration (default 1500ms; range 800ms–3000ms)
 *    - 30px spatial hysteresis margin around the active tile + magnetic gap priority
 *    - 350ms Grace Period: brief jitter outside the tile holds progress intact
 *    - Smooth Decay: leaving > 350ms smoothly decays progress back toward 0 instead of hard snapping
 *    - Instant safe reset to 0 on Pause or Face Signal Loss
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
  gracePeriodMs?: number;
  decaySpeedMultiplier?: number;
  cooldownMs?: number;
}

export interface SmartGazeFrameState {
  activeTileId: string | null;
  progress: number;
  isDecaying: boolean;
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

  constructor(minCutoff = 0.55, beta = 0.003, dCutoff = 1.0) {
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
    if (dtMs <= 0) {
      return this.prevX;
    }

    // Re-anchor smoothly if signal paused for a long gap (> 600ms)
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
 * Invalid/Out-of-viewport rejection -> Median Filter (7) -> One Euro Filter (0.55, 0.003)
 */
export class SmartGazeFilter {
  private readonly medianWindow: number;
  private readonly xBuffer: number[] = [];
  private readonly yBuffer: number[] = [];
  private readonly filterX: OneEuroFilter1D;
  private readonly filterY: OneEuroFilter1D;

  constructor(options: SmartGazeFilterOptions = {}) {
    this.medianWindow = options.medianWindow ?? 7;
    const minCutoff = options.minCutoff ?? 0.55;
    const beta = options.beta ?? 0.003;
    const dCutoff = options.dCutoff ?? 1.0;

    this.filterX = new OneEuroFilter1D(minCutoff, beta, dCutoff);
    this.filterY = new OneEuroFilter1D(minCutoff, beta, dCutoff);
  }

  public process(
    input: RawGazeInput | null | undefined,
    viewportWidth: number,
    viewportHeight: number
  ): FilteredGazePoint | null {
    if (!input) return null;
    const { x, y } = input;

    if (!Number.isFinite(x) || !Number.isFinite(y)) {
      return null;
    }

    if (x < 0 || y < 0 || x > viewportWidth || y > viewportHeight) {
      return null;
    }

    const nowMs = input.timestampMs ?? performance.now();

    // Median Filter (window = 7) to cancel blink spikes & erratic jumps
    this.xBuffer.push(x);
    this.yBuffer.push(y);
    if (this.xBuffer.length > this.medianWindow) {
      this.xBuffer.shift();
      this.yBuffer.shift();
    }

    const medianX = computeMedian(this.xBuffer);
    const medianY = computeMedian(this.yBuffer);

    // One Euro Filter (minCutoff = 0.55, beta = 0.003) for calm, steady fixation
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

function distanceToRect(x: number, y: number, bounds: TileBounds): number {
  const dx = Math.max(bounds.left - x, 0, x - bounds.right);
  const dy = Math.max(bounds.top - y, 0, y - bounds.bottom);
  return Math.hypot(dx, dy);
}

/**
 * Magnetic Dwell-Time + 30px Hysteresis + 350ms Grace Period + Smooth Decay + 2.5s Cooldown
 */
export class SmartGazeDwellEngine {
  private readonly hysteresisPx: number;
  private readonly gracePeriodMs: number;
  private readonly decaySpeedMultiplier: number;
  private readonly cooldownMs: number;
  private readonly minCancelThresholdMs = 180;
  private readonly magneticGapRadiusPx = 56;

  private activeTileId: string | null = null;
  private dwellStartedWallMs: number | null = null;
  private dwellAccumulatedMs = 0;
  private peakAccumulatedMs = 0;
  private lastTickMs: number | null = null;
  private leftZoneAtMs: number | null = null;
  private readonly cooldownUntilMap = new Map<string, number>();

  constructor(options: SmartGazeDwellOptions = {}) {
    this.hysteresisPx = options.hysteresisPx ?? 30;
    this.gracePeriodMs = options.gracePeriodMs ?? 350;
    this.decaySpeedMultiplier = options.decaySpeedMultiplier ?? 1.8;
    this.cooldownMs = options.cooldownMs ?? 2500;
  }

  public cancelActiveDwell(): string | null {
    const cancelled =
      this.activeTileId !== null &&
      this.peakAccumulatedMs >= this.minCancelThresholdMs
        ? this.activeTileId
        : null;
    this.activeTileId = null;
    this.dwellStartedWallMs = null;
    this.dwellAccumulatedMs = 0;
    this.peakAccumulatedMs = 0;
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
    let isDecaying = false;

    // Purge expired cooldowns
    const activeCooldowns = new Set<string>();
    for (const [tileId, until] of this.cooldownUntilMap.entries()) {
      if (until <= nowMs) {
        this.cooldownUntilMap.delete(tileId);
      } else {
        activeCooldowns.add(tileId);
      }
    }

    // Safety first: Pause or Face Signal Loss ALWAYS resets immediately to 0
    if (runtime.paused || runtime.faceLost || !point) {
      cancelledTileId = this.cancelActiveDwell();
      return {
        activeTileId: null,
        progress: 0,
        isDecaying: false,
        triggeredTileId: null,
        triggeredDurationMs: null,
        cancelledTileId,
        cooldownTileIds: activeCooldowns,
      };
    }

    const dwellDuration = Math.max(800, Math.min(3000, runtime.dwellTimeMs));
    const dt =
      this.lastTickMs !== null
        ? Math.max(0, Math.min(120, nowMs - this.lastTickMs))
        : 0;
    this.lastTickMs = nowMs;

    // Evaluate active tile with 30px Hysteresis + Magnetic Gap Holding + 350ms Grace + Smooth Decay
    if (this.activeTileId !== null) {
      const currentTile = tiles.find((t) => t.id === this.activeTileId);

      if (!currentTile || activeCooldowns.has(this.activeTileId)) {
        cancelledTileId = this.cancelActiveDwell();
      } else {
        const insideHysteresis = isPointInsideBounds(
          point.x,
          point.y,
          currentTile,
          this.hysteresisPx
        );

        // Check whether gaze fell into empty inter-tile gap (not inside any other tile)
        const hitOtherTile = tiles.find(
          (t) =>
            t.id !== this.activeTileId &&
            !activeCooldowns.has(t.id) &&
            isPointInsideBounds(point.x, point.y, t, 0)
        );
        const insideMagneticGap =
          !hitOtherTile &&
          distanceToRect(point.x, point.y, currentTile) <= this.magneticGapRadiusPx;

        if (insideHysteresis || insideMagneticGap) {
          // Actively holding gaze on target (or magnetic buffer in inter-tile gap)
          this.dwellAccumulatedMs += dt;
          if (this.dwellAccumulatedMs > this.peakAccumulatedMs) {
            this.peakAccumulatedMs = this.dwellAccumulatedMs;
          }
          this.leftZoneAtMs = null;
        } else {
          // Gaze left target + magnetic zone
          if (this.leftZoneAtMs === null) {
            this.leftZoneAtMs = nowMs;
          }
          const awayMs = nowMs - this.leftZoneAtMs;

          if (awayMs <= this.gracePeriodMs) {
            // Grace Period (< 350ms): hold progress steady without resetting
          } else {
            // Smooth Decay (> 350ms): gently decay progress back down to 0
            isDecaying = true;
            this.dwellAccumulatedMs = Math.max(
              0,
              this.dwellAccumulatedMs - dt * this.decaySpeedMultiplier
            );

            if (this.dwellAccumulatedMs <= 0) {
              cancelledTileId = this.cancelActiveDwell();
            }
          }
        }
      }
    }

    // If no active tile is dwelling, acquire target via exact rect or subtle 14px magnetic capture
    if (this.activeTileId === null) {
      let hit = tiles.find(
        (t) => !activeCooldowns.has(t.id) && isPointInsideBounds(point.x, point.y, t, 0)
      );

      // Magnetic Hit-Testing: if gaze lands in a narrow gap between tiles, snap to nearest tile within 16px
      if (!hit) {
        let closest: TileBounds | null = null;
        let closestDist = 16;
        for (const t of tiles) {
          if (activeCooldowns.has(t.id)) continue;
          const dist = distanceToRect(point.x, point.y, t);
          if (dist < closestDist) {
            closestDist = dist;
            closest = t;
          }
        }
        if (closest) {
          hit = closest;
        }
      }

      if (hit) {
        this.activeTileId = hit.id;
        this.dwellStartedWallMs = nowMs;
        this.dwellAccumulatedMs = 0;
        this.peakAccumulatedMs = 0;
        this.leftZoneAtMs = null;
      }
    }

    if (this.activeTileId === null) {
      return {
        activeTileId: null,
        progress: 0,
        isDecaying: false,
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

      this.activeTileId = null;
      this.dwellStartedWallMs = null;
      this.dwellAccumulatedMs = 0;
      this.peakAccumulatedMs = 0;
      this.leftZoneAtMs = null;

      return {
        activeTileId: null,
        progress: 0,
        isDecaying: false,
        triggeredTileId: confirmedId,
        triggeredDurationMs: wallDurationMs,
        cancelledTileId: null,
        cooldownTileIds: activeCooldowns,
      };
    }

    return {
      activeTileId: this.activeTileId,
      progress,
      isDecaying,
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
