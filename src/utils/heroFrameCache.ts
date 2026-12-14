import type { SourceCropRect } from './heroMotion';

export interface HeroFrameBank {
  totalFrames: number;
  frameWidth: number;
  frameHeight: number;
  frames: (ImageBitmap | HTMLCanvasElement | null)[];
  decodedIndices: number[];
  crop: SourceCropRect;
  ready: boolean;
}

const DEFAULT_TOTAL_FRAMES = 49; // 49 evenly spaced poses across 4.04s (~82ms/frame)
const FULL_OUTPUT_WIDTH = 1280;

function seekVideo(video: HTMLVideoElement, timeSec: number): Promise<void> {
  return new Promise((resolve, reject) => {
    let settled = false;
    const cleanup = () => {
      video.removeEventListener('seeked', onSeeked);
      video.removeEventListener('error', onError);
    };
    const onSeeked = () => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve();
    };
    const onError = () => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(new Error('Hero video seek error'));
    };
    video.addEventListener('seeked', onSeeked, { once: true });
    video.addEventListener('error', onError, { once: true });
    video.currentTime = timeSec;
  });
}

async function captureFrame(
  video: HTMLVideoElement,
  crop: SourceCropRect,
  outW: number,
  outH: number
): Promise<ImageBitmap | HTMLCanvasElement> {
  if (typeof createImageBitmap === 'function') {
    return createImageBitmap(video, crop.sx, crop.sy, crop.sw, crop.sh, {
      resizeWidth: outW,
      resizeHeight: outH,
      resizeQuality: 'high',
    });
  }
  const c = document.createElement('canvas');
  c.width = outW;
  c.height = outH;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.drawImage(video, crop.sx, crop.sy, crop.sw, crop.sh, 0, 0, outW, outH);
  }
  return c;
}

/**
 * Decodes the full-frame CRT-head hero video progressively into GPU ImageBitmaps:
 * 1) Center pose (index 24) immediately for instant first paint,
 * 2) Coarse 9-frame sweep across [0..48] for responsive tracking within ~300ms,
 * 3) Full 49-frame ascending refinement sweep for zero-lag 60-120fps mouse look.
 */
export function startHeroFrameBankDecoder(
  videoUrl: string,
  onFirstFrame: (bank: HeroFrameBank) => void,
  onProgress?: (bank: HeroFrameBank) => void
): () => void {
  let cancelled = false;

  const video = document.createElement('video');
  video.crossOrigin = 'anonymous';
  video.muted = true;
  video.playsInline = true;
  video.preload = 'auto';
  video.src = videoUrl;

  const totalFrames = DEFAULT_TOTAL_FRAMES;

  const bank: HeroFrameBank = {
    totalFrames,
    frameWidth: FULL_OUTPUT_WIDTH,
    frameHeight: 724,
    frames: new Array(totalFrames).fill(null),
    decodedIndices: [],
    crop: { sx: 0, sy: 0, sw: 1920, sh: 1080 },
    ready: false,
  };

  const insertSortedIndex = (idx: number) => {
    if (!bank.decodedIndices.includes(idx)) {
      bank.decodedIndices.push(idx);
      bank.decodedIndices.sort((a, b) => a - b);
    }
  };

  const runDecode = async () => {
    try {
      await new Promise<void>((resolve, reject) => {
        if (video.readyState >= 2) {
          resolve();
          return;
        }
        const onReady = () => {
          video.removeEventListener('error', onErr);
          resolve();
        };
        const onErr = () => {
          video.removeEventListener('loadeddata', onReady);
          reject(new Error('Failed to load hero video'));
        };
        video.addEventListener('loadeddata', onReady, { once: true });
        video.addEventListener('error', onErr, { once: true });
      });

      if (cancelled) return;

      const duration = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 4.0;
      const vw = video.videoWidth || 3828;
      const vh = video.videoHeight || 2164;
      const outW = FULL_OUTPUT_WIDTH;
      const outH = Math.max(1, Math.round((vh / vw) * outW));
      bank.frameWidth = outW;
      bank.frameHeight = outH;
      bank.crop = { sx: 0, sy: 0, sw: vw, sh: vh };

      // Step 1: Center gaze frame (middle of video) for immediate first paint
      const centerIdx = Math.floor((totalFrames - 1) / 2);
      const safeDur = Math.max(0.1, duration - 0.04);
      await seekVideo(video, (centerIdx / (totalFrames - 1)) * safeDur);
      if (cancelled) return;

      bank.frames[centerIdx] = await captureFrame(video, bank.crop, outW, outH);
      insertSortedIndex(centerIdx);
      bank.ready = true;
      onFirstFrame(bank);

      // Step 2: Coarse grid (step 6 -> 9 keyframes across full arc)
      const coarseOrder: number[] = [];
      for (let i = 0; i < totalFrames; i += 6) {
        if (!bank.frames[i]) coarseOrder.push(i);
      }
      if (!bank.frames[totalFrames - 1]) coarseOrder.push(totalFrames - 1);

      for (const idx of coarseOrder) {
        if (cancelled) return;
        const t = (idx / (totalFrames - 1)) * safeDur;
        await seekVideo(video, t);
        if (cancelled) return;
        bank.frames[idx] = await captureFrame(video, bank.crop, outW, outH);
        insertSortedIndex(idx);
        onProgress?.(bank);
      }

      // Step 3: Dense ascending sweep for remaining frames so motion is sub-degree smooth
      for (let idx = 0; idx < totalFrames; idx++) {
        if (cancelled) return;
        if (bank.frames[idx]) continue;
        const t = (idx / (totalFrames - 1)) * safeDur;
        await seekVideo(video, t);
        if (cancelled) return;
        bank.frames[idx] = await captureFrame(video, bank.crop, outW, outH);
        insertSortedIndex(idx);
        if (idx % 4 === 0) {
          onProgress?.(bank);
          await new Promise<void>((r) => window.setTimeout(r, 0));
        }
      }

      onProgress?.(bank);
    } catch {
      // Fail gracefully without throwing unhandled errors
    } finally {
      video.removeAttribute('src');
      video.load();
    }
  };

  runDecode();

  return () => {
    cancelled = true;
    for (const f of bank.frames) {
      if (f && 'close' in f && typeof f.close === 'function') {
        f.close();
      }
    }
    bank.frames.fill(null);
    bank.decodedIndices = [];
    video.removeAttribute('src');
    video.load();
  };
}
