export const ROTATION_MODES = {
  relaxed: {
    id: 'relaxed',
    label: '輕鬆',
    sensitivity: 2.35,
    deadzoneRad: 0.022,
    smoothing: 0.34,
    maxVelocity: 5.5,
    coastDamping: 5.2,
  },
  standard: {
    id: 'standard',
    label: '標準',
    sensitivity: 1.65,
    deadzoneRad: 0.026,
    smoothing: 0.28,
    maxVelocity: 4.5,
    coastDamping: 6.2,
  },
  precise: {
    id: 'precise',
    label: '精準',
    sensitivity: 0.95,
    deadzoneRad: 0.032,
    smoothing: 0.22,
    maxVelocity: 3.2,
    coastDamping: 7.5,
  },
};

export const ROTATION_MODE_LIST = [
  ROTATION_MODES.relaxed,
  ROTATION_MODES.standard,
  ROTATION_MODES.precise,
];

export const DEFAULT_ROTATION_MODE = 'relaxed';

const POSE_ENTER_FRAMES = 2;
const POSE_EXIT_GRACE_FRAMES = 3;
const TRACKING_GAP_RESET_MS = 220;
const HAND_MATCH_MAX_DIST = 0.22;
const MAX_FRAME_ANGLE_JUMP_RAD = 1.0;

