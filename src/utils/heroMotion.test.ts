import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeBottomCenteredHeroLayout,
  computeBustCropRect,
  computeCoverPointViewportCoords,
  computeCrtEyeZoomState,
  computeCursorLookTarget,
  computeScrubTargetTime,
  findBracketingFrames,
  HERO_CENTER_POSE_EYE_POINT,
  HERO_CRT_EYE_MEDIA_POINT,
  SCRUB_SENSITIVITY,
  stepDampedRatio,
} from './heroMotion';

test('computeScrubTargetTime scales horizontal delta and clamps within video duration', () => {
  assert.equal(SCRUB_SENSITIVITY, 0.8);
  assert.equal(computeScrubTargetTime(1, 500, 1000, 10), 5);
  assert.equal(computeScrubTargetTime(8, 500, 1000, 10), 10);
  assert.equal(computeScrubTargetTime(1, -500, 1000, 10), 0);
  assert.equal(computeScrubTargetTime(2, 100, 1000, NaN), 0);
  assert.equal(computeScrubTargetTime(2, 100, 1000, 0), 0);
});

test('computeCoverPointViewportCoords projects right-eye target accurately across viewports', () => {
  const desktop = computeCoverPointViewportCoords(1440, 900, 1920, 1080, HERO_CRT_EYE_MEDIA_POINT);
  assert.ok(desktop.x > 900 && desktop.x < 1050);
  assert.ok(desktop.y > 320 && desktop.y < 410);

  const mobile = computeCoverPointViewportCoords(390, 844, 1920, 1080, HERO_CRT_EYE_MEDIA_POINT);
  assert.ok(mobile.x > 180 && mobile.x < 300);
  assert.ok(mobile.y > 300 && mobile.y < 390);
});

test('computeCrtEyeZoomState performs slow right-eye approach and white CRT bloom handoff', () => {
  const rest = computeCrtEyeZoomState(0, -240, 80);
  assert.equal(rest.scale, 1);
  assert.equal(rest.chromeOpacity, 1);
  assert.equal(rest.whiteBloomOpacity, 0);
  assert.equal(rest.overlayOpacity, 1);
  assert.equal(rest.hidden, false);

  const mid = computeCrtEyeZoomState(0.55, -240, 80);
  assert.ok(mid.scale > 5);
  assert.equal(mid.translateX, -240);
  assert.equal(mid.translateY, 80);
  assert.equal(mid.chromeOpacity, 0);

  const end = computeCrtEyeZoomState(1, -240, 80);
  assert.equal(end.scale, 34);
  assert.equal(end.whiteBloomOpacity, 1);
  assert.equal(end.overlayOpacity, 0);
  assert.equal(end.hidden, true);
});

test('computeBustCropRect centers TV-head bust cleanly inside 4K video bounds', () => {
  const crop = computeBustCropRect(3828, 2164, 0.86);
  assert.ok(crop.sx > 1700 && crop.sx + crop.sw <= 3828);
  assert.ok(crop.sy > 200 && crop.sy + crop.sh <= 2164);
  assert.ok(Math.abs(crop.sw / crop.sh - 0.86) < 0.01);
});

test('computeCursorLookTarget and stepDampedRatio move smoothly toward cursor X', () => {
  assert.equal(computeCursorLookTarget(0, 1440), 0);
  assert.equal(computeCursorLookTarget(720, 1440), 0.5);
  assert.equal(computeCursorLookTarget(1440, 1440), 1);

  const step1 = stepDampedRatio(0.5, 0.9, 0.016, 14);
  const step2 = stepDampedRatio(step1, 0.9, 0.016, 14);
  assert.ok(step1 > 0.5 && step1 < step2 && step2 < 0.9);
});

test('findBracketingFrames brackets available decoded indices for smooth alpha blending', () => {
  const available = [0, 12, 24, 36, 48];
  const mid = findBracketingFrames(0.375, available, 49);
  assert.deepEqual(mid, { lowIndex: 12, highIndex: 24, blendAlpha: 0.5 });

  const exact = findBracketingFrames(0.5, available, 49);
  assert.deepEqual(exact, { lowIndex: 24, highIndex: 24, blendAlpha: 0 });
});

test('computeBottomCenteredHeroLayout anchors desktop TV-head at right and keeps mobile centered', () => {
  const desktop = computeBottomCenteredHeroLayout(1440, 900, 1280, 724, HERO_CENTER_POSE_EYE_POINT);
  assert.ok(Math.abs(desktop.subjectDest.x + desktop.subjectDest.w / 2 - 1440 * 0.68) < 0.01);
  assert.ok(Math.abs(desktop.subjectDest.y + desktop.subjectDest.h - 900) < 0.01);
  assert.ok(desktop.subjectDest.h >= 900 * 0.85 && desktop.subjectDest.h <= 900 * 0.96);
  assert.ok(desktop.eyeViewportPt.x > 970 && desktop.eyeViewportPt.x < 1080);
  assert.ok(desktop.eyeViewportPt.y > desktop.subjectDest.y && desktop.eyeViewportPt.y < 520);

  const mobile = computeBottomCenteredHeroLayout(390, 844, 1280, 724, HERO_CENTER_POSE_EYE_POINT);
  assert.ok(Math.abs(mobile.subjectDest.x + mobile.subjectDest.w / 2 - 195) < 0.01);
  assert.ok(Math.abs(mobile.subjectDest.y + mobile.subjectDest.h - 844) < 0.01);
  assert.ok(mobile.subjectDest.h >= 844 * 0.65 && mobile.subjectDest.h <= 844 * 0.78);
});


