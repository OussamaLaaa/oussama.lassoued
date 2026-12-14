export function clamp(val: number, min = 0, max = 1): number {
  return Math.min(max, Math.max(min, val));
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

export function lerp(a: number, b: number, t: number): number {
  if (t <= 0) return a;
  if (t >= 1) return b;
  return a + (b - a) * t;
}

export const JACK_EYE_ORIGIN = {
  xPct: 62.94,
  yPct: 47.01,
} as const;

export interface EyeZoomState {
  scale: number;
  translateX: number;
  translateY: number;
  chromeOpacity: number;
  headingSplitPx: number;
  pupilGlowOpacity: number;
  portalRevealOpacity: number;
  overlayOpacity: number;
}

export function computeEyeZoomState(
  progress: number,
  dxToCenter: number,
  dyToCenter: number
): EyeZoomState {
  const p = clamp(progress, 0, 1);
  const zoomT = smoothstep(0.02, 0.78, p);
  const centerShift = smoothstep(0.02, 0.52, p);
  const scale = Math.pow(36, zoomT);

  const chromeFade = 1 - smoothstep(0.02, 0.24, p);
  const headingSplitPx = smoothstep(0.02, 0.34, p) * 180;

  const pupilGlowOpacity = smoothstep(0.36, 0.72, p);
  const portalRevealOpacity = smoothstep(0.56, 0.88, p);
  const overlayOpacity = 1 - smoothstep(0.84, 1.0, p);

  return {
    scale,
    translateX: dxToCenter * centerShift || 0,
    translateY: dyToCenter * centerShift || 0,
    chromeOpacity: chromeFade,
    headingSplitPx,
    pupilGlowOpacity,
    portalRevealOpacity,
    overlayOpacity,
  };
}

export type CrtScreenMode = 'load' | 'logo' | 'coin';

export interface PcScrollState {
  rotY: number;
  rotX: number;
  y: number;
  scale: number;
  floppyProgress: number;
  coinProgress: number;
  screenMode: CrtScreenMode;
}

interface PcKeyframe {
  p: number;
  rotY: number;
  rotX: number;
  y: number;
  scale: number;
}

const PC_KEYFRAMES: readonly PcKeyframe[] = [
  { p: 0, rotY: -0.78, rotX: 0.16, y: 0, scale: 0.94 },
  { p: 1, rotY: -0.55, rotX: 0.2, y: 0, scale: 1.0 },
  { p: 2, rotY: 0.38, rotX: 0.12, y: 0, scale: 1.0 },
  { p: 3, rotY: -0.22, rotX: 0.42, y: -0.02, scale: 1.0 },
  { p: 4.6, rotY: -1.05, rotX: 0.18, y: 0.2, scale: 0.96 },
];

export function samplePcKeyframe(pRaw: number): PcScrollState {
  const p = clamp(pRaw, 0, 4.6);

  let k0 = PC_KEYFRAMES[0];
  let k1 = PC_KEYFRAMES[PC_KEYFRAMES.length - 1];
  for (let i = 0; i < PC_KEYFRAMES.length - 1; i++) {
    if (p >= PC_KEYFRAMES[i].p && p <= PC_KEYFRAMES[i + 1].p) {
      k0 = PC_KEYFRAMES[i];
      k1 = PC_KEYFRAMES[i + 1];
      break;
    }
  }

  const t = k1.p === k0.p ? 0 : smoothstep(k0.p, k1.p, p);
  const rotY = lerp(k0.rotY, k1.rotY, t);
  const rotX = lerp(k0.rotX, k1.rotX, t);
  const y = lerp(k0.y, k1.y, t);
  const scale = lerp(k0.scale, k1.scale, t);

  let floppyProgress = 0;
  if (p > 0.55 && p <= 1.0) {
    floppyProgress = 0.5 * clamp((p - 0.55) / (1.0 - 0.55));
  } else if (p > 1.0) {
    floppyProgress = 0.5 + 0.5 * clamp((p - 1.0) / (1.6 - 1.0));
  }

  const coinProgress = p <= 2.35 ? 0 : clamp((p - 2.35) / (3.0 - 2.35));

  let screenMode: CrtScreenMode = 'load';
  if (p >= 2.6) {
    screenMode = 'coin';
  } else if (p >= 1.55) {
    screenMode = 'logo';
  }

  return {
    rotY,
    rotX,
    y,
    scale,
    floppyProgress,
    coinProgress,
    screenMode,
  };
}

export function computeFloppyTransform(f: number, timeSec: number) {
  const h = 1 - clamp(2 * f);
  const ins = clamp(2 * (f - 0.5));
  return {
    x: 0.205,
    y: 0.054 + 0.13 * h + 0.008 * Math.sin(2 * timeSec) * h,
    z: 0.43 + 0.058 + 0.16 * h - 0.136 * ins,
    rotX: 0.55 * h,
    rotY: -0.35 * h,
    rotZ: 0.12 * h,
    visible: f < 0.99,
  };
}

export function computeCoinTransform(c: number, topY: number) {
  const dropProgress = clamp(c);
  const yDrop = lerp(0.3, -0.02, dropProgress * dropProgress);
  return {
    x: -0.02,
    y: topY + yDrop,
    z: -0.12,
    rotY: 6 * (1 - dropProgress),
    visible: c > 0.01 && c < 0.99,
  };
}

export function computeCarouselCellTransform(
  offsetX: number,
  viewportWidth: number
): { scale: number; rotateY: number } {
  const w = Math.max(320, viewportWidth);
  const ratio = clamp(offsetX / w, -1, 1);
  const scale = 1 - 0.5 * Math.abs(ratio);
  const rotateY = ratio * 45;
  return { scale, rotateY };
}

export function computeMobilePanelTrackOffset(p: number): number {
  const raw = p - 1;
  if (raw <= 0) return 0;
  if (raw >= 3) return 3;
  const seg = Math.floor(raw);
  const frac = raw - seg;
  const holdStep = smoothstep(0, 1, clamp((frac - 0.18) / 0.64));
  return clamp(seg + holdStep, 0, 3);
}

export interface CoverRectPlacement {
  left: number;
  top: number;
  width: number;
  height: number;
  fontSize: number;
  scale: number;
}

export function computeCoverRectPlacement(
  viewportWidth: number,
  viewportHeight: number,
  mediaWidth = 1920,
  mediaHeight = 1080,
  rect = { x: 790, y: 368, w: 365, h: 260 }
): CoverRectPlacement {
  const vw = Math.max(1, viewportWidth);
  const vh = Math.max(1, viewportHeight);
  const scale = Math.max(vw / mediaWidth, vh / mediaHeight);
  const ox = (vw - mediaWidth * scale) / 2;
  const oy = (vh - mediaHeight * scale) / 2;

  return {
    left: ox + (rect.x + 30) * scale,
    top: oy + (rect.y + 40) * scale,
    width: (rect.w - 40) * scale,
    height: (rect.h - 40) * scale,
    fontSize: Math.max(7, 19 * scale),
    scale,
  };
}

export interface WorkshopHeroScrollState {
  zoomScale: number;
  lineShiftPct: number;
  chromeOpacity: number;
  bootOpacity: number;
  stillOpacity: number;
  overlayOpacity: number;
}

export function computeWorkshopHeroState(progress: number): WorkshopHeroScrollState {
  const p = clamp(progress, 0, 1);
  const zoomT = smoothstep(0.08, 0.78, p);
  const zoomScale = 1 + 2.2 * zoomT;
  const lineShiftPct = smoothstep(0.05, 0.56, p) * 100;
  const chromeOpacity = 1 - smoothstep(0.05, 0.42, p);
  const bootOpacity = 1 - smoothstep(0.08, 0.36, p);
  const stillOpacity = smoothstep(0.46, 0.78, p);
  const overlayOpacity = 1 - smoothstep(0.8, 1.0, p);

  return {
    zoomScale,
    lineShiftPct,
    chromeOpacity,
    bootOpacity,
    stillOpacity,
    overlayOpacity,
  };
}
