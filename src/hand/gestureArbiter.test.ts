import assert from 'node:assert/strict';
import {
  GestureArbiter,
  isFistPose,
  isIndexPinchPose,
  isMiddlePinchPose,
  isOpenPalmPose,
  isRingPinchPose,
} from './gestureArbiter';
import type { Point2D } from './indexKnobController';

function baseHand(): Point2D[] {
  const pts: Point2D[] = new Array(21).fill(null).map(() => ({ x: 0.5, y: 0.5 }));
  pts[0] = { x: 0.5, y: 0.8 }; // wrist
  pts[1] = { x: 0.44, y: 0.72 };
  pts[2] = { x: 0.41, y: 0.65 };
  pts[3] = { x: 0.39, y: 0.6 };
  pts[4] = { x: 0.38, y: 0.55 }; // thumb tip
  // MCPs (palmScale = dist(0,9) = 0.22)
  pts[5] = { x: 0.43, y: 0.6 };
  pts[9] = { x: 0.5, y: 0.58 };
  pts[13] = { x: 0.56, y: 0.6 };
  pts[17] = { x: 0.62, y: 0.63 };
  return pts;
}

function setFinger(pts: Point2D[], mcp: number, pip: number, dip: number, tip: number, extended: boolean) {
  const m = pts[mcp];
  if (extended) {
    pts[pip] = { x: m.x, y: m.y - 0.08 };
    pts[dip] = { x: m.x, y: m.y - 0.14 };
    pts[tip] = { x: m.x, y: m.y - 0.2 };
  } else {
    pts[pip] = { x: m.x, y: m.y - 0.04 };
    pts[dip] = { x: m.x, y: m.y - 0.01 };
    pts[tip] = { x: m.x, y: m.y + 0.03 };
  }
}

function makeOpenPalm(): Point2D[] {
  const h = baseHand();
  setFinger(h, 5, 6, 7, 8, true);
  setFinger(h, 9, 10, 11, 12, true);
  setFinger(h, 13, 14, 15, 16, true);
  setFinger(h, 17, 18, 19, 20, true);
  h[4] = { x: 0.32, y: 0.58 };
  return h;
}

function makeFist(thumbNearIndex = false): Point2D[] {
  const h = baseHand();
  setFinger(h, 5, 6, 7, 8, false);
  setFinger(h, 9, 10, 11, 12, false);
  setFinger(h, 13, 14, 15, 16, false);
  setFinger(h, 17, 18, 19, 20, false);
  // Even if thumb tip lands right beside curled index tip, fist MUST win & pinch MUST reject!
  h[4] = thumbNearIndex ? { x: h[8].x + 0.01, y: h[8].y } : { x: 0.46, y: 0.62 };
  return h;
}

function makeIndexPinch(): Point2D[] {
  const h = baseHand();
  // Index bent forward meeting thumb; middle, ring, pinky relaxed/extended
  h[6] = { x: 0.44, y: 0.52 };
  h[7] = { x: 0.43, y: 0.47 };
  h[8] = { x: 0.42, y: 0.46 };
  h[4] = { x: 0.415, y: 0.47 };
  setFinger(h, 9, 10, 11, 12, true);
  setFinger(h, 13, 14, 15, 16, true);
  setFinger(h, 17, 18, 19, 20, true);
  return h;
}

function makeMiddlePinch(): Point2D[] {
  const h = baseHand();
  setFinger(h, 5, 6, 7, 8, true); // index out
  h[10] = { x: 0.49, y: 0.51 };
  h[11] = { x: 0.48, y: 0.47 };
  h[12] = { x: 0.48, y: 0.46 };
  h[4] = { x: 0.475, y: 0.47 };
  setFinger(h, 13, 14, 15, 16, true);
  setFinger(h, 17, 18, 19, 20, true);
  return h;
}

function makeRingPinch(): Point2D[] {
  const h = baseHand();
  setFinger(h, 5, 6, 7, 8, true); // index out
  setFinger(h, 9, 10, 11, 12, true); // middle out
  h[14] = { x: 0.54, y: 0.52 };
  h[15] = { x: 0.53, y: 0.48 };
  h[16] = { x: 0.52, y: 0.47 };
  h[4] = { x: 0.515, y: 0.48 };
  setFinger(h, 17, 18, 19, 20, true);
  return h;
}

function makeIndexKnob(): Point2D[] {
  const h = baseHand();
  setFinger(h, 5, 6, 7, 8, true);
  setFinger(h, 9, 10, 11, 12, false);
  setFinger(h, 13, 14, 15, 16, false);
  setFinger(h, 17, 18, 19, 20, false);
  h[4] = { x: 0.41, y: 0.61 };
  return h;
}

let passed = 0;
function test(name: string, fn: () => void) {
  fn();
  passed++;
}

test('Fist never misclassified as index/middle/ring pinch even when thumb touches index', () => {
  const tightFist = makeFist(true);
  assert.equal(isFistPose(tightFist), true);
  assert.equal(isIndexPinchPose(tightFist), false);
  assert.equal(isMiddlePinchPose(tightFist), false);
  assert.equal(isRingPinchPose(tightFist), false);
  assert.equal(isOpenPalmPose(tightFist), false);
});

test('Index pinch never misclassified as fist, middle pinch, or ring pinch', () => {
  const p = makeIndexPinch();
  assert.equal(isIndexPinchPose(p), true);
  assert.equal(isFistPose(p), false);
  assert.equal(isMiddlePinchPose(p), false);
  assert.equal(isRingPinchPose(p), false);
});

