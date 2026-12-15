import { clamp, lerp, smoothstep } from './phosphorMath';

export const MANIFESTO_AUTOPLAY_START_PROGRESS = 0.14;
export const MANIFESTO_AUTOPLAY_END_PROGRESS = 0.988;
export const MANIFESTO_AUTOPLAY_DURATION_MS = 6800;

export const TIDEWELL_STICKER_SHEET_URL =
  'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261118_061547_979f8673-f904-4102-90a0-6458bce33bc8.png&w=700&q=85';

export const STICKER_CROPS = {
  conch: [0.109, 0.121, 0.43, 0.422] as const,
  pearl: [0.625, 0.152, 0.863, 0.395] as const,
  capsule: [0.094, 0.656, 0.418, 0.793] as const,
} as const;

export function computeSpriteCropStyle(
  box: readonly [number, number, number, number]
): {
  backgroundSize: string;
  backgroundPosition: string;
} {
  const [x0, y0, x1, y1] = box;
  const dx = x1 - x0;
  const dy = y1 - y0;
  const sizeX = (100 / dx).toFixed(4);
  const sizeY = (100 / dy).toFixed(4);
  const posX = dx >= 1 ? '0.0000' : ((x0 / (1 - dx)) * 100).toFixed(4);
  const posY = dy >= 1 ? '0.0000' : ((y0 / (1 - dy)) * 100).toFixed(4);

  return {
    backgroundSize: `${sizeX}% ${sizeY}%`,
    backgroundPosition: `${posX}% ${posY}%`,
  };
}

export function isTidewellMobile(width: number, height: number): boolean {
  return width < 820 && width < height * 1.1;
}

export function computeManifestoFontSizePx(width: number, height: number): number {
  const w = Math.max(320, width);
  const h = Math.max(320, height);
  return isTidewellMobile(w, h)
    ? Math.min(w * 0.11, h * 0.075)
    : Math.min(w * 0.05, h * 0.1);
}

export interface ManifestoStageState {
  flickerFlashOpacity: number;
  flickerJitterPx: number;
  trackProgress: number;
  trackOpacity: number;
  active: boolean;
}

/**
 * Pure scroll state for the post-eye flicker strobe glitch ("Glitch وميض")
 * followed by the horizontal Tidewell manifesto scroll & clean fade-out before WILD.
 */
export function computeManifestoStageState(progress: number): ManifestoStageState {
  const p = clamp(progress, 0, 1);

  // Flicker / strobe glitch flash right as camera finishes entering white eye (0.00 -> 0.085)
  let flickerFlashOpacity = 0;
  let flickerJitterPx = 0;
  if (p < 0.085) {
    const t = clamp(p / 0.085, 0, 1);
    const decay = Math.pow(1 - t, 1.25);
    // Crisp high-contrast strobe pulses (white-amber flash pulses, zero geometric bar shapes)
    const strobe = Math.pow(0.5 + 0.5 * Math.cos(t * Math.PI * 9), 2.4);
    flickerFlashOpacity = clamp(decay * (0.06 + 0.94 * strobe), 0, 1);
    flickerJitterPx = Math.sin(t * Math.PI * 14) * decay * 3.5;
  }

  // Smooth horizontal track progression (0.06 -> 0.90)
  const trackProgress = clamp((p - 0.06) / 0.84, 0, 1);

  const fadeIn = smoothstep(0.04, 0.095, p);
  const fadeOut = 1 - smoothstep(0.91, 0.985, p);
  const trackOpacity = fadeIn * fadeOut;

  return {
    flickerFlashOpacity,
    flickerJitterPx,
    trackProgress,
    trackOpacity,
    active: p >= 0.02 && p <= 0.99,
  };
}

export function computeManifestoTrackX(
  trackProgress: number,
  viewportWidth: number,
  trackWidth: number,
  isMobile: boolean
): number {
  const t = clamp(trackProgress, 0, 1);
  const startX = viewportWidth * (isMobile ? 0.08 : 0.06);
  const endX = -Math.max(0, trackWidth - viewportWidth * 0.9);
  return lerp(startX, endX, t);
}

export function computeManifestoAutoplayProgress(
  elapsedMs: number,
  durationMs = MANIFESTO_AUTOPLAY_DURATION_MS
): number {
  const t = durationMs > 0 ? clamp(elapsedMs / durationMs, 0, 1) : 1;
  const eased = 0.5 - Math.cos(Math.PI * t) * 0.5;
  return lerp(
    MANIFESTO_AUTOPLAY_START_PROGRESS,
    MANIFESTO_AUTOPLAY_END_PROGRESS,
    eased
  );
}
