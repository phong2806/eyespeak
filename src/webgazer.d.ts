export interface WebGazerData {
  x: number;
  y: number;
}

export interface WebGazerAPI {
  params?: {
    faceMeshSolutionPath?: string;
    videoViewerWidth?: number;
    videoViewerHeight?: number;
    [key: string]: unknown;
  };
  setRegression: (name: string) => WebGazerAPI;
  setTracker?: (name: string) => WebGazerAPI;
  setGazeListener: (
    listener: (data: WebGazerData | null, elapsedTime: number) => void
  ) => WebGazerAPI;
  clearGazeListener: () => WebGazerAPI;
  begin: () => Promise<WebGazerAPI> | WebGazerAPI;
  pause: () => WebGazerAPI;
  resume: () => WebGazerAPI;
  end: () => void;
  clearData: () => Promise<void> | void;
  saveDataAcrossSessions: (save: boolean) => WebGazerAPI;
  showVideoPreview: (show: boolean) => WebGazerAPI;
  showFaceOverlay: (show: boolean) => WebGazerAPI;
  showFaceFeedbackBox: (show: boolean) => WebGazerAPI;
  showPredictionPoints: (show: boolean) => WebGazerAPI;
  applyKalmanFilter?: (apply: boolean) => WebGazerAPI;
  setVideoViewerSize?: (width: number, height: number) => WebGazerAPI;
  recordScreenPosition: (x: number, y: number, eventType?: string) => WebGazerAPI;
  removeMouseEventListeners?: () => WebGazerAPI;
  addMouseEventListeners?: () => WebGazerAPI;
  isReady?: () => boolean;
}

declare global {
  interface Window {
    webgazer?: WebGazerAPI;
  }
}

export {};
