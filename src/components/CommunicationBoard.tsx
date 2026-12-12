import { useCallback, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  ChevronLeft,
  ChevronRight,
  Grid2X2,
  LayoutGrid,
  Loader2,
  MousePointerClick,
  PauseCircle,
  PlayCircle,
  RefreshCw,
} from 'lucide-react';
import { COMMUNICATION_PHRASES } from '../data/phrases';
import type {
  CameraEngineState,
  CameraErrorInfo,
  GazePoint,
} from '../services/webgazerManager';
import type {
  AppSettings,
  HistoryEntry,
  LiveGazeTelemetry,
  PhraseItem,
  SessionMetrics,
  TrackingStatus,
} from '../types';
import {
  CalibrationModal,
  type CalibrationCompletionPayload,
} from './CalibrationModal';
import { CommunicationTile } from './CommunicationTile';
import { GazeOverlay } from './GazeOverlay';
import { MessagePanel } from './MessagePanel';
import { MetricsModal } from './MetricsModal';
import { SettingsModal } from './SettingsModal';
import { TopNavBar } from './TopNavBar';
import {
  describeKeyboardTileId,
  VietnameseKeyboardModal,
} from './VietnameseKeyboardModal';

interface CommunicationBoardProps {
  status: TrackingStatus;
  isDemoMode: boolean;
  settings: AppSettings;
  metrics: SessionMetrics;
  currentMessage: string;
  currentLabel: string;
  selectedTileId: string | null;
  isSpeaking: boolean;
  isSpeechSupported: boolean;
  voicesLoaded: boolean;
  hasVietnameseVoice: boolean;
  activeVoiceName: string;
  vietnameseVoices: SpeechSynthesisVoice[];
  allVoices: SpeechSynthesisVoice[];
  history: HistoryEntry[];
  gazeRef: React.MutableRefObject<GazePoint | null>;
  engineState: CameraEngineState;
  faceDetected: boolean;
  cameraError: CameraErrorInfo | null;
  onEnsureCamera: () => Promise<boolean>;
  onClearCalibrationData: () => void;
  onRecordCalibrationSample: (x: number, y: number) => void;
  onGoHome: () => void;
  onTogglePause: () => void;
  onToggleDemoMode: () => void;
  onEnableDemoMode: () => void;
  onCompleteCalibration: (payload: CalibrationCompletionPayload) => void;
  onUpdateSettings: (next: AppSettings) => void;
  onTriggerPhrase: (
    item: PhraseItem,
    triggerType: 'click' | 'dwell',
    durationMs?: number
  ) => void;
  onRecordGazeKeySelection: (targetLabel: string, durationMs: number) => void;
  onRecordEarlyCancel: (targetLabel: string) => void;
  onResetMetrics: () => void;
  onSpeakKeyboardText: (text: string) => void;
  onReplay: () => void;
  onStopSpeaking: () => void;
  onSelectHistory: (entry: HistoryEntry) => void;
}

function resolveTargetLabel(tileId: string): string {
  if (tileId.startsWith('kb:')) {
    return describeKeyboardTileId(tileId);
  }
  if (tileId === 'board:action:replay') return 'Đọc lại thông điệp';
  if (tileId === 'board:page:0') return '4 ô lớn — Trang 1';
  if (tileId === 'board:page:1') return '4 ô lớn — Trang 2';
  const found = COMMUNICATION_PHRASES.find((p) => p.id === tileId);
  return found ? found.label : tileId;
}

