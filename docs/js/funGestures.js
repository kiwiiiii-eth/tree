function dist2D(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function isFingerExtended(hand, mcpIdx, pipIdx, tipIdx, palmScale, strict = true) {
  const wrist = hand[0];
  const tipDist = dist2D(wrist, hand[tipIdx]);
  const pipDist = dist2D(wrist, hand[pipIdx]);
  const mcpToTip = dist2D(hand[mcpIdx], hand[tipIdx]);
  const mcpToPip = Math.max(dist2D(hand[mcpIdx], hand[pipIdx]), 0.005);

  const ratio = strict ? 1.16 : 1.08;
  const palmRatio = strict ? 1.32 : 1.18;
  const segRatio = strict ? 1.2 : 1.1;

  return (
    tipDist > pipDist * ratio &&
    tipDist / palmScale > palmRatio &&
    mcpToTip > mcpToPip * segRatio
  );
}

function isFingerCurled(hand, mcpIdx, pipIdx, tipIdx, loose = false) {
  const wrist = hand[0];
  const tipDist = dist2D(wrist, hand[tipIdx]);
  const pipDist = dist2D(wrist, hand[pipIdx]);
  const mcpDist = dist2D(wrist, hand[mcpIdx]);

  const pipRatio = loose ? 1.18 : 1.09;
  const mcpRatio = loose ? 1.34 : 1.24;
  return tipDist < pipDist * pipRatio || tipDist < mcpDist * mcpRatio;
}

export function isMiddleFingerPose(hand, alreadyActive = false) {
  if (!hand || hand.length < 21) return false;
  const wrist = hand[0];
  const palmScale = Math.max(dist2D(wrist, hand[9]), 0.005);

  const middleExt = isFingerExtended(hand, 9, 10, 12, palmScale, !alreadyActive);
  if (!middleExt) return false;

  const indexCurled = isFingerCurled(hand, 5, 6, 8, alreadyActive);
  const ringCurled = isFingerCurled(hand, 13, 14, 16, alreadyActive);
  const pinkyCurled = isFingerCurled(hand, 17, 18, 20, alreadyActive);
  if (!indexCurled || !ringCurled || !pinkyCurled) return false;

  const middleDist = dist2D(wrist, hand[12]);
  const indexDist = dist2D(wrist, hand[8]);
  const ringDist = dist2D(wrist, hand[16]);
  const margin = alreadyActive ? 1.22 : 1.34;
  return middleDist > indexDist * margin && middleDist > ringDist * margin;
}

export function isThreePose(hand, alreadyActive = false) {
  if (!hand || hand.length < 21) return false;
  const wrist = hand[0];
  const palmScale = Math.max(dist2D(wrist, hand[9]), 0.005);

  const idxExt = isFingerExtended(hand, 5, 6, 8, palmScale, !alreadyActive);
  const midExt = isFingerExtended(hand, 9, 10, 12, palmScale, !alreadyActive);
  const rngExt = isFingerExtended(hand, 13, 14, 16, palmScale, !alreadyActive);
  const pkyExt = isFingerExtended(hand, 17, 18, 20, palmScale, !alreadyActive);

  const idxCurl = isFingerCurled(hand, 5, 6, 8, alreadyActive);
  const pkyCurl = isFingerCurled(hand, 17, 18, 20, alreadyActive);

  const classicThree = idxExt && midExt && rngExt && pkyCurl && !pkyExt;
  const okThree = midExt && rngExt && pkyExt && idxCurl && !idxExt;

  if (!classicThree && !okThree) return false;

  const thumbTipDist = dist2D(hand[5], hand[4]);
  const thumbRatio = alreadyActive ? 1.15 : 0.98;
  return okThree ? true : thumbTipDist < palmScale * thumbRatio;
}

const ENTER_FRAMES = {
  middle_finger: 3,
  three: 3,
};
const EXIT_GRACE_FRAMES = 4;

export class FunGestureDetector {
  constructor() {
    this.current = 'none';
    this.pending = 'none';
    this.pendingStreak = 0;
    this.missingFrames = 0;
  }

  reset() {
    this.current = 'none';
    this.pending = 'none';
    this.pendingStreak = 0;
    this.missingFrames = 0;
  }

  update(hands) {
    let rawDetected = 'none';
    let handIndex = -1;

    for (let i = 0; i < hands.length; i++) {
      if (isMiddleFingerPose(hands[i], this.current === 'middle_finger')) {
        rawDetected = 'middle_finger';
        handIndex = i;
        break;
      }
    }

    if (rawDetected === 'none') {
      for (let i = 0; i < hands.length; i++) {
        if (isThreePose(hands[i], this.current === 'three')) {
          rawDetected = 'three';
          handIndex = i;
          break;
        }
      }
    }

    if (rawDetected === 'none') {
      this.pending = 'none';
      this.pendingStreak = 0;
      if (this.current !== 'none') {
        this.missingFrames++;
        if (this.missingFrames > EXIT_GRACE_FRAMES) {
          this.current = 'none';
          this.missingFrames = 0;
        }
      }
      return { active: this.current, justTriggered: 'none', activeHandIndex: -1 };
    }

    this.missingFrames = 0;

    if (rawDetected === this.current) {
      this.pending = 'none';
      this.pendingStreak = 0;
      return { active: this.current, justTriggered: 'none', activeHandIndex: handIndex };
    }

    if (rawDetected === this.pending) this.pendingStreak++;
    else {
      this.pending = rawDetected;
      this.pendingStreak = 1;
    }

    if (this.pendingStreak >= ENTER_FRAMES[rawDetected]) {
      this.current = rawDetected;
      this.pending = 'none';
      this.pendingStreak = 0;
      return { active: this.current, justTriggered: this.current, activeHandIndex: handIndex };
    }

    return {
      active: this.current,
      justTriggered: 'none',
      activeHandIndex: this.current !== 'none' ? handIndex : -1,
    };
  }
}
