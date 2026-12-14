import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeCameraVectors,
  computeDiveCameraPose,
  computeDomCropStyle,
  computeFocusPose,
  computeSheetCellCrop,
  computeSlotSnapAngle,
  computeWalkOffset,
  computeWalkPose,
  computeWebGLCrop,
  PRINT_ART_HEIGHT,
  PRINT_ART_WIDTH,
  PRINT_CENTER_Y,
  PRINT_HEIGHT,
  PRINT_WIDTH,
  ROOM_INNER_RADIUS,
  ROOM_OUTER_RADIUS,
  WALK_STEP_RAD,
  wrapShortAngle,
} from './satinadeMath';
import { SATINADE_PRINTS } from '../data/satinadeData';

test('portrait Haunted Hall wall print dimensions match 1.36m x (1.36 * 763 / 567)m', () => {
  assert.equal(PRINT_WIDTH, 1.36);
  assert.ok(Math.abs(PRINT_HEIGHT - (1.36 * 763) / 567) < 1e-6);
  assert.equal(PRINT_ART_WIDTH, PRINT_WIDTH);
  assert.equal(PRINT_ART_HEIGHT, PRINT_HEIGHT);
});

test('sheet crop insets 6px gutters per Haunted Hall grid cell and computes WebGL flipped UVs', () => {
  const c0 = computeSheetCellCrop(0); // col 0 (0-576), row 0 (0-767)
  assert.deepEqual(c0, { x: 6, y: 6, w: 564, h: 755 });

  const c4 = computeSheetCellCrop(4); // col 1 (588-1159), row 1 (778-1536)
  assert.deepEqual(c4, { x: 594, y: 784, w: 559, h: 746 });

  const c8 = computeSheetCellCrop(8); // col 2 (1169-1743), row 2 (1546-2335)
  assert.deepEqual(c8, { x: 1175, y: 1552, w: 562, h: 777 });

  const uv0 = computeWebGLCrop(0);
  assert.ok(Math.abs(uv0.repeatX - 564 / 1744) < 1e-6);
  assert.ok(Math.abs(uv0.repeatY - 755 / 2336) < 1e-6);
  assert.ok(Math.abs(uv0.offsetX - 6 / 1744) < 1e-6);
  assert.ok(Math.abs(uv0.offsetY - (1 - (6 + 755) / 2336)) < 1e-6);

  const dom = computeDomCropStyle(0, 168, 224);
  assert.equal(dom.backgroundRepeat, 'no-repeat');
  assert.ok(dom.backgroundSize.includes('px '));
  assert.ok(dom.backgroundPosition.includes('-'));
});

test('Lanterns catalog includes all 9 Haunted Hall prints with Victorian candlelit descriptions', () => {
  assert.equal(SATINADE_PRINTS.length, 9);
  assert.equal(SATINADE_PRINTS[0].title, 'Lantern Ghost');
  assert.equal(SATINADE_PRINTS[0].artist, 'Edmund Greyle');
  assert.equal(SATINADE_PRINTS[0].price, 60);
  assert.equal(SATINADE_PRINTS[8].title, 'Last Waltz');
  assert.ok(
    SATINADE_PRINTS.every((p) =>
      p.description.endsWith(', painted in soft candlelit Victorian tones. Printed on archival paper with a soft matte finish.')
    )
  );
});

test('camera walk, dive, and focus poses match outer/inner wall specifications', () => {
  const dDesktop = computeWalkOffset(false);
  assert.equal(dDesktop, 0.14);

  const dPortrait = computeWalkOffset(true);
  assert.ok(Math.abs(dPortrait - (0.14 + 0.9 * WALK_STEP_RAD)) < 1e-6);

  const diveStart = computeDiveCameraPose(dDesktop, 0, false);
  const diveEnd = computeDiveCameraPose(dDesktop, 1, false);
  assert.ok(diveStart.th > diveEnd.th);
  assert.ok(Math.abs(diveEnd.th - (dDesktop + 0.14)) < 1e-6);

  const walk = computeWalkPose(0.14, false);
  assert.equal(walk.r, 15.6);
  assert.equal(walk.yaw, -0.3);

  const outerFocus = computeFocusPose(0, 'outer', false);
  assert.ok(Math.abs(outerFocus.r - (ROOM_OUTER_RADIUS - 4.26)) < 1e-6);
  assert.ok(Math.abs(outerFocus.yaw - Math.PI / 2) < 1e-6);
  assert.ok(Math.abs(outerFocus.y - (PRINT_CENTER_Y - 0.52)) < 1e-6);

  const innerFocus = computeFocusPose(0, 'inner', false);
  assert.ok(Math.abs(innerFocus.r - (ROOM_INNER_RADIUS + 4.26)) < 1e-6);
  assert.ok(Math.abs(innerFocus.yaw + Math.PI / 2) < 1e-6);

  const vecs = computeCameraVectors(outerFocus);
  assert.ok(vecs.lookX > vecs.posX);
  assert.ok(Math.abs(vecs.lookZ - vecs.posZ) < 1e-6);
});

test('short-angle wrapping and slot snapping stay within +/-PI and align to corridor grid', () => {
  const wrapped = wrapShortAngle(Math.PI * 1.9, 0);
  assert.ok(Math.abs(wrapped + Math.PI * 0.1) < 1e-6);

  const d = 0.14;
  const next = computeSlotSnapAngle(d, 1, d);
  assert.ok(Math.abs(next - (d - WALK_STEP_RAD)) < 1e-6);

  const prev = computeSlotSnapAngle(d, -1, d);
  assert.ok(Math.abs(prev - (d + WALK_STEP_RAD)) < 1e-6);
});
