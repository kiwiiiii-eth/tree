import assert from 'node:assert/strict';
import { FunGestureDetector, isMiddleFingerPose, isThreePose } from './funGestures.ts';
import type { Point2D } from './indexKnobController.ts';

function makeHand(opts: {
  thumb?: boolean;
  index?: boolean;
  middle?: boolean;
  ring?: boolean;
  pinky?: boolean;
}): Point2D[] {
  const pts: Point2D[] = Array.from({ length: 21 }, () => ({ x: 0.5, y: 0.7 }));
  // Wrist
  pts[0] = { x: 0.5, y: 0.8 };

  const setFinger = (mcp: number, pip: number, dip: number, tip: number, x: number, extended: boolean) => {
    pts[mcp] = { x, y: 0.62 };
    if (extended) {
      pts[pip] = { x, y: 0.5 };
      pts[dip] = { x, y: 0.4 };
      pts[tip] = { x, y: 0.3 };
    } else {
      pts[pip] = { x, y: 0.56 };
      pts[dip] = { x, y: 0.63 };
      pts[tip] = { x, y: 0.66 };
    }
  };

  // Thumb
  pts[1] = { x: 0.44, y: 0.72 };
  pts[2] = { x: 0.41, y: 0.66 };
  if (opts.thumb) {
    pts[3] = { x: 0.31, y: 0.59 };
    pts[4] = { x: 0.22, y: 0.54 };
  } else {
    pts[3] = { x: 0.45, y: 0.63 };
    pts[4] = { x: 0.48, y: 0.61 };
  }

  setFinger(5, 6, 7, 8, 0.43, Boolean(opts.index));
  setFinger(9, 10, 11, 12, 0.5, Boolean(opts.middle));
  setFinger(13, 14, 15, 16, 0.57, Boolean(opts.ring));
  setFinger(17, 18, 19, 20, 0.63, Boolean(opts.pinky));

  return pts;
}

// 1. Middle finger recognized accurately
const middleHand = makeHand({ middle: true });
assert.equal(isMiddleFingerPose(middleHand), true, 'middle finger should match');
assert.equal(isThreePose(middleHand), false, 'middle finger must not match three');

// 2. Index knob does NOT trigger middle finger or three
const indexHand = makeHand({ index: true });
assert.equal(isMiddleFingerPose(indexHand), false, 'index only must not trigger middle');
assert.equal(isThreePose(indexHand), false, 'index only must not trigger three');

// 3. Both "three" styles recognized
const classicThree = makeHand({ index: true, middle: true, ring: true });
const okThree = makeHand({ middle: true, ring: true, pinky: true });
assert.equal(isThreePose(classicThree), true, 'index+middle+ring should match three');
assert.equal(isThreePose(okThree), true, 'middle+ring+pinky (OK-3) should match three');
assert.equal(isMiddleFingerPose(classicThree), false);
assert.equal(isMiddleFingerPose(okThree), false);

// 4. Open palm (5 fingers) does NOT falsely trigger three or middle finger
const openPalm = makeHand({ thumb: true, index: true, middle: true, ring: true, pinky: true });
assert.equal(isMiddleFingerPose(openPalm), false, 'open palm must not match middle');
assert.equal(isThreePose(openPalm), false, 'open palm must not match three');

// 5. Four fingers (no thumb) does NOT match three
const fourHand = makeHand({ index: true, middle: true, ring: true, pinky: true });
assert.equal(isThreePose(fourHand), false, 'four fingers must not match three');

// 6. Debounce: requires 3 consecutive frames before triggering
const detector = new FunGestureDetector();
assert.equal(detector.update([middleHand]).active, 'none');
assert.equal(detector.update([middleHand]).active, 'none');
const fired = detector.update([middleHand]);
assert.equal(fired.active, 'middle_finger');
assert.equal(fired.justTriggered, 'middle_finger');
const held = detector.update([middleHand]);
assert.equal(held.active, 'middle_finger');
assert.equal(held.justTriggered, 'none', 'held gesture should not re-fire justTriggered');

// 7. Brief 2-frame drop holds hysteresis without resetting
assert.equal(detector.update([]).active, 'middle_finger');
assert.equal(detector.update([]).active, 'middle_finger');
// Longer gap clears cleanly
for (let i = 0; i < 4; i++) detector.update([]);
assert.equal(detector.update([]).active, 'none');

// 8. Three triggers cleanly after cooldown/reset
assert.equal(detector.update([classicThree]).justTriggered, 'none');
assert.equal(detector.update([classicThree]).justTriggered, 'none');
assert.equal(detector.update([classicThree]).justTriggered, 'three');

console.log('All FunGestureDetector tests passed (8/8)!');
