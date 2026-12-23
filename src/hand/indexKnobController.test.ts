import assert from 'node:assert/strict';
import {
  DEFAULT_ROTATION_MODE,
  IndexKnobController,
  isIndexKnobPose,
  normalizeAngleDelta,
  ROTATION_MODES,
  type Point2D,
} from './indexKnobController.ts';

/**
 * Generates a clean synthetic 21-landmark hand doing the "index up, other 3 curled" pose
 * pointing at a specific mirrored screen angle `angleRad`.
 */
function makeKnobHand(angleRad: number, wrist: Point2D = { x: 0.5, y: 0.65 }, palmLen = 0.14): Point2D[] {
  const pts: Point2D[] = Array.from({ length: 21 }, () => ({ x: wrist.x, y: wrist.y }));
  // Convert mirrored screen angle back to raw landmark vector
  const rawDx = -Math.cos(angleRad);
  const rawDy = Math.sin(angleRad);
  const dir = { x: rawDx, y: rawDy };
  const perp = { x: -rawDy, y: rawDx };

  pts[0] = { ...wrist };
  // Thumb loosely aside
  pts[1] = { x: wrist.x + perp.x * palmLen * 0.35, y: wrist.y + perp.y * palmLen * 0.35 };
  pts[2] = { x: wrist.x + perp.x * palmLen * 0.55 + dir.x * palmLen * 0.3, y: wrist.y + perp.y * palmLen * 0.55 + dir.y * palmLen * 0.3 };
  pts[3] = { x: wrist.x + perp.x * palmLen * 0.62 + dir.x * palmLen * 0.52, y: wrist.y + perp.y * palmLen * 0.62 + dir.y * palmLen * 0.52 };
  pts[4] = { x: wrist.x + perp.x * palmLen * 0.6 + dir.x * palmLen * 0.68, y: wrist.y + perp.y * palmLen * 0.6 + dir.y * palmLen * 0.68 };

  // Index extended straight along dir
  pts[5] = { x: wrist.x + dir.x * palmLen * 0.95 + perp.x * palmLen * 0.15, y: wrist.y + dir.y * palmLen * 0.95 + perp.y * palmLen * 0.15 };
  pts[6] = { x: wrist.x + dir.x * palmLen * 1.4, y: wrist.y + dir.y * palmLen * 1.4 };
  pts[7] = { x: wrist.x + dir.x * palmLen * 1.75, y: wrist.y + dir.y * palmLen * 1.75 };
  pts[8] = { x: wrist.x + dir.x * palmLen * 2.1, y: wrist.y + dir.y * palmLen * 2.1 };

  // Middle, ring, pinky tightly curled near palm
  const makeCurled = (mcp: number, pip: number, dip: number, tip: number, side: number) => {
    pts[mcp] = { x: wrist.x + dir.x * palmLen + perp.x * side * palmLen * 0.25, y: wrist.y + dir.y * palmLen + perp.y * side * palmLen * 0.25 };
    pts[pip] = { x: wrist.x + dir.x * palmLen * 1.12 + perp.x * side * palmLen * 0.25, y: wrist.y + dir.y * palmLen * 1.12 + perp.y * side * palmLen * 0.25 };
    pts[dip] = { x: wrist.x + dir.x * palmLen * 0.8 + perp.x * side * palmLen * 0.25, y: wrist.y + dir.y * palmLen * 0.8 + perp.y * side * palmLen * 0.25 };
    pts[tip] = { x: wrist.x + dir.x * palmLen * 0.65 + perp.x * side * palmLen * 0.25, y: wrist.y + dir.y * palmLen * 0.65 + perp.y * side * palmLen * 0.25 };
  };
  makeCurled(9, 10, 11, 12, -0.05);
  makeCurled(13, 14, 15, 16, -0.5);
  makeCurled(17, 18, 19, 20, -0.95);
  return pts;
}

function makeOpenHand(wrist: Point2D = { x: 0.5, y: 0.65 }, palmLen = 0.14): Point2D[] {
  const pts = makeKnobHand(-Math.PI / 2, wrist, palmLen);
  // Extend middle finger too so it's no longer knob pose
  pts[10] = { x: wrist.x, y: wrist.y - palmLen * 1.4 };
  pts[12] = { x: wrist.x, y: wrist.y - palmLen * 2.2 };
  return pts;
}

// 1. Angle wrapping across ±π
assert.ok(Math.abs(normalizeAngleDelta(-6.2) - (Math.PI * 2 - 6.2)) < 1e-6, '+π -> -π wrap');
assert.ok(Math.abs(normalizeAngleDelta(6.2) - (6.2 - Math.PI * 2)) < 1e-6, '-π -> +π wrap');
assert.equal(normalizeAngleDelta(0.25), 0.25, 'normal positive delta');
assert.equal(normalizeAngleDelta(-0.25), -0.25, 'normal negative delta');

// 2. Rotation-invariant pose detection
assert.equal(isIndexKnobPose(makeKnobHand(-Math.PI / 2)), true, 'vertical knob pose');
assert.equal(isIndexKnobPose(makeKnobHand(Math.PI)), true, 'sideways knob pose at ±π');
assert.equal(isIndexKnobPose(makeOpenHand()), false, 'open hand rejected');

// 3. Default mode is relaxed and sensitivity order relaxed > standard > precise
assert.equal(DEFAULT_ROTATION_MODE, 'relaxed', 'default mode is relaxed');
assert.ok(ROTATION_MODES.relaxed.sensitivity > ROTATION_MODES.standard.sensitivity);
assert.ok(ROTATION_MODES.standard.sensitivity > ROTATION_MODES.precise.sensitivity);

