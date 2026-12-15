export function easeInOutCubic(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

export function interpolateScrollY(fromY: number, toY: number, progress: number): number {
  return fromY + (toY - fromY) * easeInOutCubic(progress);
}

let activeScrollCancel: (() => void) | null = null;

export function cancelActiveProgrammaticScroll(): void {
  if (activeScrollCancel) {
    const cancel = activeScrollCancel;
    activeScrollCancel = null;
    cancel();
  }
}

export function smoothScrollToY(
  targetY: number,
  options?: {
    instant?: boolean;
    durationMs?: number;
    onComplete?: () => void;
    onCancel?: () => void;
  }
): void {
  cancelActiveProgrammaticScroll();

  const clampedTarget = Math.max(0, Math.round(targetY));
  const reducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (options?.instant || reducedMotion) {
    window.scrollTo({ top: clampedTarget, behavior: 'auto' });
    options?.onComplete?.();
    return;
  }

  const startY = window.scrollY;
  if (Math.abs(clampedTarget - startY) < 2) {
    window.scrollTo({ top: clampedTarget, behavior: 'auto' });
    options?.onComplete?.();
    return;
  }

  const distance = Math.abs(clampedTarget - startY);
  const durationMs =
    options?.durationMs ?? Math.max(360, Math.min(620, Math.round(distance * 0.18)));

  let rafId = 0;
  let startTime = 0;
  let finished = false;

  const cleanupListeners = () => {
    window.removeEventListener('wheel', handleUserInterrupt);
    window.removeEventListener('touchstart', handleUserInterrupt);
  };

  const cancel = () => {
    if (finished) return;
    finished = true;
    if (rafId) window.cancelAnimationFrame(rafId);
    cleanupListeners();
    if (activeScrollCancel === cancel) {
      activeScrollCancel = null;
    }
    options?.onCancel?.();
  };

  const handleUserInterrupt = () => {
    cancel();
  };

  activeScrollCancel = cancel;
  window.addEventListener('wheel', handleUserInterrupt, { passive: true, once: true });
  window.addEventListener('touchstart', handleUserInterrupt, { passive: true, once: true });

  const step = (now: number) => {
    if (finished) return;
    if (!startTime) startTime = now;
    const elapsed = now - startTime;
    const progress = Math.min(1, elapsed / durationMs);
    const nextY = interpolateScrollY(startY, clampedTarget, progress);
    window.scrollTo({ top: nextY, behavior: 'auto' });

    if (progress < 1) {
      rafId = window.requestAnimationFrame(step);
    } else {
      finished = true;
      cleanupListeners();
      if (activeScrollCancel === cancel) {
        activeScrollCancel = null;
      }
      options?.onComplete?.();
    }
  };

  rafId = window.requestAnimationFrame(step);
}
