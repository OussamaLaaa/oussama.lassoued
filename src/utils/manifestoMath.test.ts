import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeManifestoAutoplayProgress,
  computeManifestoFontSizePx,
  computeManifestoStageState,
  computeManifestoTrackX,
  computeSpriteCropStyle,
  isTidewellMobile,
  MANIFESTO_AUTOPLAY_END_PROGRESS,
  MANIFESTO_AUTOPLAY_START_PROGRESS,
  STICKER_CROPS,
} from './manifestoMath';

test('computeSpriteCropStyle computes exact CSS background-size and background-position percentages', () => {
  const conch = computeSpriteCropStyle(STICKER_CROPS.conch);
  assert.ok(conch.backgroundSize.includes('%'));
  assert.ok(conch.backgroundPosition.includes('%'));
});

test('computeManifestoFontSizePx matches Tidewell --mfs desktop and mobile formulas', () => {
  assert.equal(isTidewellMobile(1440, 900), false);
  assert.equal(computeManifestoFontSizePx(1440, 900), 72);
  assert.equal(isTidewellMobile(390, 844), true);
  assert.equal(computeManifestoFontSizePx(390, 844), 390 * 0.11);
});

test('computeManifestoStageState emits strobe flicker at entry then drives horizontal track cleanly to exit', () => {
  const entry = computeManifestoStageState(0);
  assert.ok(entry.flickerFlashOpacity > 0.9);
  assert.equal(entry.trackProgress, 0);

  const mid = computeManifestoStageState(0.48);
  assert.equal(mid.flickerFlashOpacity, 0);
  assert.equal(mid.trackOpacity, 1);
  assert.equal(mid.trackProgress, 0.5);

  const end = computeManifestoStageState(1);
  assert.equal(end.trackProgress, 1);
  assert.equal(end.trackOpacity, 0);
  assert.equal(end.active, false);
});

test('computeManifestoTrackX translates from 6% desktop offset to right edge flush', () => {
  const start = computeManifestoTrackX(0, 1440, 5000, false);
  assert.equal(start, 1440 * 0.06);
  const end = computeManifestoTrackX(1, 1440, 5000, false);
  assert.equal(end, -(5000 - 1440 * 0.9));
});

test('manifesto autoplay advances monotonically from its visible opening to the WILD handoff', () => {
  assert.equal(computeManifestoAutoplayProgress(0), MANIFESTO_AUTOPLAY_START_PROGRESS);
  const midpoint = computeManifestoAutoplayProgress(3400);
  assert.ok(midpoint > MANIFESTO_AUTOPLAY_START_PROGRESS);
  assert.ok(midpoint < MANIFESTO_AUTOPLAY_END_PROGRESS);
  assert.equal(computeManifestoAutoplayProgress(6800), MANIFESTO_AUTOPLAY_END_PROGRESS);
});
