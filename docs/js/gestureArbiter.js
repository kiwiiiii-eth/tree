import {
  IndexKnobController,
  DEFAULT_ROTATION_MODE,
  isIndexKnobPose,
} from './indexKnobController.js';
import { isMiddleFingerPose, isThreePose } from './funGestures.js';

const GESTURE_LABELS = {
  none: '等待手勢',
  pinch_drag: '捏合掛飾中 · 放開自動吸附',
  index_knob: '食指旋鈕旋轉中',
  open_palm: '張掌控制風雪',
  fist: '握拳切換燈光',
  middle_finger: '偵測到中指！超生氣紅銀河',
  three: '偵測到比三！一隻羊、兩隻羊、三隻羊',
  middle_pinch: '中指捏合！顯示 X 動畫',
  ring_pinch: '無名指捏合！自動換色模式',
};

function dist2D(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function getPalmScale(hand) {
  return Math.max(dist2D(hand[0], hand[9]), 0.005);
}

function isFingerExtended(hand, mcpIdx, pipIdx, tipIdx, palmScale, strict = true) {
  const wrist = hand[0];
  const tipDist = dist2D(wrist, hand[tipIdx]);
  const pipDist = dist2D(wrist, hand[pipIdx]);
  const mcpToTip = dist2D(hand[mcpIdx], hand[tipIdx]);
  const mcpToPip = Math.max(dist2D(hand[mcpIdx], hand[pipIdx]), 0.005);

  const ratio = strict ? 1.15 : 1.07;
  const palmRatio = strict ? 1.32 : 1.18;
  const segRatio = strict ? 1.18 : 1.08;

  return (
    tipDist > pipDist * ratio &&
    tipDist / palmScale > palmRatio &&
    mcpToTip > mcpToPip * segRatio
  );
}

function isFingerCurled(hand, mcpIdx, pipIdx, tipIdx, palmScale, loose = false) {
  const wrist = hand[0];
  const tipDist = dist2D(wrist, hand[tipIdx]);
  const pipDist = dist2D(wrist, hand[pipIdx]);
  const mcpDist = dist2D(wrist, hand[mcpIdx]);

  const pipRatio = loose ? 1.18 : 1.12;
  const mcpRatio = loose ? 1.32 : 1.24;
  return (
    (tipDist < pipDist * pipRatio || tipDist < mcpDist * mcpRatio) &&
    tipDist / palmScale < (loose ? 1.38 : 1.28)
  );
}

function isFingerRelaxedOrExtended(hand, pipIdx, tipIdx, palmScale) {
  const wrist = hand[0];
  const tipDist = dist2D(wrist, hand[tipIdx]);
  const pipDist = dist2D(wrist, hand[pipIdx]);
  return tipDist / palmScale > 1.22 && tipDist > pipDist * 1.03;
}

export function isFistPose(hand, alreadyActive = false) {
  if (!hand || hand.length < 21) return false;
  const wrist = hand[0];
  const palmScale = getPalmScale(hand);

  const idxCurl = isFingerCurled(hand, 5, 6, 8, palmScale, alreadyActive);
  const midCurl = isFingerCurled(hand, 9, 10, 12, palmScale, alreadyActive);
  const rngCurl = isFingerCurled(hand, 13, 14, 16, palmScale, alreadyActive);
  const pkyCurl = isFingerCurled(hand, 17, 18, 20, palmScale, alreadyActive);
  if (!idxCurl || !midCurl || !rngCurl || !pkyCurl) return false;

  const avgTipRatio =
    (dist2D(wrist, hand[8]) +
      dist2D(wrist, hand[12]) +
      dist2D(wrist, hand[16]) +
      dist2D(wrist, hand[20])) /
    (4 * palmScale);

  const thumbToPalm = dist2D(hand[4], hand[9]) / palmScale;
  const thumbToIdxMcp = dist2D(hand[4], hand[5]) / palmScale;
  const thumbTucked =
    thumbToPalm < (alreadyActive ? 0.98 : 0.88) ||
    thumbToIdxMcp < (alreadyActive ? 0.82 : 0.72);

  return avgTipRatio < (alreadyActive ? 1.24 : 1.15) && thumbTucked;
}

export function isIndexPinchPose(hand, alreadyActive = false) {
  if (!hand || hand.length < 21) return false;
  if (isFistPose(hand, false)) return false;
  const palmScale = getPalmScale(hand);

  const pinchRatio = dist2D(hand[4], hand[8]) / palmScale;
  const maxRatio = alreadyActive ? 0.5 : 0.36;
  if (pinchRatio >= maxRatio) return false;

  const openCount =
    (isFingerRelaxedOrExtended(hand, 10, 12, palmScale) ? 1 : 0) +
    (isFingerRelaxedOrExtended(hand, 14, 16, palmScale) ? 1 : 0) +
    (isFingerRelaxedOrExtended(hand, 18, 20, palmScale) ? 1 : 0);
  if (openCount < (alreadyActive ? 1 : 2)) return false;

  const midRatio = dist2D(hand[4], hand[12]) / palmScale;
  const rngRatio = dist2D(hand[4], hand[16]) / palmScale;
  if (midRatio < pinchRatio * 0.88 && midRatio < 0.32) return false;
  if (rngRatio < pinchRatio * 0.88 && rngRatio < 0.32) return false;

  return true;
}

export function isMiddlePinchPose(hand, alreadyActive = false) {
  if (!hand || hand.length < 21) return false;
  if (isFistPose(hand, false)) return false;
  const palmScale = getPalmScale(hand);

  const midDist = dist2D(hand[4], hand[12]) / palmScale;
  if (midDist >= (alreadyActive ? 0.48 : 0.35)) return false;

  const idxDist = dist2D(hand[4], hand[8]) / palmScale;
  const rngDist = dist2D(hand[4], hand[16]) / palmScale;
  const idxExtDist = dist2D(hand[0], hand[8]) / palmScale;

  if (idxExtDist < (alreadyActive ? 1.15 : 1.24)) return false;
  const sepIdx = alreadyActive ? 1.12 : 1.25;
  const sepRng = alreadyActive ? 1.08 : 1.18;
  return idxDist > midDist * sepIdx && rngDist > midDist * sepRng;
}

export function isRingPinchPose(hand, alreadyActive = false) {
  if (!hand || hand.length < 21) return false;
  if (isFistPose(hand, false)) return false;
  const palmScale = getPalmScale(hand);

  const rngDist = dist2D(hand[4], hand[16]) / palmScale;
  if (rngDist >= (alreadyActive ? 0.48 : 0.35)) return false;

  const idxDist = dist2D(hand[4], hand[8]) / palmScale;
  const midDist = dist2D(hand[4], hand[12]) / palmScale;
  const idxExtDist = dist2D(hand[0], hand[8]) / palmScale;
  const midExtDist = dist2D(hand[0], hand[12]) / palmScale;

  if (idxExtDist < (alreadyActive ? 1.15 : 1.24) || midExtDist < (alreadyActive ? 1.18 : 1.26)) {
    return false;
  }
  const sepIdx = alreadyActive ? 1.14 : 1.25;
  const sepMid = alreadyActive ? 1.12 : 1.2;
  return idxDist > rngDist * sepIdx && midDist > rngDist * sepMid;
}

export function isOpenPalmPose(hand, alreadyActive = false) {
  if (!hand || hand.length < 21) return false;
  const palmScale = getPalmScale(hand);

  const extCount =
    (isFingerExtended(hand, 5, 6, 8, palmScale, !alreadyActive) ? 1 : 0) +
    (isFingerExtended(hand, 9, 10, 12, palmScale, !alreadyActive) ? 1 : 0) +
    (isFingerExtended(hand, 13, 14, 16, palmScale, !alreadyActive) ? 1 : 0) +
    (isFingerExtended(hand, 17, 18, 20, palmScale, !alreadyActive) ? 1 : 0);

  if (extCount < (alreadyActive ? 3 : 4)) return false;

  const thumbIdxDist = dist2D(hand[4], hand[8]) / palmScale;
  const thumbMidDist = dist2D(hand[4], hand[12]) / palmScale;
  const thumbRngDist = dist2D(hand[4], hand[16]) / palmScale;
  const minSep = alreadyActive ? 0.45 : 0.56;
  return thumbIdxDist > minSep && thumbMidDist > minSep && thumbRngDist > minSep;
}

function getMirroredPinchMidpoint(hand) {
  return {
    x: 1 - (hand[4].x + hand[8].x) * 0.5,
    y: (hand[4].y + hand[8].y) * 0.5,
  };
}

function getMirroredPalmCenter(hand) {
  return {
    x: 1 - (hand[0].x + hand[5].x + hand[9].x + hand[17].x) * 0.25,
    y: (hand[0].y + hand[5].y + hand[9].y + hand[17].y) * 0.25,
  };
}

const FIST_COOLDOWN_MS = 950;
const FIST_ENTER_FRAMES = 3;
const FIST_REARM_OPEN_FRAMES = 4;
const PINCH_ENTER_FRAMES = 2;
const PINCH_RELEASE_FRAMES = 2;
const FUN_ENTER_FRAMES = 3;
const FUN_EXIT_GRACE_FRAMES = 4;
const PINCH_FUN_COOLDOWN_MS = 900;
const STATUS_HOLD_MS = 650;

export class GestureArbiter {
  constructor(initialMode = DEFAULT_ROTATION_MODE) {
    this.knobController = new IndexKnobController(initialMode);
    this.reset();
  }

  setRotationMode(modeId) {
    this.knobController.setMode(modeId);
  }

  getRotationMode() {
    return this.knobController.getMode();
  }

  reset() {
    this.knobController.reset();
    this.pinchActive = false;
    this.pinchEnterStreak = 0;
    this.pinchReleaseStreak = 0;
    this.smoothPinchPt = null;

    this.fistArmed = false;
    this.sawNonFistSinceEntry = false;
    this.fistEnterStreak = 0;
    this.nonFistStreak = 0;
    this.fistCooldownUntil = 0;
    this.fistActive = false;

    this.palmActive = false;
    this.palmEnterStreak = 0;
    this.palmMissingFrames = 0;
    this.lastPalmX = null;
    this.lastPalmTs = null;
    this.smoothDensity = 1.0;
    this.smoothWindX = 0.0;

    this.activeFun = 'none';
    this.pendingFun = 'none';
    this.pendingFunStreak = 0;
    this.funMissingFrames = 0;
    this.middlePinchCooldownUntil = 0;
    this.ringPinchCooldownUntil = 0;

    this.stableGesture = 'none';
    this.stableSinceMs = 0;
  }

  update(hands, handednessLabels, timestampMs) {
    const events = {
      pinchStarted: false,
      pinchReleased: false,
      fistTriggered: false,
      threeTriggered: false,
      middlePinchTriggered: false,
      ringPinchTriggered: false,
    };
    const modeCfg = this.knobController.getMode();

    if (hands.length === 0) {
      if (this.pinchActive) {
        this.pinchReleaseStreak++;
        if (this.pinchReleaseStreak >= PINCH_RELEASE_FRAMES) {
          this.pinchActive = false;
          this.pinchReleaseStreak = 0;
          this.smoothPinchPt = null;
          events.pinchReleased = true;
        }
      }
      this.pinchEnterStreak = 0;

      this.fistArmed = false;
      this.sawNonFistSinceEntry = false;
      this.fistEnterStreak = 0;
      this.nonFistStreak = 0;
      this.fistActive = false;

      this.palmActive = false;
      this.palmEnterStreak = 0;
      this.palmMissingFrames = 0;
      this.lastPalmX = null;
      this.lastPalmTs = null;
      this.smoothDensity += (1.0 - this.smoothDensity) * 0.14;
      this.smoothWindX *= 0.82;
      if (Math.abs(this.smoothWindX) < 0.02) this.smoothWindX = 0;

      this.pendingFun = 'none';
      this.pendingFunStreak = 0;
      if (this.activeFun !== 'none') {
        this.funMissingFrames++;
        if (this.funMissingFrames > FUN_EXIT_GRACE_FRAMES) {
          this.activeFun = 'none';
          this.funMissingFrames = 0;
        }
      }

      const knobOut = this.knobController.update({ hands, handednessLabels, timestampMs });
      const activeGesture = this.resolveStableLabel(
        this.pinchActive ? 'pinch_drag' : this.activeFun !== 'none' ? this.activeFun : 'none',
        timestampMs,
      );

      return {
        activeGesture,
        activeHandIndex: -1,
        statusLabel: GESTURE_LABELS[activeGesture],
        events,
        pinchPoint: this.pinchActive ? this.smoothPinchPt : null,
        knob: { active: false, activeHandIndex: -1, angleRad: null, deltaRotation: 0, velocity: knobOut.velocity, coastDamping: modeCfg.coastDamping },
        snowWind: { active: false, density: this.smoothDensity, windX: this.smoothWindX },
      };
    }

    const anyKnobPose = hands.some((h) => isIndexKnobPose(h, this.stableGesture === 'index_knob'));
    const anyPinchPoseIdx = hands.findIndex((h) => isIndexPinchPose(h, this.pinchActive));
    const anyMiddleFingerIdx = hands.findIndex((h) => isMiddleFingerPose(h, this.activeFun === 'middle_finger'));

    if (this.pinchActive || (this.stableGesture !== 'index_knob' && anyPinchPoseIdx !== -1 && anyMiddleFingerIdx === -1)) {
      if (anyPinchPoseIdx !== -1) {
        this.pinchReleaseStreak = 0;
        const rawPt = getMirroredPinchMidpoint(hands[anyPinchPoseIdx]);
        if (!this.smoothPinchPt) this.smoothPinchPt = { ...rawPt };
        else {
          this.smoothPinchPt.x += (rawPt.x - this.smoothPinchPt.x) * 0.42;
          this.smoothPinchPt.y += (rawPt.y - this.smoothPinchPt.y) * 0.42;
        }
        if (!this.pinchActive) {
          this.pinchEnterStreak++;
          if (this.pinchEnterStreak >= PINCH_ENTER_FRAMES) {
            this.pinchActive = true;
            this.pinchEnterStreak = 0;
            events.pinchStarted = true;
            this.fistEnterStreak = 0;
            this.fistActive = false;
            this.palmActive = false;
            this.activeFun = 'none';
            this.pendingFun = 'none';
            this.pendingFunStreak = 0;
          }
        }
      } else {
        this.pinchEnterStreak = 0;
        if (this.pinchActive) {
          this.pinchReleaseStreak++;
          if (this.pinchReleaseStreak >= PINCH_RELEASE_FRAMES) {
            this.pinchActive = false;
            this.pinchReleaseStreak = 0;
            events.pinchReleased = true;
          }
        }
      }

      if (this.pinchActive || events.pinchReleased) {
        this.knobController.update({ hands: [], handednessLabels: [], timestampMs });
        this.fistEnterStreak = 0;
        this.fistActive = false;
        this.palmActive = false;
        this.smoothWindX *= 0.85;
        this.smoothDensity += (1.0 - this.smoothDensity) * 0.14;

        const outPt = this.smoothPinchPt ? { ...this.smoothPinchPt } : null;
        if (!this.pinchActive) this.smoothPinchPt = null;
        const activeGesture = this.resolveStableLabel(this.pinchActive ? 'pinch_drag' : 'none', timestampMs);

        return {
          activeGesture,
          activeHandIndex: anyPinchPoseIdx,
          statusLabel: GESTURE_LABELS[activeGesture],
          events,
          pinchPoint: outPt,
          knob: { active: false, activeHandIndex: -1, angleRad: null, deltaRotation: 0, velocity: 0, coastDamping: modeCfg.coastDamping },
          snowWind: { active: false, density: this.smoothDensity, windX: this.smoothWindX },
        };
      }
    } else {
      this.pinchEnterStreak = 0;
      this.pinchReleaseStreak = 0;
    }

    const knobOut = this.knobController.update({
      hands: anyMiddleFingerIdx !== -1 ? [] : hands,
      handednessLabels,
      timestampMs,
    });

    if (knobOut.active) {
      this.fistEnterStreak = 0;
      this.fistActive = false;
      this.palmActive = false;
      this.palmEnterStreak = 0;
      this.smoothWindX *= 0.85;
      this.smoothDensity += (1.0 - this.smoothDensity) * 0.14;
      this.activeFun = 'none';
      this.pendingFun = 'none';
      this.pendingFunStreak = 0;

      const activeGesture = this.resolveStableLabel('index_knob', timestampMs);
      return {
        activeGesture,
        activeHandIndex: knobOut.activeHandIndex,
        statusLabel: `${GESTURE_LABELS.index_knob}（${modeCfg.label}）`,
        events,
        pinchPoint: null,
        knob: {
          active: true,
          activeHandIndex: knobOut.activeHandIndex,
          angleRad: knobOut.angleRad,
          deltaRotation: knobOut.deltaRotation,
          velocity: knobOut.velocity,
          coastDamping: modeCfg.coastDamping,
        },
        snowWind: { active: false, density: this.smoothDensity, windX: this.smoothWindX },
      };
    }

    let rawFun = 'none';
    let funHandIdx = -1;

    if (anyMiddleFingerIdx !== -1) {
      rawFun = 'middle_finger';
      funHandIdx = anyMiddleFingerIdx;
    } else if (!anyKnobPose) {
      for (let i = 0; i < hands.length; i++) {
        if (isThreePose(hands[i], this.activeFun === 'three')) {
          rawFun = 'three';
          funHandIdx = i;
          break;
        }
      }
      if (rawFun === 'none') {
        for (let i = 0; i < hands.length; i++) {
          if (isMiddlePinchPose(hands[i], this.activeFun === 'middle_pinch')) {
            rawFun = 'middle_pinch';
            funHandIdx = i;
            break;
          }
        }
      }
      if (rawFun === 'none') {
        for (let i = 0; i < hands.length; i++) {
          if (isRingPinchPose(hands[i], this.activeFun === 'ring_pinch')) {
            rawFun = 'ring_pinch';
            funHandIdx = i;
            break;
          }
        }
      }
    }

    if (rawFun === 'none') {
      this.pendingFun = 'none';
      this.pendingFunStreak = 0;
      if (this.activeFun !== 'none') {
        this.funMissingFrames++;
        if (this.funMissingFrames > FUN_EXIT_GRACE_FRAMES) {
          this.activeFun = 'none';
          this.funMissingFrames = 0;
        }
      }
    } else {
      this.funMissingFrames = 0;
      if (rawFun !== this.activeFun) {
        if (rawFun === this.pendingFun) this.pendingFunStreak++;
        else {
          this.pendingFun = rawFun;
          this.pendingFunStreak = 1;
        }
        if (this.pendingFunStreak >= FUN_ENTER_FRAMES) {
          this.activeFun = rawFun;
          this.pendingFun = 'none';
          this.pendingFunStreak = 0;
          if (rawFun === 'three') events.threeTriggered = true;
          if (rawFun === 'middle_pinch' && timestampMs >= this.middlePinchCooldownUntil) {
            events.middlePinchTriggered = true;
            this.middlePinchCooldownUntil = timestampMs + PINCH_FUN_COOLDOWN_MS;
          }
          if (rawFun === 'ring_pinch' && timestampMs >= this.ringPinchCooldownUntil) {
            events.ringPinchTriggered = true;
            this.ringPinchCooldownUntil = timestampMs + PINCH_FUN_COOLDOWN_MS;
          }
        }
      } else {
        this.pendingFun = 'none';
        this.pendingFunStreak = 0;
      }
    }

    if (this.activeFun !== 'none') {
      this.palmActive = false;
      this.palmEnterStreak = 0;
      this.smoothWindX *= 0.85;
      this.smoothDensity += (1.0 - this.smoothDensity) * 0.14;

      const activeGesture = this.resolveStableLabel(this.activeFun, timestampMs);
      return {
        activeGesture,
        activeHandIndex: funHandIdx,
        statusLabel: GESTURE_LABELS[activeGesture],
        events,
        pinchPoint: null,
        knob: { active: false, activeHandIndex: -1, angleRad: null, deltaRotation: 0, velocity: knobOut.velocity, coastDamping: modeCfg.coastDamping },
        snowWind: { active: false, density: this.smoothDensity, windX: this.smoothWindX },
      };
    }

    const fistIdx = hands.findIndex((h) => isFistPose(h, this.fistActive));
    if (fistIdx === -1) {
      this.fistActive = false;
      this.fistEnterStreak = 0;
      this.sawNonFistSinceEntry = true;
      this.nonFistStreak++;
      if (this.nonFistStreak >= FIST_REARM_OPEN_FRAMES) this.fistArmed = true;
    } else {
      this.nonFistStreak = 0;
      this.fistEnterStreak++;
      if (
        this.sawNonFistSinceEntry &&
        this.fistArmed &&
        !this.fistActive &&
        this.fistEnterStreak >= FIST_ENTER_FRAMES &&
        timestampMs >= this.fistCooldownUntil
      ) {
        this.fistActive = true;
        this.fistArmed = false;
        this.fistCooldownUntil = timestampMs + FIST_COOLDOWN_MS;
        events.fistTriggered = true;
      }
    }

    if (this.fistActive) {
      this.palmActive = false;
      this.palmEnterStreak = 0;
      this.smoothWindX *= 0.85;
      this.smoothDensity += (1.0 - this.smoothDensity) * 0.14;
      const activeGesture = this.resolveStableLabel('fist', timestampMs);
      return {
        activeGesture,
        activeHandIndex: fistIdx,
        statusLabel: GESTURE_LABELS.fist,
        events,
        pinchPoint: null,
        knob: { active: false, activeHandIndex: -1, angleRad: null, deltaRotation: 0, velocity: knobOut.velocity, coastDamping: modeCfg.coastDamping },
        snowWind: { active: false, density: this.smoothDensity, windX: this.smoothWindX },
      };
    }

    const palmIdx = hands.findIndex((h) => isOpenPalmPose(h, this.palmActive));
    if (palmIdx !== -1) {
      this.palmMissingFrames = 0;
      this.palmEnterStreak++;
      if (this.palmEnterStreak >= 2) this.palmActive = true;

      if (this.palmActive) {
        const center = getMirroredPalmCenter(hands[palmIdx]);
        const targetDensity = Math.max(0.35, Math.min(1.9, (1.0 - center.y) * 2.05 + 0.15));
        this.smoothDensity += (targetDensity - this.smoothDensity) * 0.18;

        let targetWind = 0;
        if (this.lastPalmX !== null && this.lastPalmTs !== null) {
          const dtSec = Math.max(0.016, Math.min((timestampMs - this.lastPalmTs) / 1000, 0.15));
          const vx = (center.x - this.lastPalmX) / dtSec;
          targetWind = Math.max(-3.2, Math.min(3.2, vx * 1.65 + (center.x - 0.5) * 1.1));
        }
        this.smoothWindX += (targetWind - this.smoothWindX) * 0.2;
        this.lastPalmX = center.x;
        this.lastPalmTs = timestampMs;

        const activeGesture = this.resolveStableLabel('open_palm', timestampMs);
        return {
          activeGesture,
          activeHandIndex: palmIdx,
          statusLabel: GESTURE_LABELS.open_palm,
          events,
          pinchPoint: null,
          knob: { active: false, activeHandIndex: -1, angleRad: null, deltaRotation: 0, velocity: knobOut.velocity, coastDamping: modeCfg.coastDamping },
          snowWind: { active: true, density: this.smoothDensity, windX: this.smoothWindX },
        };
      }
    } else {
      this.palmEnterStreak = 0;
      if (this.palmActive) {
        this.palmMissingFrames++;
        if (this.palmMissingFrames > 3) {
          this.palmActive = false;
          this.lastPalmX = null;
          this.lastPalmTs = null;
        }
      }
    }

    this.smoothDensity += (1.0 - this.smoothDensity) * 0.14;
    this.smoothWindX *= 0.85;
    if (Math.abs(this.smoothWindX) < 0.02) this.smoothWindX = 0;

    const activeGesture = this.resolveStableLabel('none', timestampMs);
    return {
      activeGesture,
      activeHandIndex: -1,
      statusLabel: activeGesture === 'none' ? `偵測到手（${hands.length} 隻）` : GESTURE_LABELS[activeGesture],
      events,
      pinchPoint: null,
      knob: { active: false, activeHandIndex: -1, angleRad: null, deltaRotation: 0, velocity: knobOut.velocity, coastDamping: modeCfg.coastDamping },
      snowWind: { active: false, density: this.smoothDensity, windX: this.smoothWindX },
    };
  }

  resolveStableLabel(raw, nowMs) {
    if (raw === this.stableGesture) return this.stableGesture;
    if (
      raw === 'pinch_drag' ||
      raw === 'index_knob' ||
      raw === 'middle_finger' ||
      raw === 'three' ||
      raw === 'middle_pinch' ||
      raw === 'ring_pinch'
    ) {
      this.stableGesture = raw;
      this.stableSinceMs = nowMs;
      return raw;
    }
    if (
      raw === 'none' &&
      nowMs - this.stableSinceMs < STATUS_HOLD_MS &&
      (this.stableGesture === 'fist' ||
        this.stableGesture === 'middle_pinch' ||
        this.stableGesture === 'ring_pinch' ||
        this.stableGesture === 'three')
    ) {
      return this.stableGesture;
    }
    this.stableGesture = raw;
    this.stableSinceMs = nowMs;
    return raw;
  }
}
