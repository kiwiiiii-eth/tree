import { useEffect, useRef } from 'react';
import { Camera, CameraOff, Hand, HelpCircle, Loader2 } from 'lucide-react';
import type { HandTrackerController, HandTrackerSnapshot } from '../hand/handTracker';
import { ROTATION_MODE_LIST, type RotationModeId } from '../hand/indexKnobController';

interface HandPreviewPanelProps {
  tracker: HandTrackerController;
  snapshot: HandTrackerSnapshot;
  isAurora: boolean;
  angryMode?: boolean;
  autoColorCycle?: boolean;
  onChangeMode: (mode: RotationModeId) => void;
  onTestMiddleFinger?: () => void;
  onTestThree?: () => void;
  onTestXFlash?: () => void;
  onToggleAutoColor?: () => void;
  onOpenHowTo?: () => void;
}

export function HandPreviewPanel({
  tracker,
  snapshot,
  isAurora,
  angryMode = false,
  autoColorCycle = false,
  onChangeMode,
  onTestMiddleFinger,
  onTestThree,
  onTestXFlash,
  onToggleAutoColor,
  onOpenHowTo,
}: HandPreviewPanelProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    tracker.attachElements(videoRef.current, canvasRef.current);
    return () => {
      tracker.attachElements(null, null);
    };
  }, [tracker]);

  const isLoading = snapshot.status === 'loading_camera' || snapshot.status === 'loading_model';
  const isError = snapshot.status === 'error';
  const isRotating = snapshot.status === 'rotating';
  const isDetected = snapshot.status === 'hand_detected' || isRotating;

  const gesture = snapshot.activeGesture;
  const isAngry = gesture === 'middle_finger' || snapshot.funGesture === 'middle_finger' || angryMode;
  const isThree = gesture === 'three' || snapshot.funGesture === 'three';
  const isPinch = gesture === 'pinch_drag';
  const isPalm = gesture === 'open_palm';
  const isFist = gesture === 'fist';
  const isMiddlePinch = gesture === 'middle_pinch';
  const isRingPinch = gesture === 'ring_pinch' || autoColorCycle;

  const statusColor = isAngry || isMiddlePinch
    ? '#ff3b30'
    : isPinch || isFist
      ? '#FBBC04'
      : isPalm || isRingPinch
        ? '#4285F4'
        : isThree || isRotating
          ? '#34A853'
          : isDetected
            ? '#4285F4'
            : isError
              ? '#EA4335'
              : isLoading
                ? '#FBBC04'
                : isAurora
                  ? '#8eb0d6'
                  : '#5a7496';

  const tipBg = isAngry || isMiddlePinch
    ? 'rgba(255, 59, 48, 0.22)'
    : isPinch || isFist
      ? 'rgba(251, 188, 4, 0.2)'
      : isPalm || isRingPinch
        ? 'rgba(66, 133, 244, 0.18)'
        : isRotating || isThree
          ? 'rgba(52, 168, 83, 0.16)'
          : 'var(--accent-bg)';

  const tipFg = isAngry || isMiddlePinch
    ? isAurora ? '#fecaca' : '#b91c1c'
    : isPinch || isFist
      ? isAurora ? '#fef08a' : '#854d0e'
      : isPalm || isRingPinch
        ? isAurora ? '#bfdbfe' : '#1d4ed8'
        : isRotating || isThree
          ? isAurora ? '#86efac' : '#16793b'
          : 'var(--accent-fg)';

  const tipText = isAngry
    ? '超生氣！切換紅色銀河模式'
    : isMiddlePinch
      ? '中指捏合！顯示 X 動畫'
      : isPinch
        ? '捏合掛飾中 · 放開自動吸附'
        : isFist
          ? '握拳切燈！再張手可再切'
          : isPalm
            ? '張掌風雪 · 越高越大 / 揮動吹風'
            : isThree
              ? '數羊中！一隻、兩隻、三隻羊'
              : autoColorCycle
                ? '自動換色中 · 無名指再捏可停'
                : '捏合掛飾 · 張掌風雪 · 握拳切燈';

  const borderColor = isAngry || isMiddlePinch
    ? 'rgba(255, 59, 48, 0.9)'
    : isPinch || isFist
      ? 'rgba(251, 188, 4, 0.88)'
      : isPalm || isRingPinch
        ? 'rgba(66, 133, 244, 0.82)'
        : isRotating || isThree
          ? 'rgba(52, 168, 83, 0.8)'
          : isDetected
            ? 'rgba(66, 133, 244, 0.45)'
            : isAurora
              ? 'rgba(56, 189, 248, 0.3)'
              : 'rgba(16, 35, 61, 0.14)';

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-xs font-bold" style={{ color: 'var(--ink-primary)' }}>
          <Hand className={`h-3.5 w-3.5 ${isAngry ? 'text-[#ff3b30]' : 'text-[#34A853]'}`} />
          手勢魔法
        </span>
        <div className="flex items-center gap-1.5">
          {snapshot.delegate && (
            <span
              className="font-code rounded px-1.5 py-0.5 text-[10px] font-semibold"
              style={{ background: 'var(--surface-subtle)', color: 'var(--ink-muted)' }}
            >
              {snapshot.delegate === 'CPU' ? 'CPU 備援' : 'GPU'}
            </span>
          )}
          {onOpenHowTo && (
            <button
              type="button"
              onClick={onOpenHowTo}
              className="flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
              style={{ background: 'var(--accent-bg)', color: 'var(--accent-fg)' }}
            >
              <HelpCircle className="h-3 w-3" />
              怎麼玩
            </button>
          )}
        </div>
      </div>

      {/* Stable gesture prompt banner (anti-flicker) */}
      <div
        className="rounded-lg px-2 py-1 text-center text-[10.5px] font-semibold leading-snug transition-colors"
        style={{ background: tipBg, color: tipFg }}
      >
        {tipText}
      </div>

      {/* Mirrored 4:3 Camera Preview + Skeleton & Knob Canvas Overlay */}
      <div
        className="relative aspect-[4/3] w-full overflow-hidden rounded-xl border transition-colors"
        style={{
          borderColor,
          background: isAurora ? '#081427' : '#e8f1fa',
        }}
      >
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className={`h-full w-full object-cover -scale-x-100 transition-opacity duration-200 ${
            snapshot.active ? 'opacity-100' : 'opacity-0'
          }`}
        />
        <canvas
          ref={canvasRef}
          className="pointer-events-none absolute inset-0 h-full w-full"
        />

        {!snapshot.active && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 px-3 text-center">
            <Camera className="h-5 w-5 opacity-45" style={{ color: 'var(--ink-secondary)' }} />
            <span className="text-[11px] leading-snug" style={{ color: 'var(--ink-muted)' }}>
              按下下方按鈕後才會要求攝影機權限
            </span>
          </div>
        )}

        {isLoading && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-black/35 px-3 text-center text-white">
            <Loader2 className="h-5 w-5 animate-spin" />
            <span className="text-[11px] font-medium">{snapshot.message}</span>
          </div>
        )}
      </div>

      {/* Authentic live status line */}
      <div
        role="status"
        aria-live="polite"
        className="flex items-start gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] leading-snug"
        style={{ background: 'var(--surface-subtle)', color: isError ? '#dc2626' : 'var(--ink-secondary)' }}
      >
        <span
          className="mt-1 h-2 w-2 shrink-0 rounded-full"
          style={{ background: statusColor }}
          aria-hidden="true"
        />
        <span>{snapshot.message}</span>
      </div>

      {/* Three sensitivity modes: 輕鬆 (default) / 標準 / 精準 */}
      <div className="grid grid-cols-3 gap-1" role="group" aria-label="旋轉靈敏度模式">
        {ROTATION_MODE_LIST.map((mode) => {
          const active = snapshot.rotationMode === mode.id;
          return (
            <button
              key={mode.id}
              type="button"
              aria-pressed={active}
              onClick={() => onChangeMode(mode.id)}
              className="h-7 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
              style={{
                background: active ? 'var(--btn-active-bg)' : 'var(--surface-subtle)',
                color: active ? 'var(--btn-active-fg)' : 'var(--ink-secondary)',
              }}
            >
              {mode.label}
            </button>
          );
        })}
      </div>

      <button
        type="button"
        onClick={() => {
          if (snapshot.active || isLoading) tracker.stop();
          else void tracker.start();
        }}
        className="flex h-9 w-full items-center justify-center gap-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
        style={{
          background: snapshot.active ? 'var(--surface-subtle)' : '#4285F4',
          color: snapshot.active ? 'var(--ink-primary)' : '#ffffff',
        }}
      >
        {snapshot.active ? (
          <>
            <CameraOff className="h-3.5 w-3.5" />
            關閉攝影機
          </>
        ) : (
          <>
            <Camera className="h-3.5 w-3.5" />
            開啟手勢魔法
          </>
        )}
      </button>

      {/* Neat 2x2 quick-test buttons */}
      <div className="grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={onTestMiddleFinger}
          className="h-7 rounded-lg text-[10.5px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
          style={{
            background: angryMode ? '#ff3b30' : 'var(--surface-subtle)',
            color: angryMode ? '#fff5f5' : 'var(--ink-secondary)',
          }}
        >
          {angryMode ? '消消氣' : '試玩：比中指'}
        </button>
        <button
          type="button"
          onClick={onTestThree}
          className="h-7 rounded-lg text-[10.5px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
          style={{
            background: 'var(--accent-bg)',
            color: 'var(--accent-fg)',
          }}
        >
          試玩：比三數羊
        </button>
        <button
          type="button"
          onClick={onTestXFlash}
          className="h-7 rounded-lg text-[10.5px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
          style={{
            background: 'rgba(234, 67, 53, 0.14)',
            color: isAurora ? '#fca5a5' : '#c5221f',
          }}
        >
          試玩：中指捏 X
        </button>
        <button
          type="button"
          onClick={onToggleAutoColor}
          aria-pressed={autoColorCycle}
          className="h-7 rounded-lg text-[10.5px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
          style={{
            background: autoColorCycle ? '#4285F4' : 'var(--surface-subtle)',
            color: autoColorCycle ? '#ffffff' : 'var(--ink-secondary)',
          }}
        >
          {autoColorCycle ? '停止換色' : '試玩：自動換色'}
        </button>
      </div>

      <p className="text-[10px] leading-relaxed" style={{ color: 'var(--ink-muted)' }}>
        影像僅於本機瀏覽器辨識，不會上傳。需於 HTTPS 或 localhost 開啟。
      </p>
    </div>
  );
}