export function CommunicationBoard({
  status,
  isDemoMode,
  settings,
  metrics,
  currentMessage,
  currentLabel,
  selectedTileId,
  isSpeaking,
  isSpeechSupported,
  voicesLoaded,
  hasVietnameseVoice,
  activeVoiceName,
  vietnameseVoices,
  allVoices,
  history,
  gazeRef,
  engineState,
  faceDetected,
  cameraError,
  onEnsureCamera,
  onClearCalibrationData,
  onRecordCalibrationSample,
  onGoHome,
  onTogglePause,
  onToggleDemoMode,
  onEnableDemoMode,
  onCompleteCalibration,
  onUpdateSettings,
  onTriggerPhrase,
  onRecordGazeKeySelection,
  onRecordEarlyCancel,
  onResetMetrics,
  onSpeakKeyboardText,
  onReplay,
  onStopSpeaking,
  onSelectHistory,
}: CommunicationBoardProps) {
  const [isKeyboardOpen, setIsKeyboardOpen] = useState(false);
  const [isCalibrationOpen, setIsCalibrationOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isMetricsOpen, setIsMetricsOpen] = useState(false);
  const [fourTilePage, setFourTilePage] = useState<0 | 1>(0);
  const [lastGazeKeyEvent, setLastGazeKeyEvent] = useState<{
    tileId: string;
    seq: number;
  } | null>(null);

  const keyEventSeqRef = useRef(0);
  const telemetryRef = useRef<LiveGazeTelemetry>({
    fps: 0,
    rawX: null,
    rawY: null,
    filteredX: null,
    filteredY: null,
    source: 'none',
    updatedAt: 0,
  });

  const isPaused = status === 'paused';
  const isFourTileMode = settings.layout === '2x2';

  // Keyboard is gaze-controllable! Only blocking overlays pause Smart Gaze dwell.
  const blockingModalOpen =
    isCalibrationOpen || isSettingsOpen || isMetricsOpen;

  // In 2x2 large mode, page 1 shows 4 urgent needs; page 2 shows remaining tiles + keyboard
  const visiblePhrases: PhraseItem[] = isFourTileMode
    ? fourTilePage === 0
      ? COMMUNICATION_PHRASES.slice(0, 4)
      : [
          COMMUNICATION_PHRASES[4],
          COMMUNICATION_PHRASES[5],
          COMMUNICATION_PHRASES[0],
          COMMUNICATION_PHRASES[2],
        ]
    : COMMUNICATION_PHRASES;

  const handleTileTrigger = useCallback(
    (item: PhraseItem, triggerType: 'click' | 'dwell', durationMs?: number) => {
      if (item.isKeyboard) {
        setIsKeyboardOpen(true);
        if (triggerType === 'dwell' && durationMs !== undefined) {
          onRecordGazeKeySelection(item.label, durationMs);
        }
        return;
      }
      onTriggerPhrase(item, triggerType, durationMs);
    },
    [onTriggerPhrase, onRecordGazeKeySelection]
  );

  const handleGazeTriggerById = useCallback(
    (tileId: string, durationMs: number) => {
      if (tileId === 'board:action:replay') {
        onReplay();
        return;
      }
      if (tileId === 'board:page:0') {
        setFourTilePage(0);
        onRecordGazeKeySelection('4 ô lớn — Trang 1', durationMs);
        return;
      }
      if (tileId === 'board:page:1') {
        setFourTilePage(1);
        onRecordGazeKeySelection('4 ô lớn — Trang 2', durationMs);
        return;
      }
      if (tileId.startsWith('kb:')) {
        keyEventSeqRef.current += 1;
        setLastGazeKeyEvent({ tileId, seq: keyEventSeqRef.current });
        if (tileId !== 'kb:action:speak') {
          onRecordGazeKeySelection(describeKeyboardTileId(tileId), durationMs);
        }
        return;
      }

      const target = COMMUNICATION_PHRASES.find((p) => p.id === tileId);
      if (!target) return;
      handleTileTrigger(target, 'dwell', durationMs);
    },
    [handleTileTrigger, onRecordGazeKeySelection, onReplay]
  );

  const handleGazeEarlyCancel = useCallback(
    (tileId: string) => {
      onRecordEarlyCancel(resolveTargetLabel(tileId));
    },
    [onRecordEarlyCancel]
  );

  // Show the rAF glowing Cyan gaze dot for BOTH Demo Mouse mode and active Webcam mode
  const showGazeDot = isDemoMode
    ? !isPaused && !isCalibrationOpen
    : engineState === 'ready' && !isPaused && !isCalibrationOpen;

  // Run Smart Gaze dwell engine over communication tiles OR Vietnamese keyboard keys
  const enableLiveGazeDwell = isDemoMode
    ? !isPaused && !blockingModalOpen
    : engineState === 'ready' &&
      status === 'calibrated' &&
      !isPaused &&
      !blockingModalOpen;

  const isFaceLost = engineState === 'ready' && !faceDetected;

  const showFaceLostWarning =
    isFaceLost && !isPaused && !isDemoMode && !isCalibrationOpen;

  const handleToggleLayout = useCallback(() => {
    const nextLayout = settings.layout === '2x3' ? '2x2' : '2x3';
    onUpdateSettings({ ...settings, layout: nextLayout });
    setFourTilePage(0);
  }, [settings, onUpdateSettings]);

  return (
    <div className="animate-view-enter flex h-dvh w-screen flex-col overflow-hidden bg-[#F4F8FC]">
      <TopNavBar
        status={status}
        layout={settings.layout}
        isDemoMode={isDemoMode}
        onGoHome={onGoHome}
        onOpenCalibration={() => setIsCalibrationOpen(true)}
        onTogglePause={onTogglePause}
        onToggleLayout={handleToggleLayout}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenMetrics={() => setIsMetricsOpen(true)}
        onToggleDemoMode={onToggleDemoMode}
      />

      {/* Main Content Workspace strictly locked inside flex-1 min-h-0 (ZERO vertical scroll) */}
      <main className="mx-auto flex w-full max-w-[1600px] flex-1 min-h-0 gap-5 overflow-hidden px-4 py-3 sm:px-6 xl:py-4">
        {isKeyboardOpen ? (
          <VietnameseKeyboardModal
            isOpen={isKeyboardOpen}
            isDemoMode={isDemoMode}
            dwellTimeMs={settings.dwellTimeMs}
            lastGazeKeyEvent={lastGazeKeyEvent}
            onClose={() => setIsKeyboardOpen(false)}
            onSpeakText={onSpeakKeyboardText}
          />
        ) : (
          <>
            {/* LEFT COLUMN (68%): Communication Tiles locked to grid-rows-2 h-full */}
            <section
              className="flex h-full min-h-0 w-[68%] flex-col overflow-hidden"
              aria-label="Lưới ô giao tiếp chính"
            >
              {/* Compact Context Info & Pagination Strip */}
              <div className="mb-2.5 flex shrink-0 flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-sm font-extrabold text-[#0B1F3A] xl:text-base">
                    Bảng giao tiếp nhanh
                  </h1>

                  {isDemoMode ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-300 bg-orange-50 px-2.5 py-0.5 text-[11px] font-bold text-orange-800">
                      <MousePointerClick className="h-3.5 w-3.5 text-orange-600" />
                      Smart Gaze Demo: Giữ chuột {(settings.dwellTimeMs / 1000).toFixed(1)}s trên ô
                    </span>
                  ) : engineState === 'idle' ? (
                    <button
                      type="button"
                      onClick={() => void onEnsureCamera()}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#126EBD]/30 bg-white px-2.5 py-0.5 text-[11px] font-bold text-[#126EBD] shadow-2xs transition hover:border-[#126EBD] hover:bg-[#126EBD]/6"
                    >
                      <Camera className="h-3.5 w-3.5" />
                      <span>Cho phép dùng Camera</span>
                    </button>
                  ) : engineState === 'starting' ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#00C2FF]/40 bg-[#00C2FF]/10 px-2.5 py-0.5 text-[11px] font-bold text-[#0B6A8E]">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Đang khởi động Webcam...
                    </span>
                  ) : engineState === 'ready' ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#13A67B]/35 bg-[#13A67B]/12 px-2.5 py-0.5 text-[11px] font-bold text-[#0E7E5D]">
                      <span className="h-2 w-2 rounded-full bg-[#13A67B]" />
                      {status === 'calibrated'
                        ? `Smart Gaze đang bật • Giữ nhìn ${(settings.dwellTimeMs / 1000).toFixed(1)}s`
                        : 'Camera đã bật • Bấm Hiệu chuẩn 9 điểm để bắt đầu'}
                    </span>
                  ) : null}
                </div>

                {/* Quick 2x2 pagination & layout badge */}
                <div className="flex items-center gap-2">
                  {isFourTileMode && (
                    <div className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white p-1 shadow-2xs">
                      <button
                        type="button"
                        data-gaze-tile={fourTilePage === 0 ? undefined : 'board:page:0'}
                        data-gaze-solid={fourTilePage === 0 ? 'true' : undefined}
                        onClick={() => setFourTilePage(0)}
                        className={`relative inline-flex items-center gap-1 overflow-hidden rounded-lg border border-transparent px-3 py-1.5 text-xs font-extrabold transition ${
                          fourTilePage === 0
                            ? 'cursor-default bg-[#126EBD] text-white'
                            : 'cursor-pointer bg-slate-50 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <ChevronLeft className="h-3.5 w-3.5 shrink-0" />
                        <span className="whitespace-nowrap">Trang 1</span>
                        {fourTilePage !== 0 && (
                          <span
                            data-gaze-progress="board:page:0"
                            className="pointer-events-none absolute bottom-0 left-0 h-1 bg-[#00C2FF]"
                            style={{ width: '0%' }}
                          />
                        )}
                      </button>
                      <button
                        type="button"
                        data-gaze-tile={fourTilePage === 1 ? undefined : 'board:page:1'}
                        data-gaze-solid={fourTilePage === 1 ? 'true' : undefined}
                        onClick={() => setFourTilePage(1)}
                        className={`relative inline-flex items-center gap-1 overflow-hidden rounded-lg border border-transparent px-3 py-1.5 text-xs font-extrabold transition ${
                          fourTilePage === 1
                            ? 'cursor-default bg-[#126EBD] text-white'
                            : 'cursor-pointer bg-slate-50 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <span className="whitespace-nowrap">Trang 2 (Bàn phím)</span>
                        <ChevronRight className="h-3.5 w-3.5 shrink-0" />
                        {fourTilePage !== 1 && (
                          <span
                            data-gaze-progress="board:page:1"
                            className="pointer-events-none absolute bottom-0 left-0 h-1 bg-[#00C2FF]"
                            style={{ width: '0%' }}
                          />
                        )}
                      </button>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={handleToggleLayout}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-[#0B1F3A] shadow-2xs transition hover:border-[#126EBD]/40 hover:text-[#126EBD]"
                    title="Đổi nhanh giữa 4 ô lớn (4 góc màn hình) và 6 ô"
                  >
                    {isFourTileMode ? (
                      <>
                        <Grid2X2 className="h-3.5 w-3.5 text-[#13A67B]" />
                        <span>4 ô lớn (Khuyên dùng)</span>
                      </>
                    ) : (
                      <>
                        <LayoutGrid className="h-3.5 w-3.5 text-[#126EBD]" />
                        <span>6 ô (2×3)</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Camera Permission / Device Error Banner */}
              {cameraError && !isDemoMode && (
                <div className="mb-2.5 flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-2xl border border-rose-300 bg-rose-50 px-3.5 py-2 text-rose-900">
                  <div className="flex items-center gap-2">
                    <Camera className="h-4 w-4 shrink-0 text-rose-600" />
                    <p className="text-xs font-bold">{cameraError.message}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void onEnsureCamera()}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-[#126EBD] px-2.5 py-1.5 text-[11px] font-extrabold text-white transition hover:bg-[#0E5DA2]"
                    >
                      <RefreshCw className="h-3 w-3" />
                      Thử lại
                    </button>
                    <button
                      type="button"
                      onClick={onEnableDemoMode}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-[#13A67B] px-2.5 py-1.5 text-[11px] font-extrabold text-white transition hover:bg-[#0E8E68]"
                    >
                      <MousePointerClick className="h-3 w-3" />
                      Demo (Chuột)
                    </button>
                  </div>
                </div>
              )}

              {/* Face Signal Loss Warning Banner */}
              {showFaceLostWarning && (
                <div className="mb-2.5 flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-amber-950">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
                    <p className="text-xs font-bold">
                      Mất tín hiệu khuôn mặt — Ngồi chính diện trước camera và đảm bảo đủ ánh sáng.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onEnableDemoMode}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-amber-400 bg-white px-2.5 py-1 text-[11px] font-extrabold text-amber-900 transition hover:bg-amber-100"
                  >
                    Demo (Chuột)
                  </button>
                </div>
              )}

              {/* Paused Alert Banner */}
              {isPaused && (
                <div className="mb-2.5 flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-2xl border border-rose-300 bg-rose-50 px-3.5 py-2 text-rose-900">
                  <div className="flex items-center gap-2">
                    <PauseCircle className="h-4 w-4 shrink-0 text-rose-600" />
                    <p className="text-xs font-bold">
                      Theo dõi ánh mắt đang tạm dừng. Các ô tạm khóa an toàn.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onTogglePause}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-[#13A67B] px-3 py-1 text-[11px] font-extrabold text-white transition hover:bg-[#0E8E68]"
                  >
                    <PlayCircle className="h-3.5 w-3.5" />
                    Tiếp tục
                  </button>
                </div>
              )}

              {/* Communication Tiles Grid — strictly grid-rows-2 h-full filling 100% remaining height */}
              <div
                className={`grid h-full min-h-0 flex-1 grid-rows-2 gap-5 xl:gap-6 ${
                  isFourTileMode ? 'grid-cols-2' : 'grid-cols-3'
                }`}
              >
                {visiblePhrases.map((item) => (
                  <CommunicationTile
                    key={`${settings.layout}-${fourTilePage}-${item.id}`}
                    item={item}
                    isSelected={selectedTileId === item.id}
                    isSpeakingThis={isSpeaking && selectedTileId === item.id}
                    isPaused={isPaused}
                    isDemoMode={isDemoMode}
                    largeMode={isFourTileMode}
                    onTrigger={handleTileTrigger}
                  />
                ))}
              </div>
            </section>

            {/* RIGHT COLUMN (32%): Message Output & Compact Recent History locked to h-full */}
            <div className="h-full min-h-0 w-[32%] overflow-hidden">
              <MessagePanel
                currentMessage={currentMessage}
                currentLabel={currentLabel}
                isSpeaking={isSpeaking}
                isSpeechSupported={isSpeechSupported}
                voicesLoaded={voicesLoaded}
                hasVietnameseVoice={hasVietnameseVoice}
                activeVoiceName={activeVoiceName}
                history={history}
                onReplay={onReplay}
                onStopSpeaking={onStopSpeaking}
                onSelectHistory={onSelectHistory}
              />
            </div>
          </>
        )}
      </main>

      {/* Unified Smart Gaze rAF Overlay (Webcam OR Demo Mouse -> Median 5 -> One Euro -> Dwell) */}
      <GazeOverlay
        gazeRef={gazeRef}
        telemetryRef={telemetryRef}
        inputMode={isDemoMode ? 'mouse' : 'webcam'}
        visible={showGazeDot}
        enableTileDwell={enableLiveGazeDwell}
        isPaused={isPaused}
        faceLost={isFaceLost}
        dwellTimeMs={settings.dwellTimeMs}
        onGazeTriggerTile={handleGazeTriggerById}
        onGazeEarlyCancel={handleGazeEarlyCancel}
      />

      {/* Modals & Drawers */}
      <CalibrationModal
        isOpen={isCalibrationOpen}
        gazeRef={gazeRef}
        engineState={engineState}
        faceDetected={faceDetected}
        cameraError={cameraError}
        onEnsureCamera={onEnsureCamera}
        onClearCalibrationData={onClearCalibrationData}
        onRecordSample={onRecordCalibrationSample}
        onClose={() => setIsCalibrationOpen(false)}
        onFinish={(payload) => {
          onCompleteCalibration(payload);
          setIsCalibrationOpen(false);
        }}
        onFallbackToDemo={onEnableDemoMode}
      />

      <SettingsModal
        isOpen={isSettingsOpen}
        settings={settings}
        vietnameseVoices={vietnameseVoices}
        allVoices={allVoices}
        onClose={() => setIsSettingsOpen(false)}
        onChange={(next) => {
          onUpdateSettings(next);
          if (next.layout !== settings.layout) {
            setFourTilePage(0);
          }
        }}
      />

      <MetricsModal
        isOpen={isMetricsOpen}
        metrics={metrics}
        telemetryRef={telemetryRef}
        engineState={engineState}
        faceDetected={faceDetected}
        status={status}
        isDemoMode={isDemoMode}
        settings={settings}
        activeVoiceName={activeVoiceName}
        onClose={() => setIsMetricsOpen(false)}
        onResetMetrics={onResetMetrics}
      />
    </div>
  );
}
