import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeCarouselCellTransform,
  computeCoinTransform,
  computeCoverRectPlacement,
  computeEyeZoomState,
  computeFloppyTransform,
  computeMobilePanelTrackOffset,
  computeWorkshopHeroState,
  samplePcKeyframe,
} from './phosphorMath.ts';

test('eye zoom state centers on the pupil and opens the phosphor portal', () => {
  const rest = computeEyeZoomState(0, 120, -240);
  assert.equal(rest.scale, 1);
  assert.equal(rest.translateX, 0);
  assert.equal(rest.translateY, 0);
  assert.equal(rest.chromeOpacity, 1);
  assert.equal(rest.overlayOpacity, 1);

  const mid = computeEyeZoomState(0.6, 120, -240);
  assert.ok(mid.scale > 10);
  assert.equal(mid.translateX, 120);
  assert.equal(mid.translateY, -240);
  assert.equal(mid.chromeOpacity, 0);
  assert.ok(mid.pupilGlowOpacity > 0.5);

  const end = computeEyeZoomState(1, 120, -240);
  assert.equal(end.scale, 36);
  assert.equal(end.portalRevealOpacity, 1);
  assert.equal(end.overlayOpacity, 0);
});

test('PC scroll keyframes match P=0, 1, 2, 3, and 4.6 specifications', () => {
  const k0 = samplePcKeyframe(0);
  assert.equal(k0.rotY, -0.78);
  assert.equal(k0.floppyProgress, 0);
  assert.equal(k0.screenMode, 'load');

  const k1 = samplePcKeyframe(1);
  assert.equal(k1.rotY, -0.55);
  assert.equal(k1.floppyProgress, 0.5);
  assert.equal(k1.screenMode, 'load');

  const k2 = samplePcKeyframe(2);
  assert.equal(k2.rotY, 0.38);
  assert.equal(k2.floppyProgress, 1);
  assert.equal(k2.screenMode, 'logo');

  const k3 = samplePcKeyframe(3);
  assert.equal(k3.rotY, -0.22);
  assert.equal(k3.rotX, 0.42);
  assert.equal(k3.coinProgress, 1);
  assert.equal(k3.screenMode, 'coin');
});

test('floppy disk and coin paths progress smoothly into their slots', () => {
  const fStart = computeFloppyTransform(0, 0);
  const fMid = computeFloppyTransform(0.5, 0);
  const fEnd = computeFloppyTransform(1, 0);
  assert.ok(fStart.y > fMid.y);
  assert.ok(fMid.z > fEnd.z);
  assert.equal(fStart.visible, true);
  assert.equal(fEnd.visible, false);

  const cMid = computeCoinTransform(0.5, 0.59);
  assert.equal(cMid.visible, true);
  assert.ok(cMid.rotY > 0);
  assert.equal(computeCoinTransform(0, 0.59).visible, false);
});

test('carousel 3D transformer matches [-W, 0, W] scale and rotateY curves', () => {
  const center = computeCarouselCellTransform(0, 1200);
  assert.equal(center.scale, 1);
  assert.equal(center.rotateY, 0);

  const right = computeCarouselCellTransform(1200, 1200);
  assert.equal(right.scale, 0.5);
  assert.equal(right.rotateY, 45);

  const left = computeCarouselCellTransform(-1200, 1200);
  assert.equal(left.scale, 0.5);
  assert.equal(left.rotateY, -45);
});

test('mobile bottom panel track holds on each panel between 0.18 and 0.82', () => {
  assert.equal(computeMobilePanelTrackOffset(1.05), 0);
  assert.equal(computeMobilePanelTrackOffset(1.5), 0.5);
  assert.equal(computeMobilePanelTrackOffset(2.1), 1);
  assert.equal(computeMobilePanelTrackOffset(4.5), 3);
});

test('cover rect placement pins CRT boot terminal across desktop and mobile viewports', () => {
  const desktop = computeCoverRectPlacement(1440, 900);
  assert.ok(desktop.scale >= 1440 / 1920);
  assert.ok(desktop.left > 0);
  assert.ok(desktop.top > 0);
  assert.ok(desktop.fontSize >= 7);

  const mobile = computeCoverRectPlacement(390, 844);
  assert.ok(mobile.fontSize >= 7);
  assert.ok(mobile.width > 0 && mobile.height > 0);
});

test('workshop hero scroll state splits headlines and reveals phosphor still cleanly', () => {
  const rest = computeWorkshopHeroState(0);
  assert.equal(rest.zoomScale, 1);
  assert.equal(rest.lineShiftPct, 0);
  assert.equal(rest.chromeOpacity, 1);
  assert.equal(rest.overlayOpacity, 1);

  const mid = computeWorkshopHeroState(0.6);
  assert.ok(mid.zoomScale > 2);
  assert.equal(mid.lineShiftPct, 100);
  assert.equal(mid.chromeOpacity, 0);
  assert.ok(mid.stillOpacity > 0.3);

  const end = computeWorkshopHeroState(1);
  assert.equal(end.stillOpacity, 1);
  assert.equal(end.overlayOpacity, 0);
});
