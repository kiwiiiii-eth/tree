import {
  FilesetResolver,
  HandLandmarker,
  type NormalizedLandmark,
} from '@mediapipe/tasks-vision';
import {
  DEFAULT_ROTATION_MODE,
  type Point2D,
  type RotationModeId,
} from './indexKnobController';
import {
  GestureArbiter,
  type ActiveGestureId,
  type GestureEventFlags,
  type SnowWindState,
} from './gestureArbiter';
import type { FunGestureKind } from './funGestures';

export const MEDIAPIPE_VERSION = '0.10.18';
export const HAND_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';

// Local WASM assets copied from @mediapipe/tasks-vision@0.10.18 into public/mediapipe/wasm
const WASM_BASE_PATH = './mediapipe/wasm';

// Detect at ~22 FPS so the 3D particle Christmas tree stays smooth on laptops and phones
const DETECT_INTERVAL_MS = 45;
const MAX_HANDS = 2;

export type HandStatusKind =
  | 'idle'
  | 'loading_camera'
  | 'loading_model'
  | 'no_hand'
  | 'hand_detected'
  | 'rotating'
  | 'error';

export type DelegateMode = 'GPU' | 'CPU' | null;

export interface GestureRotationEvent {
  active: boolean;
  deltaRotation: number;
  velocity: number;
  coastDamping: number;
}

export interface HandTrackerSnapshot {
  status: HandStatusKind;
  message: string;
  handCount: number;
  delegate: DelegateMode;
  active: boolean;
  knobActive: boolean;
  rotationMode: RotationModeId;
  funGesture: FunGestureKind;
  activeGesture: ActiveGestureId;
}

export interface FunGestureEvent {
  active: FunGestureKind;
  justTriggered: FunGestureKind;
}

export interface HandGestureActionEvent {
  activeGesture: ActiveGestureId;
  events: GestureEventFlags;
  pinchPoint: Point2D | null;
  snowWind: SnowWindState;
}

const JOINT_COLORS = {
  wrist: '#10233d',
  thumb: '#EA4335', // Red
  index: '#4285F4', // Blue
  middle: '#FBBC04', // Yellow
  ring: '#34A853', // Green
  pinky: '#4285F4', // Blue
} as const;

const FINGERTIP_INDICES = new Set([4, 8, 12, 16, 20]);

function getJointColor(index: number): string {
  if (index === 0) return JOINT_COLORS.wrist;
  if (index >= 1 && index <= 4) return JOINT_COLORS.thumb;
  if (index >= 5 && index <= 8) return JOINT_COLORS.index;
  if (index >= 9 && index <= 12) return JOINT_COLORS.middle;
  if (index >= 13 && index <= 16) return JOINT_COLORS.ring;
  return JOINT_COLORS.pinky;
}

/**
 * Projects a MediaPipe normalized landmark (0..1 on the raw unmirrored video frame)
 * onto the displayed canvas CSS pixels, matching CSS `object-fit: cover` and `scaleX(-1)`.
 */
export function projectMirroredLandmark(
  lm: NormalizedLandmark,
  videoWidth: number,
  videoHeight: number,
  canvasWidth: number,
  canvasHeight: number,
): { x: number; y: number } {
  const scale = Math.max(canvasWidth / videoWidth, canvasHeight / videoHeight);
  const renderedW = videoWidth * scale;
  const renderedH = videoHeight * scale;
  const offsetX = (canvasWidth - renderedW) / 2;
  const offsetY = (canvasHeight - renderedH) / 2;

  return {
    x: offsetX + (1 - lm.x) * renderedW,
    y: offsetY + lm.y * renderedH,
  };
}

function formatCameraError(err: unknown): string {
  if (err && typeof err === 'object' && 'name' in err) {
    const name = String((err as { name?: unknown }).name);
    const msg = 'message' in err ? String((err as { message?: unknown }).message ?? '') : '';
    if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
      if (/policy|delegation|disallowed/i.test(msg)) {
        return '目前內嵌預覽框架尚未允許攝影機權限，請重新整理頁面或在獨立分頁開啟網站。';
      }
      return '攝影機權限被瀏覽器或預覽視窗阻擋。請確認網址列已允許相機，並重新整理頁面後再試一次。';
    }
    if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
      return '找不到可用的攝影機裝置，請確認已連接鏡頭。';
    }
    if (name === 'NotReadableError' || name === 'TrackStartError') {
      return '攝影機目前被其他程式佔用，請關閉其他視訊軟體後再試。';
    }
    if (name === 'OverconstrainedError') {
      return '目前的攝影機不支援請求的解析度設定。';
    }
  }
  return '無法開啟攝影機，請確認網站位於 HTTPS 或 localhost 環境並重新嘗試。';
}