// 4. Entry debounce + small twist feedback + no full-circle requirement
{
  const ctrl = new IndexKnobController('relaxed');
  const r1 = ctrl.update({ hands: [makeKnobHand(-1.5)], timestampMs: 0 });
  assert.equal(r1.active, false, 'first frame debounced');
  assert.equal(r1.deltaRotation, 0);

  const r2 = ctrl.update({ hands: [makeKnobHand(-1.5)], timestampMs: 45 });
  assert.equal(r2.active, true, 'locks on second frame');
  assert.equal(r2.reanchored, true);
  assert.equal(r2.deltaRotation, 0);

  const r3 = ctrl.update({ hands: [makeKnobHand(-1.35)], timestampMs: 90 });
  assert.ok(r3.deltaRotation > 0, 'small positive wrist turn immediately rotates tree');
  const r4 = ctrl.update({ hands: [makeKnobHand(-1.55)], timestampMs: 135 });
  assert.ok(r4.deltaRotation < 0, 'reverse wrist turn immediately rotates tree backward');
}

// 5. Crossing ±π produces smooth small delta without jump
{
  const ctrl = new IndexKnobController('relaxed');
  ctrl.update({ hands: [makeKnobHand(3.10)], timestampMs: 0 });
  ctrl.update({ hands: [makeKnobHand(3.10)], timestampMs: 45 });
  const cross = ctrl.update({ hands: [makeKnobHand(-3.08)], timestampMs: 90 });
  assert.ok(cross.deltaRotation > 0 && cross.deltaRotation < 0.25, `smooth ±π crossing, got ${cross.deltaRotation}`);
}

// 6. Static tracking jitter inside deadzone produces ZERO drift
{
  const ctrl = new IndexKnobController('relaxed');
  ctrl.update({ hands: [makeKnobHand(-1.5)], timestampMs: 0 });
  ctrl.update({ hands: [makeKnobHand(-1.5)], timestampMs: 45 });
  for (let i = 1; i <= 10; i++) {
    const jitter = (i % 2 === 0 ? 1 : -1) * 0.015; // inside 0.022 deadzone
    const res = ctrl.update({ hands: [makeKnobHand(-1.5 + jitter)], timestampMs: 45 + i * 45 });
    assert.equal(res.deltaRotation, 0, `jitter frame ${i} must produce zero rotation`);
  }
}

// 7. Slow deliberate turn accumulates past sticky deadzone anchor
{
  const ctrl = new IndexKnobController('standard');
  ctrl.update({ hands: [makeKnobHand(-1.5)], timestampMs: 0 });
  ctrl.update({ hands: [makeKnobHand(-1.5)], timestampMs: 45 });
  let moved = false;
  for (let i = 1; i <= 6; i++) {
    const res = ctrl.update({ hands: [makeKnobHand(-1.5 + i * 0.012)], timestampMs: 45 + i * 45 });
    if (res.deltaRotation > 0) moved = true;
  }
  assert.equal(moved, true, 'slow steady turn accumulates past sticky deadzone');
}

// 8. Tracking interruption (>220ms gap) re-anchors without jump
{
  const ctrl = new IndexKnobController('relaxed');
  ctrl.update({ hands: [makeKnobHand(-1.5)], timestampMs: 0 });
  ctrl.update({ hands: [makeKnobHand(-1.5)], timestampMs: 45 });
  // Huge gap + completely different angle
  const afterGap = ctrl.update({ hands: [makeKnobHand(0.5)], timestampMs: 450 });
  assert.equal(afterGap.deltaRotation, 0, 'no jump after tracking interruption');
  assert.equal(afterGap.reanchored, true, 'must re-anchor after gap');
}

// 9. Second hand enters frame naturally -> priority stays on active knob hand; hand switch re-anchors
{
  const ctrl = new IndexKnobController('relaxed');
  const rightHand = makeKnobHand(-1.5, { x: 0.72, y: 0.65 });
  const leftOpen = makeOpenHand({ x: 0.25, y: 0.65 });
  ctrl.update({ hands: [rightHand], handednessLabels: ['Right'], timestampMs: 0 });
  ctrl.update({ hands: [rightHand], handednessLabels: ['Right'], timestampMs: 45 });

  // Second open hand enters at index 0
  const keepLocked = ctrl.update({
    hands: [leftOpen, rightHand],
    handednessLabels: ['Left', 'Right'],
    timestampMs: 90,
  });
  assert.equal(keepLocked.activeHandIndex, 1, 'keeps tracking the knob hand even when another hand enters');

  // Active hand drops out; left hand starts knob pose at totally different angle -> re-anchors with 0 jump
  const leftKnob = makeKnobHand(0.4, { x: 0.25, y: 0.65 });
  const switched = ctrl.update({
    hands: [leftKnob],
    handednessLabels: ['Left'],
    timestampMs: 135,
  });
  assert.equal(switched.reanchored, true, 'switching hands must re-anchor');
  assert.equal(switched.deltaRotation, 0, 'switching hands must not jump');
}

// 10. Extreme single-frame glitch jump rejected & re-anchored
{
  const ctrl = new IndexKnobController('relaxed');
  ctrl.update({ hands: [makeKnobHand(-1.5)], timestampMs: 0 });
  ctrl.update({ hands: [makeKnobHand(-1.5)], timestampMs: 45 });
  const glitch = ctrl.update({ hands: [makeKnobHand(0.2)], timestampMs: 90 });
  assert.equal(glitch.reanchored, true, 'glitch jump re-anchors');
  assert.equal(glitch.deltaRotation, 0, 'glitch jump produces zero rotation');
}

console.log('All IndexKnobController tests passed (10/10)!');
