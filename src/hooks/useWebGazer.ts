import { useCallback, useEffect, useRef, useState } from 'react';
import {
  webgazerManager,
  type CameraEngineState,
  type CameraErrorInfo,
  type GazePoint,
  type WebGazerEngineSnapshot,
} from '../services/webgazerManager';

export interface UseWebGazerResult {
  gazeRef: React.MutableRefObject<GazePoint | null>;
  engineState: CameraEngineState;
  faceDetected: boolean;
  cameraError: CameraErrorInfo | null;
  startCamera: () => Promise<boolean>;
  pauseCamera: () => void;
  resumeCamera: () => void;
  clearCalibrationData: () => void;
  recordCalibrationSample: (x: number, y: number) => void;
}

export function useWebGazer(showCameraPreview: boolean): UseWebGazerResult {
  const [snapshot, setSnapshot] = useState<WebGazerEngineSnapshot>(() =>
    webgazerManager.getSnapshot()
  );

  // Continuous 60fps gaze coordinates stored strictly in ref — NEVER triggers React re-renders
  const gazeRef = useRef<GazePoint | null>(webgazerManager.getLatestGaze());

  useEffect(() => {
    const unsubState = webgazerManager.subscribeState(setSnapshot);
    const unsubGaze = webgazerManager.subscribeGaze((point) => {
      gazeRef.current = point;
    });

    return () => {
      unsubState();
      unsubGaze();
    };
  }, []);

  useEffect(() => {
    webgazerManager.setPreviewVisible(showCameraPreview);
  }, [showCameraPreview]);

  const startCamera = useCallback(() => webgazerManager.ensureStarted(), []);
  const pauseCamera = useCallback(() => webgazerManager.pause(), []);
  const resumeCamera = useCallback(() => webgazerManager.resume(), []);
  const clearCalibrationData = useCallback(
    () => webgazerManager.clearCalibrationData(),
    []
  );
  const recordCalibrationSample = useCallback((x: number, y: number) => {
    webgazerManager.recordCalibrationSample(x, y);
  }, []);

  return {
    gazeRef,
    engineState: snapshot.state,
    faceDetected: snapshot.faceDetected,
    cameraError: snapshot.error,
    startCamera,
    pauseCamera,
    resumeCamera,
    clearCalibrationData,
    recordCalibrationSample,
  };
}