function drawHandsOverlay(
  ctx: CanvasRenderingContext2D,
  hands: NormalizedLandmark[][],
  activeKnobHandIndex: number,
  knobAngleRad: number | null,
  activeGesture: ActiveGestureId,
  activeHandIndex: number,
  videoWidth: number,
  videoHeight: number,
  cssWidth: number,
  cssHeight: number,
) {
  ctx.clearRect(0, 0, cssWidth, cssHeight);
  if (hands.length === 0 || videoWidth <= 0 || videoHeight <= 0) return;

  const connections = HandLandmarker.HAND_CONNECTIONS;

  for (let hIdx = 0; hIdx < hands.length; hIdx++) {
    const landmarks = hands[hIdx];
    const isKnobHand = hIdx === activeKnobHandIndex;
    const isTargetHand = hIdx === activeHandIndex;
    const isAngryHand = activeGesture === 'middle_finger' && isTargetHand;
    const isPinchHand = activeGesture === 'pinch_drag' && isTargetHand;
    const isPalmHand = activeGesture === 'open_palm' && isTargetHand;
    const isFistHand = activeGesture === 'fist' && isTargetHand;
    const isXHand = activeGesture === 'middle_pinch' && isTargetHand;
    const isColorHand = activeGesture === 'ring_pinch' && isTargetHand;
    const isThreeHand = activeGesture === 'three' && isTargetHand;
    const pts = landmarks.map((lm) =>
      projectMirroredLandmark(lm, videoWidth, videoHeight, cssWidth, cssHeight),
    );

    // Subtle rotary knob ring around the locked wrist when rotating
    if (isKnobHand && knobAngleRad !== null && pts[0]) {
      const w = pts[0];
      const radius = 20;
      ctx.save();
      ctx.strokeStyle = 'rgba(52, 168, 83, 0.85)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(w.x, w.y, radius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#FBBC04';
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(w.x, w.y);
      ctx.lineTo(w.x + Math.cos(knobAngleRad) * (radius + 6), w.y + Math.sin(knobAngleRad) * (radius + 6));
      ctx.stroke();
      ctx.restore();
    }

    // Pinch glow ring between thumb & index fingertips while hanging an ornament
    if (isPinchHand && pts[4] && pts[8]) {
      const mx = (pts[4].x + pts[8].x) * 0.5;
      const my = (pts[4].y + pts[8].y) * 0.5;
      ctx.save();
      ctx.strokeStyle = '#FBBC04';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(mx, my, 12, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    const hasHighlight =
      isKnobHand || isAngryHand || isPinchHand || isPalmHand || isFistHand || isXHand || isColorHand || isThreeHand;

    // Skeleton lines
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = hasHighlight ? 3.0 : 2.4;
    ctx.strokeStyle = isAngryHand || isXHand
      ? 'rgba(255, 59, 48, 0.92)'
      : isPinchHand || isFistHand
        ? 'rgba(251, 188, 4, 0.92)'
        : isPalmHand || isColorHand
          ? 'rgba(66, 133, 244, 0.92)'
          : isThreeHand
            ? 'rgba(52, 168, 83, 0.92)'
            : isKnobHand
              ? 'rgba(255, 255, 255, 0.95)'
              : 'rgba(255, 255, 255, 0.72)';
    for (const conn of connections) {
      const a = pts[conn.start];
      const b = pts[conn.end];
      if (!a || !b) continue;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }

    ctx.lineWidth = isKnobHand ? 1.5 : 1.1;
    ctx.strokeStyle = isAngryHand || isXHand
      ? 'rgba(255, 220, 220, 0.8)'
      : isKnobHand || isThreeHand
        ? 'rgba(52, 168, 83, 0.75)'
        : 'rgba(16, 35, 61, 0.42)';
    for (const conn of connections) {
      const a = pts[conn.start];
      const b = pts[conn.end];
      if (!a || !b) continue;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    ctx.restore();

    // 4-color joints & glowing fingertips
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      const color = getJointColor(i);
      const isTip = FINGERTIP_INDICES.has(i);
      const isIndexTip = isKnobHand && i === 8;

      if (isTip) {
        const haloR = isIndexTip ? 18 : 13;
        const glow = ctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, haloR);
        glow.addColorStop(0, color);
        glow.addColorStop(0.5, `${color}77`);
        glow.addColorStop(1, `${color}00`);
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(p.x, p.y, haloR, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(p.x, p.y, isIndexTip ? 6.2 : 5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, isIndexTip ? 4.4 : 3.4, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(p.x, p.y, 3.4, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

export class HandTrackerController {
  private landmarker: HandLandmarker | null = null;
  private delegate: DelegateMode = null;
  private stream: MediaStream | null = null;
  private videoEl: HTMLVideoElement | null = null;
  private canvasEl: HTMLCanvasElement | null = null;
  private rafId = 0;
  private sessionId = 0;
  private running = false;
  private lastDetectMs = 0;
  private lastVideoTime = -1;
  private lastStatusKey = '';
  private lastKnobVelocity = 0;
  private wasKnobActive = false;
  private arbiter = new GestureArbiter(DEFAULT_ROTATION_MODE);
  private lastFunGesture: FunGestureKind = 'none';
  private onSnapshot: (snap: HandTrackerSnapshot) => void;
  private onRotate?: (evt: GestureRotationEvent) => void;
  private onFunGesture?: (evt: FunGestureEvent) => void;
  private onGestureAction?: (evt: HandGestureActionEvent) => void;

  private snapshot: HandTrackerSnapshot = {
    status: 'idle',
    message: '尚未開啟攝影機',
    handCount: 0,
    delegate: null,
    active: false,
    knobActive: false,
    rotationMode: DEFAULT_ROTATION_MODE,
    funGesture: 'none',
    activeGesture: 'none',
  };

  constructor(
    onSnapshot: (snap: HandTrackerSnapshot) => void,
    onRotate?: (evt: GestureRotationEvent) => void,
    onFunGesture?: (evt: FunGestureEvent) => void,
    onGestureAction?: (evt: HandGestureActionEvent) => void,
  ) {
    this.onSnapshot = onSnapshot;
    this.onRotate = onRotate;
    this.onFunGesture = onFunGesture;
    this.onGestureAction = onGestureAction;
  }

  public getSnapshot(): HandTrackerSnapshot {
    return this.snapshot;
  }

  public setRotationMode(modeId: RotationModeId) {
    this.arbiter.setRotationMode(modeId);
    this.emit({ rotationMode: this.arbiter.getRotationMode().id });
  }

  public attachElements(video: HTMLVideoElement | null, canvas: HTMLCanvasElement | null) {
    this.videoEl = video;
    this.canvasEl = canvas;

    if (this.videoEl && this.stream && this.videoEl.srcObject !== this.stream) {
      this.videoEl.srcObject = this.stream;
      void this.videoEl.play().catch(() => {});
    }
  }

  private emit(next: Partial<HandTrackerSnapshot>) {
    this.snapshot = { ...this.snapshot, ...next };
    this.onSnapshot(this.snapshot);
  }

  private stopStreamTracks(targetStream: MediaStream | null) {
    if (!targetStream) return;
    for (const track of targetStream.getTracks()) {
      try {
        track.stop();
      } catch {
        // Ignore already-stopped track errors
      }
    }
  }

  private clearCanvas() {
    if (!this.canvasEl) return;
    const ctx = this.canvasEl.getContext('2d');
    if (ctx) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, this.canvasEl.width, this.canvasEl.height);
    }
  }

  private syncCanvasSize(): { width: number; height: number } | null {
    if (!this.canvasEl) return null;
    const cssWidth = Math.max(this.canvasEl.clientWidth, 1);
    const cssHeight = Math.max(this.canvasEl.clientHeight, 1);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.round(cssWidth * dpr);
    const targetH = Math.round(cssHeight * dpr);

    if (this.canvasEl.width !== targetW || this.canvasEl.height !== targetH) {
      this.canvasEl.width = targetW;
      this.canvasEl.height = targetH;
    }
    const ctx = this.canvasEl.getContext('2d');
    if (!ctx) return null;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { width: cssWidth, height: cssHeight };
  }

  private async ensureLandmarker(): Promise<{ landmarker: HandLandmarker; delegate: 'GPU' | 'CPU' }> {
    if (this.landmarker && this.delegate) {
      return { landmarker: this.landmarker, delegate: this.delegate };
    }

    const vision = await FilesetResolver.forVisionTasks(WASM_BASE_PATH);

    try {
      const gpuLandmarker = await HandLandmarker.createFromOptions(vision, {
        baseOptions: { modelAssetPath: HAND_MODEL_URL, delegate: 'GPU' },
        runningMode: 'VIDEO',
        numHands: MAX_HANDS,
        minHandDetectionConfidence: 0.55,
        minHandPresenceConfidence: 0.55,
        minTrackingConfidence: 0.5,
      });
      this.landmarker = gpuLandmarker;
      this.delegate = 'GPU';
      return { landmarker: gpuLandmarker, delegate: 'GPU' };
    } catch {
      const cpuLandmarker = await HandLandmarker.createFromOptions(vision, {
        baseOptions: { modelAssetPath: HAND_MODEL_URL, delegate: 'CPU' },
        runningMode: 'VIDEO',
        numHands: MAX_HANDS,
        minHandDetectionConfidence: 0.55,
        minHandPresenceConfidence: 0.55,
        minTrackingConfidence: 0.5,
      });
      this.landmarker = cpuLandmarker;
      this.delegate = 'CPU';
      return { landmarker: cpuLandmarker, delegate: 'CPU' };
    }
  }

  public async start() {
    const mySession = ++this.sessionId;
    this.cancelLoop();
    this.stopStreamTracks(this.stream);
    this.stream = null;
    this.running = false;
    this.lastVideoTime = -1;
    this.lastStatusKey = '';
    this.lastKnobVelocity = 0;
    this.wasKnobActive = false;
    this.arbiter.reset();
    this.lastFunGesture = 'none';

    if (window.location.protocol === 'file:') {
      this.emit({
        status: 'error',
        message: '無法從 file:// 開啟攝影機，請使用 HTTPS 或 localhost 啟動網站。',
        handCount: 0,
        active: false,
        knobActive: false,
      });
      return;
    }

    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      this.emit({
        status: 'error',
        message: '瀏覽器目前不支援攝影機存取，請確認使用 HTTPS 或 localhost。',
        handCount: 0,
        active: false,
        knobActive: false,
      });
      return;
    }

    this.emit({
      status: 'loading_camera',
      message: '載入中（正在開啟攝影機…）',
      handCount: 0,
      active: true,
      knobActive: false,
    });

    let acquiredStream: MediaStream | null = null;
    try {
      acquiredStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
    } catch (err) {
      if (mySession !== this.sessionId) return;
      this.emit({
        status: 'error',
        message: formatCameraError(err),
        handCount: 0,
        active: false,
        knobActive: false,
      });
      return;
    }

    if (mySession !== this.sessionId) {
      this.stopStreamTracks(acquiredStream);
      return;
    }

    this.stream = acquiredStream;
    if (this.videoEl) {
      this.videoEl.srcObject = acquiredStream;
      try {
        await this.videoEl.play();
      } catch {
        // Ignore autoplay interruption
      }
    }

    if (mySession !== this.sessionId) {
      this.stopStreamTracks(acquiredStream);
      this.stream = null;
      return;
    }

    this.emit({
      status: 'loading_model',
      message: '載入中（正在下載手部辨識模型…）',
      handCount: 0,
      active: true,
      knobActive: false,
    });

    try {
      const { delegate } = await this.ensureLandmarker();
      if (mySession !== this.sessionId) return;
      this.emit({
        status: 'no_hand',
        message: '尚未看到手',
        handCount: 0,
        delegate,
        active: true,
        knobActive: false,
      });
    } catch {
      if (mySession !== this.sessionId) return;
      this.stopStreamTracks(this.stream);
      this.stream = null;
      if (this.videoEl) this.videoEl.srcObject = null;
      this.clearCanvas();
      this.emit({
        status: 'error',
        message: '手部辨識模型下載或初始化失敗，請檢查網路連線後再試一次。',
        handCount: 0,
        delegate: null,
        active: false,
        knobActive: false,
      });
      return;
    }

    if (mySession !== this.sessionId) return;
    this.running = true;
    this.lastDetectMs = 0;
    this.scheduleLoop(mySession);
  }

  private cancelLoop() {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
  }

  private scheduleLoop(loopSession: number) {
    this.cancelLoop();
    const step = (now: number) => {
      if (!this.running || loopSession !== this.sessionId) return;

      const video = this.videoEl;
      const canvas = this.canvasEl;
      const landmarker = this.landmarker;

      if (
        video &&
        canvas &&
        landmarker &&
        video.readyState >= 2 &&
        video.videoWidth > 0 &&
        video.videoHeight > 0 &&
        now - this.lastDetectMs >= DETECT_INTERVAL_MS &&
        video.currentTime !== this.lastVideoTime
      ) {
        this.lastDetectMs = now;
        this.lastVideoTime = video.currentTime;

        const size = this.syncCanvasSize();
        const ctx = canvas.getContext('2d');
        if (size && ctx) {
          try {
            const result = landmarker.detectForVideo(video, now);
            const hands = result.landmarks ?? [];
            const labels = (result.handednesses ?? []).map((h) => h?.[0]?.categoryName ?? null);

            const arbOut = this.arbiter.update(hands, labels, now);

            if (arbOut.knob.active) {
              this.wasKnobActive = true;
              this.lastKnobVelocity = arbOut.knob.velocity;
              this.onRotate?.({
                active: true,
                deltaRotation: arbOut.knob.deltaRotation,
                velocity: arbOut.knob.velocity,
                coastDamping: arbOut.knob.coastDamping,
              });
            } else if (this.wasKnobActive) {
              this.wasKnobActive = false;
              this.onRotate?.({
                active: false,
                deltaRotation: 0,
                velocity: this.lastKnobVelocity,
                coastDamping: arbOut.knob.coastDamping,
              });
              this.lastKnobVelocity = 0;
            }

            const mappedFun: FunGestureKind =
              arbOut.activeGesture === 'middle_finger'
                ? 'middle_finger'
                : arbOut.activeGesture === 'three'
                  ? 'three'
                  : 'none';
            if (mappedFun !== this.lastFunGesture || arbOut.events.threeTriggered) {
              this.lastFunGesture = mappedFun;
              this.onFunGesture?.({
                active: mappedFun,
                justTriggered: arbOut.events.threeTriggered ? 'three' : mappedFun,
              });
            }

            this.onGestureAction?.({
              activeGesture: arbOut.activeGesture,
              events: arbOut.events,
              pinchPoint: arbOut.pinchPoint,
              snowWind: arbOut.snowWind,
            });

            drawHandsOverlay(
              ctx,
              hands,
              arbOut.knob.activeHandIndex,
              arbOut.knob.angleRad,
              arbOut.activeGesture,
              arbOut.activeHandIndex,
              video.videoWidth,
              video.videoHeight,
              size.width,
              size.height,
            );

            const statusKey = `${arbOut.activeGesture}:${hands.length > 0 ? 1 : 0}`;
            if (statusKey !== this.lastStatusKey) {
              this.lastStatusKey = statusKey;
              this.emit({
                status: arbOut.knob.active
                  ? 'rotating'
                  : hands.length > 0
                    ? 'hand_detected'
                    : 'no_hand',
                message: hands.length > 0 ? arbOut.statusLabel : '尚未看到手',
                handCount: hands.length,
                knobActive: arbOut.knob.active,
                funGesture: mappedFun,
                activeGesture: arbOut.activeGesture,
              });
            }
          } catch {
            // Skip occasional transient frame errors without breaking the loop
          }
        }
      }

      this.rafId = requestAnimationFrame(step);
    };
    this.rafId = requestAnimationFrame(step);
  }

  public stop() {
    this.sessionId++;
    this.running = false;
    this.cancelLoop();
    this.stopStreamTracks(this.stream);
    this.stream = null;
    this.lastVideoTime = -1;
    this.lastStatusKey = '';
    this.arbiter.reset();
    if (this.lastFunGesture !== 'none') {
      this.lastFunGesture = 'none';
      this.onFunGesture?.({ active: 'none', justTriggered: 'none' });
    }
    this.onGestureAction?.({
      activeGesture: 'none',
      events: {
        pinchStarted: false,
        pinchReleased: false,
        fistTriggered: false,
        threeTriggered: false,
        middlePinchTriggered: false,
        ringPinchTriggered: false,
      },
      pinchPoint: null,
      snowWind: { active: false, density: 1.0, windX: 0 },
    });
    if (this.wasKnobActive) {
      this.wasKnobActive = false;
      this.lastKnobVelocity = 0;
      this.onRotate?.({
        active: false,
        deltaRotation: 0,
        velocity: 0,
        coastDamping: this.arbiter.getRotationMode().coastDamping,
      });
    }
    if (this.videoEl) {
      this.videoEl.srcObject = null;
    }
    this.clearCanvas();
    this.emit({
      status: 'idle',
      message: '尚未開啟攝影機',
      handCount: 0,
      active: false,
      knobActive: false,
      funGesture: 'none',
      activeGesture: 'none',
    });
  }

  public dispose() {
    this.stop();
    if (this.landmarker) {
      try {
        this.landmarker.close();
      } catch {
        // Ignore close errors
      }
      this.landmarker = null;
      this.delegate = null;
    }
  }
}
