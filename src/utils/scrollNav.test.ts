import test from 'node:test';
import assert from 'node:assert/strict';
import { easeInOutCubic, interpolateScrollY } from './scrollNav';

test('easeInOutCubic respects boundaries and midpoint symmetry', () => {
  assert.equal(easeInOutCubic(-0.2), 0);
  assert.equal(easeInOutCubic(0), 0);
  assert.equal(easeInOutCubic(0.5), 0.5);
  assert.equal(easeInOutCubic(1), 1);
  assert.equal(easeInOutCubic(1.5), 1);
});

test('interpolateScrollY glides accurately both downward and upward', () => {
  assert.equal(interpolateScrollY(0, 2149, 0), 0);
  assert.equal(interpolateScrollY(0, 2149, 0.5), 1074.5);
  assert.equal(interpolateScrollY(0, 2149, 1), 2149);

  assert.equal(interpolateScrollY(2149, 0, 0), 2149);
  assert.equal(interpolateScrollY(2149, 0, 0.5), 1074.5);
  assert.equal(interpolateScrollY(2149, 0, 1), 0);
});
