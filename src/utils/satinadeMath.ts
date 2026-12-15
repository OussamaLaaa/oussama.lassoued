import {
  SATINADE_COL_BOXES,
  SATINADE_ROW_BOXES,
  SATINADE_SHEET_HEIGHT,
  SATINADE_SHEET_WIDTH,
} from '../data/satinadeData';

export const ROOM_OUTER_RADIUS = 18;
export const ROOM_INNER_RADIUS = 12.2;
export const ROOM_WALL_HEIGHT = 6.2;

// Shorter portrait frames keep the paintings prominent without dominating the room.
export const PRINT_WIDTH = 1.36;
export const PRINT_HEIGHT = (PRINT_WIDTH * 5) / 4;
export const PRINT_ART_WIDTH = PRINT_WIDTH;
export const PRINT_ART_HEIGHT = PRINT_HEIGHT;
export const PRINT_CENTER_Y = 1.95;

export const OUTER_PRINT_COUNT = 36;
export const INNER_PRINT_COUNT = 24;
export const WALK_STEP_RAD = (Math.PI * 2) / OUTER_PRINT_COUNT;

export interface SheetCellCrop {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface WebGLCrop {
  repeatX: number;
  repeatY: number;
  offsetX: number;
  offsetY: number;
}

export interface DomCropStyle {
  backgroundSize: string;
  backgroundPosition: string;
  backgroundRepeat: 'no-repeat';
}

export interface CameraPose {
  th: number;
  r: number;
  yaw: number;
  y: number;
  pitch: number;
}

export interface CameraVectors {
  posX: number;
  posY: number;
  posZ: number;
  lookX: number;
  lookY: number;
  lookZ: number;
}

export function computeSheetCellCrop(index: number): SheetCellCrop {
  const safeIdx = ((Math.floor(index) % 9) + 9) % 9;
  const col = safeIdx % 3;
  const row = Math.floor(safeIdx / 3);
  const [colStart, colEnd] = SATINADE_COL_BOXES[col];
  const [rowStart, rowEnd] = SATINADE_ROW_BOXES[row];

  return {
    x: colStart + 6,
    y: rowStart + 6,
    w: colEnd - colStart - 12,
    h: rowEnd - rowStart - 12,
  };
}

export function computeWebGLCrop(index: number): WebGLCrop {
  const { x, y, w, h } = computeSheetCellCrop(index);
  return {
    repeatX: w / SATINADE_SHEET_WIDTH,
    repeatY: h / SATINADE_SHEET_HEIGHT,
    offsetX: x / SATINADE_SHEET_WIDTH,
    offsetY: 1 - (y + h) / SATINADE_SHEET_HEIGHT,
  };
}

export function computeDomCropStyle(
  index: number,
  widthPx: number,
  heightPx: number
): DomCropStyle {
  const { x, y, w, h } = computeSheetCellCrop(index);
  const safeW = Math.max(1, widthPx);
  const safeH = Math.max(1, heightPx);
  const sx = safeW / w;
  const sy = safeH / h;

  return {
    backgroundSize: `${(SATINADE_SHEET_WIDTH * sx).toFixed(2)}px ${(SATINADE_SHEET_HEIGHT * sy).toFixed(2)}px`,
    backgroundPosition: `${(-x * sx).toFixed(2)}px ${(-y * sy).toFixed(2)}px`,
    backgroundRepeat: 'no-repeat',
  };
}

export function computeWalkOffset(isPortraitSmall: boolean): number {
  return isPortraitSmall ? 0.14 + 0.9 * WALK_STEP_RAD : 0.14;
}

export function computeDiveCameraPose(
  walkOffset: number,
  diveProgress: number,
  isPortraitSmall: boolean
): CameraPose {
  const d = Math.max(0, Math.min(1, diveProgress));
  const eased = 1 - Math.pow(1 - d, 2.1);
  const startTh = walkOffset + 0.42;
  const endTh = walkOffset + 0.14;
  const th = startTh + (endTh - startTh) * eased;
  const baseWalk = computeWalkPose(th, isPortraitSmall);
  return {
    ...baseWalk,
    r: baseWalk.r - 0.38 * eased,
  };
}

export function computeWalkPose(th: number, isPortraitSmall: boolean): CameraPose {
  if (isPortraitSmall) {
    return { th, r: 15.4, yaw: -0.42, y: 1.9, pitch: -0.1 };
  }
  return { th, r: 15.6, yaw: -0.3, y: 1.92, pitch: -0.12 };
}

export function computeFocusPose(
  th: number,
  wall: 'outer' | 'inner',
  isPortraitSmall: boolean
): CameraPose {
  if (wall === 'outer') {
    return isPortraitSmall
      ? { th, r: ROOM_OUTER_RADIUS - 5.2, yaw: Math.PI / 2, y: PRINT_CENTER_Y - 1.05, pitch: 0 }
      : { th, r: ROOM_OUTER_RADIUS - 4.26, yaw: Math.PI / 2, y: PRINT_CENTER_Y - 0.52, pitch: 0 };
  }
  return isPortraitSmall
    ? { th, r: ROOM_INNER_RADIUS + 5.2, yaw: -Math.PI / 2, y: PRINT_CENTER_Y - 1.05, pitch: 0 }
    : { th, r: ROOM_INNER_RADIUS + 4.26, yaw: -Math.PI / 2, y: PRINT_CENTER_Y - 0.52, pitch: 0 };
}

export function wrapShortAngle(targetAngle: number, refAngle: number): number {
  let th = targetAngle;
  while (th - refAngle > Math.PI) th -= Math.PI * 2;
  while (th - refAngle < -Math.PI) th += Math.PI * 2;
  return th;
}

export function computeCameraVectors(pose: CameraPose): CameraVectors {
  const cosTh = Math.cos(pose.th);
  const sinTh = Math.sin(pose.th);
  const posX = pose.r * cosTh;
  const posY = pose.y;
  const posZ = pose.r * sinTh;

  // Tangent along curved corridor (forward = th decreases) & outward normal
  const tanX = sinTh;
  const tanZ = -cosTh;
  const normX = cosTh;
  const normZ = sinTh;

  const cosYaw = Math.cos(pose.yaw);
  const sinYaw = Math.sin(pose.yaw);

  const dirX = cosYaw * tanX + sinYaw * normX;
  const dirZ = cosYaw * tanZ + sinYaw * normZ;

  return {
    posX,
    posY,
    posZ,
    lookX: posX + dirX,
    lookY: posY + pose.pitch,
    lookZ: posZ + dirZ,
  };
}

export function computeSlotSnapAngle(
  currentTarget: number,
  direction: 1 | -1,
  walkOffset: number,
  stepRad = WALK_STEP_RAD
): number {
  return (Math.round((currentTarget - walkOffset) / stepRad) - direction) * stepRad + walkOffset;
}

export function easeOutQuad(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return 1 - (1 - c) * (1 - c);
}

export function easeOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - c, 3);
}

export function easeOutQuart(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - c, 4);
}

export function easeOutExpo(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c >= 1 ? 1 : 1 - Math.pow(2, -10 * c);
}
