export const SCRUB_SENSITIVITY = 0.8;

/**
 * Normalized coordinates inside the hero video frame for the glowing right eye
 * of the CRT-head figure (when rendered with object-fit: cover; object-position: 70% 50%).
 */
export const HERO_CRT_EYE_MEDIA_POINT = {
  x: 0.664,
  y: 0.405,
} as const;

/**
 * Glowing right eye coordinates in the center-gaze pose (t = 0.5 * duration)
 * of the full 16:9 CRT-head video.
 */
export const HERO_CENTER_POSE_EYE_POINT = {
  x: 0.735,
  y: 0.376,
} as const;

export function clampTime(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.min(max, Math.max(min, val));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clampTime((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

export function computeScrubTargetTime(
  currentTarget: number,
  deltaX: number,
  viewportWidth: number,
  duration: number,
  sensitivity = SCRUB_SENSITIVITY
): number {
  if (!Number.isFinite(duration) || duration <= 0) return 0;
  if (!Number.isFinite(viewportWidth) || viewportWidth <= 0) {
    return clampTime(currentTarget, 0, duration);
  }
  const offset = (deltaX / viewportWidth) * sensitivity * duration;
  return clampTime(currentTarget + offset, 0, duration);
}

export function computeCoverPointViewportCoords(
  viewportWidth: number,
  viewportHeight: number,
  mediaWidth = 1920,
  mediaHeight = 1080,
  point: { readonly x: number; readonly y: number } = HERO_CRT_EYE_MEDIA_POINT,
  objectPositionX = 0.7,
  objectPositionY = 0.5
): { x: number; y: number } {
  const vw = Math.max(1, viewportWidth);
  const vh = Math.max(1, viewportHeight);
  const mw = Math.max(1, mediaWidth);
  const mh = Math.max(1, mediaHeight);

  const scale = Math.max(vw / mw, vh / mh);
  const renderedW = mw * scale;
  const renderedH = mh * scale;

  const ox = (vw - renderedW) * objectPositionX;
  const oy = (vh - renderedH) * objectPositionY;

  return {
    x: ox + point.x * renderedW,
    y: oy + point.y * renderedH,
  };
}

export interface CrtEyeZoomState {
  scale: number;
  translateX: number;
  translateY: number;
  chromeOpacity: number;
  chromeShiftPx: number;
  whiteBloomOpacity: number;
  overlayOpacity: number;
  hidden: boolean;
}

export function computeCrtEyeZoomState(
  progress: number,
  dxToCenter: number,
  dyToCenter: number
): CrtEyeZoomState {
  const p = clampTime(progress, 0, 1);

  // Fade Mainframe navbar & copy gracefully as camera starts moving in
  const chromeFade = 1 - smoothstep(0.02, 0.22, p);
  const chromeShiftPx = smoothstep(0.02, 0.28, p) * 28;

  // Slow, deliberate camera dive into the CRT-head figure's glowing right eye
  const zoomT = smoothstep(0.04, 0.84, p);
  const centerShift = smoothstep(0.04, 0.46, p);
  const scale = Math.pow(34, zoomT);

  // Pure white CRT bloom fills the screen inside the glowing eye
  const whiteBloomOpacity = smoothstep(0.52, 0.84, p);

  // Crossfade hero overlay out once screen is solidly filled with white CRT light
  const overlayOpacity = 1 - smoothstep(0.86, 1.0, p);

  return {
    scale,
    translateX: dxToCenter * centerShift || 0,
    translateY: dyToCenter * centerShift || 0,
    chromeOpacity: chromeFade,
    chromeShiftPx,
    whiteBloomOpacity,
    overlayOpacity,
    hidden: overlayOpacity < 0.03,
  };
}

/**
 * Normalized focal region in the 4K CRT-head source video (3828x2164)
 * centering the TV-head bust horizontally and framing head + upper blazer.
 */
export const HERO_BUST_SOURCE_CROP = {
  centerX: 0.692,
  centerY: 0.56,
  widthFraction: 0.4,
  heightFraction: 0.84,
} as const;

/**
 * Coordinates of the CRT man's glowing right eye inside the center-pose bust crop
 * (used as the transform-origin bullseye when scrolling down into the eye).
 */
export const HERO_BUST_EYE_POINT = {
  x: 0.607,
  y: 0.281,
} as const;

export interface SourceCropRect {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
}

export function computeBustCropRect(
  videoWidth: number,
  videoHeight: number,
  aspectRatio = 0.86
): SourceCropRect {
  const vw = Math.max(1, videoWidth);
  const vh = Math.max(1, videoHeight);
  const sh = Math.round(vh * HERO_BUST_SOURCE_CROP.heightFraction);
  const sw = Math.min(vw, Math.round(sh * aspectRatio));
  const cx = vw * HERO_BUST_SOURCE_CROP.centerX;
  const cy = vh * HERO_BUST_SOURCE_CROP.centerY;

  const sx = Math.round(clampTime(cx - sw / 2, 0, Math.max(0, vw - sw)));
  const sy = Math.round(clampTime(cy - sh / 2, 0, Math.max(0, vh - sh)));

  return { sx, sy, sw, sh };
}

export function computeCursorLookTarget(
  clientX: number,
  viewportWidth: number
): number {
  if (!Number.isFinite(clientX) || !Number.isFinite(viewportWidth) || viewportWidth <= 0) {
    return 0.5;
  }
  return clampTime(clientX / viewportWidth, 0, 1);
}

export function stepDampedRatio(
  current: number,
  target: number,
  dtSec: number,
  responsiveness = 14
): number {
  const cur = clampTime(current, 0, 1);
  const tgt = clampTime(target, 0, 1);
  const dt = Math.min(0.05, Math.max(0, Number.isFinite(dtSec) ? dtSec : 0));
  if (dt === 0) return cur;
  const alpha = 1 - Math.exp(-responsiveness * dt);
  const next = cur + (tgt - cur) * alpha;
  return Math.abs(tgt - next) < 0.0004 ? tgt : next;
}

export interface FrameBracket {
  lowIndex: number;
  highIndex: number;
  blendAlpha: number;
}

/**
 * Finds the two closest available decoded frames around normalized `ratio`
 * so the canvas can smoothly blend between them at 60-120fps without seeking.
 */
export function findBracketingFrames(
  ratio: number,
  availableIndices: readonly number[],
  totalFrames: number
): FrameBracket | null {
  if (!availableIndices.length || totalFrames <= 1) {
    return availableIndices.length === 1
      ? { lowIndex: availableIndices[0], highIndex: availableIndices[0], blendAlpha: 0 }
      : null;
  }

  const targetF = clampTime(ratio, 0, 1) * (totalFrames - 1);
  let low = availableIndices[0];
  let high = availableIndices[availableIndices.length - 1];

  if (targetF <= low) {
    return { lowIndex: low, highIndex: low, blendAlpha: 0 };
  }
  if (targetF >= high) {
    return { lowIndex: high, highIndex: high, blendAlpha: 0 };
  }

  for (let i = 0; i < availableIndices.length - 1; i++) {
    const a = availableIndices[i];
    const b = availableIndices[i + 1];
    if (Math.abs(targetF - a) < 1e-6) {
      return { lowIndex: a, highIndex: a, blendAlpha: 0 };
    }
    if (Math.abs(targetF - b) < 1e-6) {
      return { lowIndex: b, highIndex: b, blendAlpha: 0 };
    }
    if (targetF > a && targetF < b) {
      low = a;
      high = b;
      break;
    }
  }

  const span = high - low;
  const blendAlpha = span > 0 ? clampTime((targetF - low) / span, 0, 1) : 0;
  return { lowIndex: low, highIndex: high, blendAlpha };
}

export interface CanvasRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface BottomCenteredHeroLayout {
  /** Pure plaster wall patch from left side of source video */
  bgSrc: SourceCropRect;
  /** Viewport-covering backdrop rect */
  bgDest: CanvasRect;
  /** Symmetric crop framing the TV-head figure + blazer */
  subjectSrc: SourceCropRect;
  /** Bottom-aligned placement in viewport CSS coords, offset right on desktop */
  subjectDest: CanvasRect;
  /** Viewport CSS coordinates of the glowing right eye inside subjectDest */
  eyeViewportPt: { x: number; y: number };
}

/**
 * Normalized crop capturing the TV-head character
 * on x = 0.684 while preserving generous left/top/right plaster margins
 * for seamless feathered blending against the full studio wall.
 */
export const HERO_CENTERED_SUBJECT_CROP = {
  sx: 0.385,
  sy: 0.06,
  sw: 0.598,
  sh: 0.94,
} as const;

export function computeBottomCenteredHeroLayout(
  viewportWidth: number,
  viewportHeight: number,
  frameWidth: number,
  frameHeight: number,
  eyePoint: { readonly x: number; readonly y: number } = HERO_CENTER_POSE_EYE_POINT
): BottomCenteredHeroLayout {
  const vw = Math.max(1, viewportWidth);
  const vh = Math.max(1, viewportHeight);
  const fw = Math.max(1, frameWidth);
  const fh = Math.max(1, frameHeight);

  // Left-side plaster studio wall free of character silhouette, matched vertically to subjectSrc
  const bgSrc: SourceCropRect = {
    sx: Math.round(fw * 0.04),
    sy: Math.round(fh * HERO_CENTERED_SUBJECT_CROP.sy),
    sw: Math.max(1, Math.round(fw * 0.33)),
    sh: Math.max(1, Math.round(fh * HERO_CENTERED_SUBJECT_CROP.sh)),
  };

  const bgDest: CanvasRect = { x: 0, y: 0, w: vw, h: vh };

  const subjectSrc: SourceCropRect = {
    sx: Math.round(fw * HERO_CENTERED_SUBJECT_CROP.sx),
    sy: Math.round(fh * HERO_CENTERED_SUBJECT_CROP.sy),
    sw: Math.min(fw, Math.round(fw * HERO_CENTERED_SUBJECT_CROP.sw)),
    sh: Math.min(fh, Math.round(fh * HERO_CENTERED_SUBJECT_CROP.sh)),
  };

  const subjectAspect = subjectSrc.sw / Math.max(1, subjectSrc.sh);
  const isCompactViewport = vw < 768;

  // Centerpiece framing: scale figure large so CRT monitor + shoulders occupy the horizontal & vertical heart of the viewport
  const targetHeightFraction = isCompactViewport ? 0.72 : 0.92;
  let destH = vh * targetHeightFraction;
  let destW = destH * subjectAspect;

  const maxDestW = vw * (isCompactViewport ? 1.72 : 0.96);
  if (destW > maxDestW) {
    destW = maxDestW;
    destH = destW / subjectAspect;
  }

  const subjectCenterX = isCompactViewport ? vw / 2 : vw * 0.68;
  const destX = subjectCenterX - destW / 2;
  const destY = vh - destH;

  const subjectDest: CanvasRect = { x: destX, y: destY, w: destW, h: destH };

  const normInSubjectX =
    (eyePoint.x - HERO_CENTERED_SUBJECT_CROP.sx) / HERO_CENTERED_SUBJECT_CROP.sw;
  const normInSubjectY =
    (eyePoint.y - HERO_CENTERED_SUBJECT_CROP.sy) / HERO_CENTERED_SUBJECT_CROP.sh;

  const eyeViewportPt = {
    x: destX + normInSubjectX * destW,
    y: destY + normInSubjectY * destH,
  };

  return {
    bgSrc,
    bgDest,
    subjectSrc,
    subjectDest,
    eyeViewportPt,
  };
}


