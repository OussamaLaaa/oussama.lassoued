import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeCardTargetScale,
  computeCardTopOffset,
  computeCharOpacityRange,
  computeMagnetOffset,
  computeMarqueeOffset,
  computeMarqueeRowTransforms,
} from './scrollMath';

test('marquee scroll offset and row transforms match specification', () => {
  const offset = computeMarqueeOffset(1000, 900, 900);
  assert.equal(offset, 300);

  const transforms = computeMarqueeRowTransforms(offset);
  assert.equal(transforms.row1X, 100);
  assert.equal(transforms.row2X, -100);
});

test('magnetic hover activates inside padding and divides delta by strength', () => {
  const rect = { left: 400, top: 200, width: 200, height: 200 };
  const inside = computeMagnetOffset(560, 330, rect, 150, 3);
  assert.equal(inside.active, true);
  assert.equal(inside.x, 20);
  assert.equal(inside.y, 10);

  const outside = computeMagnetOffset(900, 900, rect, 150, 3);
  assert.deepEqual(outside, { active: false, x: 0, y: 0 });
});

test('sticky project card targetScale and topOffset match specification', () => {
  assert.ok(Math.abs(computeCardTargetScale(0, 3) - 0.94) < 1e-6);
  assert.ok(Math.abs(computeCardTargetScale(1, 3) - 0.97) < 1e-6);
  assert.ok(Math.abs(computeCardTargetScale(2, 3) - 1.0) < 1e-6);

  assert.equal(computeCardTopOffset(0), 0);
  assert.equal(computeCardTopOffset(1), 28);
  assert.equal(computeCardTopOffset(2), 56);
});

test('character opacity ranges partition [0, 1] monotonically', () => {
  const [s0, e0] = computeCharOpacityRange(0, 10);
  const [s9, e9] = computeCharOpacityRange(9, 10);
  assert.equal(s0, 0);
  assert.ok(Math.abs(e0 - 0.1) < 1e-6);
  assert.ok(Math.abs(s9 - 0.9) < 1e-6);
  assert.ok(Math.abs(e9 - 1.0) < 1e-6);
});
