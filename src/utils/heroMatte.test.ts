import test from 'node:test';
import assert from 'node:assert/strict';
import { removeStudioBackgroundInPlace, samplePerimeterWallColor } from './heroMatte';

test('removeStudioBackgroundInPlace removes connected gray wall while preserving dark CRT silhouette and interior bright pixels', () => {
  const w = 24;
  const h = 24;
  const rgba = new Uint8ClampedArray(w * h * 4);

  // Fill entire frame with neutral plaster gray wall [168, 166, 167]
  for (let i = 0; i < w * h; i++) {
    rgba[i * 4] = 168;
    rgba[i * 4 + 1] = 166;
    rgba[i * 4 + 2] = 167;
    rgba[i * 4 + 3] = 255;
  }

  // Draw a CRT monitor border (dark plastic ring [85, 80, 74]) enclosing bright white interior [240, 232, 238]
  for (let y = 6; y <= 16; y++) {
    for (let x = 6; x <= 17; x++) {
      const i = (y * w + x) * 4;
      const isBorder = y <= 7 || y >= 15 || x <= 7 || x >= 16;
      if (isBorder) {
        rgba[i] = 85;
        rgba[i + 1] = 80;
        rgba[i + 2] = 74;
      } else {
        // Interior bright CRT face/eye with low chroma near wall brightness must remain 100% intact
        rgba[i] = 170;
        rgba[i + 1] = 168;
        rgba[i + 2] = 168;
      }
    }
  }

  const sampled = samplePerimeterWallColor(rgba, w, h);
  assert.ok(Math.abs(sampled.r - 168) < 2);

  removeStudioBackgroundInPlace(rgba, w, h);

  // Outer wall pixel must become fully transparent
  assert.equal(rgba[(2 * w + 2) * 4 + 3], 0);
  // Core CRT border must remain opaque
  assert.equal(rgba[(10 * w + 7) * 4 + 3], 255);
  // Interior enclosed pixel matching wall color must remain untouched & opaque
  assert.equal(rgba[(11 * w + 11) * 4 + 3], 255);
});
