export interface WallSample {
  r: number;
  g: number;
  b: number;
}

/**
 * Computes average RGB of top-left and top-right perimeter blocks
 * to lock onto each frame's exact studio wall color.
 */
export function samplePerimeterWallColor(
  rgba: Uint8ClampedArray,
  width: number,
  height: number
): WallSample {
  const sampleBox = Math.max(2, Math.min(8, Math.floor(Math.min(width, height) * 0.04)));
  let sumR = 0;
  let sumG = 0;
  let sumB = 0;
  let count = 0;

  for (let y = 0; y < sampleBox; y++) {
    for (let x = 0; x < sampleBox; x++) {
      const iLeft = (y * width + x) * 4;
      sumR += rgba[iLeft];
      sumG += rgba[iLeft + 1];
      sumB += rgba[iLeft + 2];
      count++;

      const rx = width - 1 - x;
      const iRight = (y * width + rx) * 4;
      sumR += rgba[iRight];
      sumG += rgba[iRight + 1];
      sumB += rgba[iRight + 2];
      count++;
    }
  }

  if (count === 0) return { r: 168, g: 166, b: 166 };
  return {
    r: sumR / count,
    g: sumG / count,
    b: sumB / count,
  };
}

/**
 * Removes the neutral-gray plaster studio backdrop in-place on an RGBA buffer
 * using border-seeded gradient-stopped flood fill + 2-pass edge feathering
 * + smooth lower-chest fade into dark ground (#0C0C0C).
 */
export function removeStudioBackgroundInPlace(
  rgba: Uint8ClampedArray,
  width: number,
  height: number
): void {
  const total = width * height;
  if (total === 0) return;

  const wall = samplePerimeterWallColor(rgba, width, height);
  const visited = new Uint8Array(total);
  const isBg = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const isWallCandidate = (idx: number, refR: number, refG: number, refB: number): boolean => {
    const p = idx * 4;
    const r = rgba[p];
    const g = rgba[p + 1];
    const b = rgba[p + 2];

    const chroma = Math.max(r, g, b) - Math.min(r, g, b);
    if (chroma > 11) return false;

    const wallDist = Math.abs(r - wall.r) + Math.abs(g - wall.g) + Math.abs(b - wall.b);
    if (wallDist > 30) return false;

    const stepDiff = Math.abs(r - refR) + Math.abs(g - refG) + Math.abs(b - refB);
    return stepDiff <= 22;
  };

  const tryEnqueue = (idx: number, refR: number, refG: number, refB: number) => {
    if (visited[idx]) return;
    visited[idx] = 1;
    if (isWallCandidate(idx, refR, refG, refB)) {
      isBg[idx] = 1;
      queue[tail++] = idx;
    }
  };

  // Seed strictly along top wall and upper left/right perimeter (above blazer shoulders)
  for (let x = 0; x < width; x++) {
    tryEnqueue(x, wall.r, wall.g, wall.b);
  }
  const sideSeedLimitY = Math.floor(height * 0.72);
  for (let y = 1; y < sideSeedLimitY; y++) {
    tryEnqueue(y * width, wall.r, wall.g, wall.b);
    tryEnqueue(y * width + (width - 1), wall.r, wall.g, wall.b);
  }

  // 4-connected BFS flood-fill constrained by color continuity & silhouette barriers
  while (head < tail) {
    const cur = queue[head++];
    const cp = cur * 4;
    const cr = rgba[cp];
    const cg = rgba[cp + 1];
    const cb = rgba[cp + 2];

    const x = cur % width;
    const y = (cur - x) / width;

    if (x > 0) tryEnqueue(cur - 1, cr, cg, cb);
    if (x + 1 < width) tryEnqueue(cur + 1, cr, cg, cb);
    if (y > 0) tryEnqueue(cur - width, cr, cg, cb);
    if (y + 1 < height) tryEnqueue(cur + width, cr, cg, cb);
  }

  // Build soft foreground alpha (erode outer 1px fringe + 3x3 feather on silhouette boundary)
  const alpha = new Float32Array(total);
  for (let i = 0; i < total; i++) {
    alpha[i] = isBg[i] ? 0 : 1;
  }

  // Detect 1px edge touching background and feather slightly to remove gray AA fringe
  const softened = new Float32Array(total);
  for (let y = 0; y < height; y++) {
    const rowOff = y * width;
    for (let x = 0; x < width; x++) {
      const i = rowOff + x;
      if (isBg[i]) {
        softened[i] = 0;
        continue;
      }

      let bgNeighbors = 0;
      let totalNeighbors = 0;
      for (let dy = -1; dy <= 1; dy++) {
        const ny = y + dy;
        if (ny < 0 || ny >= height) continue;
        const nRow = ny * width;
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx;
          if (nx < 0 || nx >= width || (dx === 0 && dy === 0)) continue;
          totalNeighbors++;
          if (isBg[nRow + nx]) bgNeighbors++;
        }
      }

      if (bgNeighbors === 0) {
        softened[i] = 1;
      } else {
        // Taper boundary pixels smoothly and de-fringe residual studio wall tint
        const ratio = bgNeighbors / Math.max(1, totalNeighbors);
        softened[i] = Math.max(0, 1 - ratio * 1.35);
      }
    }
  }

  // Apply final alpha + bottom chest vertical fade + lower-sleeve horizontal fade + subtle defringe
  const fadeStartY = Math.floor(height * 0.72);
  const fadeSpan = Math.max(1, height - fadeStartY);
  const sideFadeW = Math.max(1, Math.floor(width * 0.1));

  for (let y = 0; y < height; y++) {
    const tY = y <= fadeStartY ? 0 : (y - fadeStartY) / fadeSpan;
    const bottomFade = Math.max(0, 1 - Math.pow(tY, 1.35));
    const lowerMaskWeight = y <= height * 0.62 ? 0 : Math.min(1, (y - height * 0.62) / (height * 0.25));
    const rowOff = y * width;
    for (let x = 0; x < width; x++) {
      const i = rowOff + x;
      const distSide = Math.min(x, width - 1 - x);
      const rawSide = distSide >= sideFadeW ? 1 : distSide / sideFadeW;
      const sideFade = 1 - (1 - rawSide) * lowerMaskWeight;
      const a = softened[i] * bottomFade * sideFade;
      const p = i * 4;
      rgba[p + 3] = Math.round(a * 255);
      // Slight defringe on semi-transparent boundary pixels against dark #0C0C0C
      if (a > 0 && a < 0.85) {
        const darken = 0.78 + 0.22 * a;
        rgba[p] = Math.round(rgba[p] * darken);
        rgba[p + 1] = Math.round(rgba[p + 1] * darken);
        rgba[p + 2] = Math.round(rgba[p + 2] * darken);
      }
    }
  }
}
