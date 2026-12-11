export type ScreenView = 'hero' | 'board';

export type TrackingStatus = 'uncalibrated' | 'calibrated' | 'paused';

export type BoardLayout = '2x3' | '2x2';

export type PhraseAccent = 'blue' | 'rose' | 'amber' | 'emerald' | 'indigo' | 'cyan';

export interface PhraseItem {
  id: string;
  label: string;
  spokenText: string;
  subtitle: string;
  accent: PhraseAccent;
  icon: 'water' | 'pain' | 'help' | 'hungry' | 'family' | 'keyboard';
  isKeyboard?: boolean;
  priority?: boolean;
}

export interface HistoryEntry {
  id: string;
  label: string;
  text: string;
  timestamp: string;
  triggerType: 'click' | 'dwell' | 'keyboard' | 'replay';
}

export interface AppSettings {
  layout: BoardLayout;
  dwellTimeMs: number;
  speechRate: number;
  speechPitch: number;
  voiceURI: string;
  enableHoverDwellInDemo: boolean;
  showCameraPreview: boolean;
}

export interface ExperimentEvent {
  id: string;
  timestamp: string;
  eventType: 'selection_success' | 'early_cancel';
  target: string;
  mode: 'webcam' | 'demo_mouse';
  durationSec: number | null;
  calibrationErrorPx: number | null;
}

export interface LiveGazeTelemetry {
  fps: number;
  rawX: number | null;
  rawY: number | null;
  filteredX: number | null;
  filteredY: number | null;
  source: 'webcam' | 'mouse' | 'none';
  updatedAt: number;
}

export interface SessionMetrics {
  totalSpoken: number;
  successfulSelections: number;
  earlyCancels: number;
  totalCompletionMs: number;
  timedSelectionsCount: number;
  clickTriggers: number;
  dwellTriggers: number;
  keyboardMessages: number;
  replayCount: number;
  calibrationAccuracy: number | null;
  calibrationErrorPx: number | null;
  lastCalibrationAt: string | null;
  sessionStartedAt: string;
  events: ExperimentEvent[];
}