export function normalizeAngleDelta(delta) {
  let d = delta;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

function dist2D(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function computeMirroredIndexAngle(hand) {
  const wrist = hand[0];
  const tip = hand[8];
  const dx = (1 - tip.x) - (1 - wrist.x);
  const dy = tip.y - wrist.y;
  return Math.atan2(dy, dx);
}

export function isIndexKnobPose(hand, alreadyLocked = false) {
  if (!hand || hand.length < 21) return false;
  const wrist = hand[0];
  const palmScale = Math.max(dist2D(wrist, hand[9]), 0.005);

  const indexTipDist = dist2D(wrist, hand[8]);
  const indexPipDist = dist2D(wrist, hand[6]);
  const indexMcpToTip = dist2D(hand[5], hand[8]);
  const indexMcpToPip = Math.max(dist2D(hand[5], hand[6]), 0.005);

  const minExtendRatio = alreadyLocked ? 1.06 : 1.12;
  const minPalmRatio = alreadyLocked ? 1.18 : 1.3;
  const indexExtended =
    indexTipDist > indexPipDist * minExtendRatio &&
    indexTipDist / palmScale > minPalmRatio &&
    indexMcpToTip > indexMcpToPip * (alreadyLocked ? 1.08 : 1.18);

  if (!indexExtended) return false;

  const curledRatio = alreadyLocked ? 1.2 : 1.12;
  const curledMcpRatio = alreadyLocked ? 1.36 : 1.24;

  const isCurled = (mcpIdx, pipIdx, tipIdx) => {
    const tipDist = dist2D(wrist, hand[tipIdx]);
    const pipDist = dist2D(wrist, hand[pipIdx]);
    const mcpDist = dist2D(wrist, hand[mcpIdx]);
    return tipDist < pipDist * curledRatio || tipDist < mcpDist * curledMcpRatio;
  };

  return (
    isCurled(9, 10, 12) &&
    isCurled(13, 14, 16) &&
    isCurled(17, 18, 20)
  );
}

export class IndexKnobController {
  constructor(initialMode = DEFAULT_ROTATION_MODE) {
    this.mode = ROTATION_MODES[initialMode] ?? ROTATION_MODES[DEFAULT_ROTATION_MODE];
    this.lockedWrist = null;
    this.lockedLabel = null;
    this.anchorAngle = null;
    this.lastTimestampMs = null;
    this.lastKnobSeenMs = null;
    this.enterStreak = 0;
    this.missingFrames = 0;
    this.smoothedDelta = 0;
    this.velocity = 0;
    this.isControlActive = false;
  }

  setMode(modeId) {
    this.mode = ROTATION_MODES[modeId] ?? ROTATION_MODES[DEFAULT_ROTATION_MODE];
  }

  getMode() {
    return this.mode;
  }

  reset() {
    this.lockedWrist = null;
    this.lockedLabel = null;
    this.anchorAngle = null;
    this.lastTimestampMs = null;
    this.lastKnobSeenMs = null;
    this.enterStreak = 0;
    this.missingFrames = 0;
    this.smoothedDelta = 0;
    this.velocity = 0;
    this.isControlActive = false;
  }

  clearLockKeepVelocity() {
    this.lockedWrist = null;
    this.lockedLabel = null;
    this.anchorAngle = null;
    this.enterStreak = 0;
    this.missingFrames = 0;
    this.smoothedDelta = 0;
    this.isControlActive = false;
  }

  update(input) {
    const hands = input.hands || [];
    const handednessLabels = input.handednessLabels || [];
    const timestampMs = input.timestampMs;

    const prevTs = this.lastTimestampMs;
    const dt = prevTs !== null ? Math.max(0.008, Math.min((timestampMs - prevTs) / 1000, 0.12)) : 0.045;
    this.lastTimestampMs = timestampMs;

    if (
      this.lastKnobSeenMs !== null &&
      timestampMs - this.lastKnobSeenMs > TRACKING_GAP_RESET_MS
    ) {
      this.clearLockKeepVelocity();
    }

    const candidates = [];
    for (let i = 0; i < hands.length; i++) {
      const hand = hands[i];
      if (!hand || hand.length < 21) continue;
      const wrist = hand[0];
      const matchesPrev =
        this.lockedWrist !== null &&
        dist2D(wrist, this.lockedWrist) <= HAND_MATCH_MAX_DIST &&
        (!this.lockedLabel || !handednessLabels[i] || handednessLabels[i] === this.lockedLabel);

      if (isIndexKnobPose(hand, matchesPrev && this.isControlActive)) {
        candidates.push({
          index: i,
          isLockedMatch: matchesPrev,
          palmScale: dist2D(wrist, hand[9]),
        });
      }
    }

    if (candidates.length === 0) {
      if (this.isControlActive) {
        this.missingFrames++;
        if (this.missingFrames <= POSE_EXIT_GRACE_FRAMES) {
          this.smoothedDelta *= 0.5;
          this.velocity *= 0.72;
          return {
            active: true,
            activeHandIndex: -1,
            activeHandLabel: this.lockedLabel,
            angleRad: this.anchorAngle,
            deltaRotation: 0,
            velocity: this.velocity,
            reanchored: false,
          };
        }
      }
      this.clearLockKeepVelocity();
      return {
        active: false,
        activeHandIndex: -1,
        activeHandLabel: null,
        angleRad: null,
        deltaRotation: 0,
        velocity: this.velocity,
        reanchored: false,
      };
    }

    candidates.sort((a, b) => {
      if (a.isLockedMatch !== b.isLockedMatch) return a.isLockedMatch ? -1 : 1;
      return b.palmScale - a.palmScale;
    });
    const chosen = candidates[0];
    const hand = hands[chosen.index];
    const wrist = hand[0];
    const label = handednessLabels[chosen.index] ?? null;
    const rawAngle = computeMirroredIndexAngle(hand);

    this.lastKnobSeenMs = timestampMs;
    this.missingFrames = 0;

    const switchedHand = this.lockedWrist !== null && !chosen.isLockedMatch;
    if (switchedHand || !this.isControlActive) {
      this.lockedWrist = { x: wrist.x, y: wrist.y };
      this.lockedLabel = label;
      this.anchorAngle = rawAngle;
      this.smoothedDelta = 0;
      this.velocity = 0;

      if (switchedHand) {
        this.enterStreak = POSE_ENTER_FRAMES;
        this.isControlActive = true;
      } else {
        this.enterStreak++;
        if (this.enterStreak >= POSE_ENTER_FRAMES) {
          this.isControlActive = true;
        }
      }

      return {
        active: this.isControlActive,
        activeHandIndex: this.isControlActive ? chosen.index : -1,
        activeHandLabel: this.isControlActive ? label : null,
        angleRad: rawAngle,
        deltaRotation: 0,
        velocity: 0,
        reanchored: true,
      };
    }

    this.lockedWrist = { x: wrist.x, y: wrist.y };
    this.lockedLabel = label;

    const prevAnchor = this.anchorAngle ?? rawAngle;
    const rawDelta = normalizeAngleDelta(rawAngle - prevAnchor);

    if (Math.abs(rawDelta) > MAX_FRAME_ANGLE_JUMP_RAD) {
      this.anchorAngle = rawAngle;
      this.smoothedDelta = 0;
      this.velocity = 0;
      return {
        active: true,
        activeHandIndex: chosen.index,
        activeHandLabel: label,
        angleRad: rawAngle,
        deltaRotation: 0,
        velocity: 0,
        reanchored: true,
      };
    }

    let effectiveAngleDelta = 0;
    if (Math.abs(rawDelta) > this.mode.deadzoneRad) {
      const sign = Math.sign(rawDelta);
      effectiveAngleDelta = rawDelta - sign * this.mode.deadzoneRad;
      this.anchorAngle = normalizeAngleDelta(prevAnchor + effectiveAngleDelta);
    } else {
      this.smoothedDelta *= 0.45;
      if (Math.abs(this.smoothedDelta) < 0.0005) this.smoothedDelta = 0;
      this.velocity = this.smoothedDelta / dt;
      return {
        active: true,
        activeHandIndex: chosen.index,
        activeHandLabel: label,
        angleRad: rawAngle,
        deltaRotation: this.smoothedDelta,
        velocity: this.velocity,
        reanchored: false,
      };
    }

    const rawRotationDelta = effectiveAngleDelta * this.mode.sensitivity;
    const maxStep = this.mode.maxVelocity * dt;
    const clampedTarget = Math.max(-maxStep, Math.min(maxStep, rawRotationDelta));
    this.smoothedDelta += (clampedTarget - this.smoothedDelta) * this.mode.smoothing;
    this.velocity = Math.max(
      -this.mode.maxVelocity,
      Math.min(this.mode.maxVelocity, this.smoothedDelta / dt),
    );

    return {
      active: true,
      activeHandIndex: chosen.index,
      activeHandLabel: label,
      angleRad: rawAngle,
      deltaRotation: this.smoothedDelta,
      velocity: this.velocity,
      reanchored: false,
    };
  }
}