test('Middle pinch (X animation) cleanly separated from index & ring pinch', () => {
  const p = makeMiddlePinch();
  assert.equal(isMiddlePinchPose(p), true);
  assert.equal(isIndexPinchPose(p), false);
  assert.equal(isRingPinchPose(p), false);
  assert.equal(isFistPose(p), false);
});

test('Ring pinch (auto color cycle) cleanly separated from index & middle pinch', () => {
  const p = makeRingPinch();
  assert.equal(isRingPinchPose(p), true);
  assert.equal(isIndexPinchPose(p), false);
  assert.equal(isMiddlePinchPose(p), false);
  assert.equal(isFistPose(p), false);
});

test('Fist entry guard prevents triggering when hand enters already closed', () => {
  const arb = new GestureArbiter();
  const fist = makeFist(false);
  for (let i = 0; i < 6; i++) {
    const out = arb.update([fist], ['Right'], i * 50);
    assert.equal(out.events.fistTriggered, false);
  }
});

test('Fist triggers once after opening, ignores hold, and requires re-open + cooldown', () => {
  const arb = new GestureArbiter();
  const palm = makeOpenPalm();
  const fist = makeFist(false);
  let t = 0;
  // Arm via open palm
  for (let i = 0; i < 5; i++) arb.update([palm], ['Right'], (t += 50));
  // First fist triggers exactly once
  let triggers = 0;
  for (let i = 0; i < 8; i++) {
    if (arb.update([fist], ['Right'], (t += 50)).events.fistTriggered) triggers++;
  }
  assert.equal(triggers, 1);
  // Brief release without cooling down doesn't re-trigger
  for (let i = 0; i < 4; i++) arb.update([palm], ['Right'], (t += 50));
  for (let i = 0; i < 4; i++) {
    if (arb.update([fist], ['Right'], (t += 50)).events.fistTriggered) triggers++;
  }
  assert.equal(triggers, 1);
  // Wait past cooldown + re-open hand
  for (let i = 0; i < 5; i++) arb.update([palm], ['Right'], (t += 260));
  for (let i = 0; i < 4; i++) {
    if (arb.update([fist], ['Right'], (t += 50)).events.fistTriggered) triggers++;
  }
  assert.equal(triggers, 2);
});

test('Pinch drag blocks rotation and fist light toggle; releases once', () => {
  const arb = new GestureArbiter();
  const palm = makeOpenPalm();
  const pinch = makeIndexPinch();
  let t = 0;
  for (let i = 0; i < 4; i++) arb.update([palm], ['Right'], (t += 50));
  // Start pinch
  let started = 0;
  for (let i = 0; i < 3; i++) {
    const out = arb.update([pinch], ['Right'], (t += 50));
    if (out.events.pinchStarted) started++;
    assert.equal(out.knob.active, false);
    assert.equal(out.events.fistTriggered, false);
  }
  assert.equal(started, 1);
  // Release pinch -> triggers exactly once
  let released = 0;
  for (let i = 0; i < 4; i++) {
    const out = arb.update([palm], ['Right'], (t += 50));
    if (out.events.pinchReleased) released++;
  }
  assert.equal(released, 1);
});

test('Index knob rotation blocks wind, fist, middle_pinch, and ring_pinch', () => {
  const arb = new GestureArbiter();
  const knob = makeIndexKnob();
  const palm = makeOpenPalm();
  const ring = makeRingPinch();
  let t = 0;
  for (let i = 0; i < 3; i++) arb.update([knob], ['Right'], (t += 50));
  const out = arb.update([knob, palm, ring], ['Right', 'Left', 'Left'], (t += 50));
  assert.equal(out.activeGesture, 'index_knob');
  assert.equal(out.snowWind.active, false);
  assert.equal(out.events.ringPinchTriggered, false);
  assert.equal(out.events.fistTriggered, false);
});

test('Open palm smoothly raises snow density for higher hand and tracks horizontal wind', () => {
  const arb = new GestureArbiter();
  const highPalm = makeOpenPalm();
  for (const p of highPalm) p.y -= 0.25; // higher in viewport
  let t = 0;
  let last = arb.update([highPalm], ['Right'], (t += 50));
  for (let i = 0; i < 5; i++) {
    const moved = highPalm.map((p) => ({ x: p.x - i * 0.04, y: p.y })); // moving right in mirrored coords
    last = arb.update([moved], ['Right'], (t += 50));
  }
  assert.equal(last.activeGesture, 'open_palm');
  assert.equal(last.snowWind.active, true);
  assert.ok(last.snowWind.density > 1.0, 'High hand should increase snow density');
  assert.ok(last.snowWind.windX > 0, 'Wave right in mirrored coords should produce positive windX');
});

test('Middle pinch & ring pinch emit discrete events once per gesture', () => {
  const arb = new GestureArbiter();
  const mp = makeMiddlePinch();
  const rp = makeRingPinch();
  let t = 0;
  let xHits = 0;
  for (let i = 0; i < 6; i++) {
    if (arb.update([mp], ['Right'], (t += 50)).events.middlePinchTriggered) xHits++;
  }
  assert.equal(xHits, 1);
  // Release back to open palm, then ring pinch
  for (let i = 0; i < 6; i++) arb.update([makeOpenPalm()], ['Right'], (t += 50));
  let colorHits = 0;
  for (let i = 0; i < 6; i++) {
    if (arb.update([rp], ['Right'], (t += 50)).events.ringPinchTriggered) colorHits++;
  }
  assert.equal(colorHits, 1);
});

console.log(`All GestureArbiter tests passed (${passed}/${passed})!`);
