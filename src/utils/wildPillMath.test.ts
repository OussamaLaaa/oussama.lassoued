import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeAboutToWildStageState,
  computeWildPillSizing,
  WILD_LOCK_PROGRESS,
} from './wildPillMath';

test('pinned Wild-to-Satinade stage transitions with camera dive scale', () => {
  const rest = computeAboutToWildStageState(0);
  assert.equal(rest.wildOpacity, 0);
  assert.equal(rest.wildTriggered, false);
  assert.equal(rest.diveProgress, 0);
  assert.equal(rest.worldStageScale, 1);
  assert.equal(rest.satinadeMount, true);
  assert.equal(rest.satinadeActive, false);

  const entering = computeAboutToWildStageState(0.06);
  assert.ok(entering.wildOpacity > 0 && entering.wildOpacity < 1);
  assert.equal(entering.wildTriggered, false);
  assert.equal(entering.diveProgress, 0);

  const wildLock = computeAboutToWildStageState(WILD_LOCK_PROGRESS);
  assert.equal(wildLock.wildOpacity, 1);
  assert.equal(wildLock.wildTriggered, true);
  assert.equal(wildLock.diveProgress, 0);
  assert.equal(wildLock.worldStageScale, 1);
  assert.equal(wildLock.satinadeActive, false);

  const earlyDive = computeAboutToWildStageState(0.5);
  assert.ok(earlyDive.diveProgress > 0.3 && earlyDive.diveProgress < 0.6);
  assert.ok(earlyDive.worldStageScale > 1.15 && earlyDive.worldStageScale < 1.5);
  assert.ok(earlyDive.wildWordsOpacity > 0.25);
  assert.equal(earlyDive.portalUnclipProgress, 0);

  const lateDive = computeAboutToWildStageState(0.84);
  assert.ok(lateDive.portalUnclipProgress > 0.45);
  assert.ok(lateDive.worldStageScale > 2.2);
  assert.ok(lateDive.wildWordsOffsetPct > 18);

  const entered = computeAboutToWildStageState(0.96);
  assert.equal(entered.diveProgress, 1);
  assert.equal(entered.portalUnclipProgress, 1);
  assert.equal(entered.wildWordsOpacity, 0);
  assert.equal(entered.satinadeActive, true);
});

test('wild pill sizing computes exact desktop 2:1 stadium and mobile stacked proportions', () => {
  const desktop = computeWildPillSizing(1440, 900);
  assert.equal(desktop.isMobile, false);
  assert.ok(Math.abs(desktop.fsPx - 0.196 * 900) < 0.01);
  assert.ok(Math.abs(desktop.pillFinalWidthPx / desktop.pillFinalHeightPx - 2) < 0.01);
  assert.ok(desktop.videoMinWidthPx > desktop.pillFinalWidthPx);

  const mobile = computeWildPillSizing(390, 844);
  assert.equal(mobile.isMobile, true);
  assert.equal(mobile.pillFinalWidthPx, 350);
  assert.ok(Math.abs(mobile.pillFinalWidthPx / mobile.pillFinalHeightPx - 1.85) < 0.01);
});
