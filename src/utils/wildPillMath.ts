import { clamp, smoothstep } from './phosphorMath';

export const WILD_LOCK_PROGRESS = 0.14;

export interface AboutToWildStageState {
  wildOpacity: number;
  wildTriggered: boolean;
  diveProgress: number;
  worldStageScale: number;
  portalUnclipProgress: number;
  wildWordsOpacity: number;
  wildWordsOffsetPct: number;
  satinadeMount: boolean;
  satinadeActive: boolean;
}

export function computeAboutToWildStageState(progress: number): AboutToWildStageState {
  const p = clamp(progress, 0, 1);

  const wildOpacity = smoothstep(0.02, 0.1, p);
  const wildTriggered = p >= 0.1;

  // Smart camera plunge into the small center pill (0.16 -> 0.94):
  // First 58% keeps the pill compact alongside WI/LD while the 3D gallery approaches inside;
  // final 42% passes cleanly through the pill opening into fullscreen.
  const diveProgress = smoothstep(0.16, 0.94, p);
  const approachT = smoothstep(0, 0.58, diveProgress);
  const enterT = smoothstep(0.58, 1, diveProgress);
  const worldStageScale = 1 + 0.32 * approachT + Math.pow(enterT, 1.55) * 2.85;
  const portalUnclipProgress = smoothstep(0.62, 1, diveProgress);
  const wildWordsOpacity = 1 - smoothstep(0.32, 0.72, diveProgress);
  const wildWordsOffsetPct = smoothstep(0.14, 0.78, diveProgress) * 26;

  // Mount Silk Room early so textures decode and WebGL shaders warm up before dive
  const satinadeMount = true;
  const satinadeActive = p >= 0.95;

  return {
    wildOpacity,
    wildTriggered,
    diveProgress,
    worldStageScale,
    portalUnclipProgress,
    wildWordsOpacity,
    wildWordsOffsetPct,
    satinadeMount,
    satinadeActive,
  };
}

export interface WildPillSizing {
  isMobile: boolean;
  fsPx: number;
  pillFinalWidthPx: number;
  pillFinalHeightPx: number;
  videoMinWidthPx: number;
  gapRestPx: number;
  gapMidPx: number;
  gapFinalPx: number;
}

export function computeWildPillSizing(
  viewportWidth: number,
  viewportHeight: number
): WildPillSizing {
  const vw = Math.max(320, viewportWidth);
  const vh = Math.max(320, viewportHeight);
  const isMobile = vw <= 720;

  if (isMobile) {
    const fsPx = Math.min(0.34 * vw, 0.165 * vh);
    const pillFinalWidthPx = Math.max(200, vw - 40);
    const pillFinalHeightPx = pillFinalWidthPx / 1.85;
    return {
      isMobile: true,
      fsPx,
      pillFinalWidthPx,
      pillFinalHeightPx,
      videoMinWidthPx: pillFinalWidthPx,
      gapRestPx: 0.03 * fsPx,
      gapMidPx: 0.065 * fsPx,
      gapFinalPx: 0.1 * fsPx,
    };
  }

  const fsPx = Math.min(0.196 * vh, 0.132 * vw);
  return {
    isMobile: false,
    fsPx,
    pillFinalWidthPx: 3.62 * fsPx,
    pillFinalHeightPx: 1.81 * fsPx,
    videoMinWidthPx: 4.2 * fsPx,
    gapRestPx: 0.026 * fsPx,
    gapMidPx: 0.05 * fsPx,
    gapFinalPx: 0.085 * fsPx,
  };
}
