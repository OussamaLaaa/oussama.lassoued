import { useCallback, useEffect, useRef, useState } from 'react';
import { computeWildPillSizing, type WildPillSizing } from '../utils/wildPillMath';

export type WildRevealPhase = 'idle' | 'revealing' | 'revealed';

interface WildPillRevealProps {
  active: boolean;
  previewUrl?: string | null;
  pillRef?: React.RefObject<HTMLDivElement | null>;
  leftWordRef?: React.RefObject<HTMLSpanElement | null>;
  rightWordRef?: React.RefObject<HTMLSpanElement | null>;
  previewImgRef?: React.RefObject<HTMLImageElement | null>;
  onPhaseChange?: (phase: WildRevealPhase) => void;
}

export function WildPillReveal({
  active,
  previewUrl = null,
  pillRef: externalPillRef,
  leftWordRef,
  rightWordRef,
  previewImgRef,
  onPhaseChange,
}: WildPillRevealProps) {
  const rowRef = useRef<HTMLDivElement>(null);
  const localPillRef = useRef<HTMLDivElement>(null);
  const pillRef = externalPillRef ?? localPillRef;
  const hairlineOverlayRef = useRef<HTMLDivElement>(null);
  const animsRef = useRef<Animation[]>([]);
  const onPhaseChangeRef = useRef(onPhaseChange);
  onPhaseChangeRef.current = onPhaseChange;

  const [phase, setPhase] = useState<WildRevealPhase>('idle');
  const [sizing, setSizing] = useState<WildPillSizing>(() =>
    computeWildPillSizing(
      typeof window !== 'undefined' ? window.innerWidth : 1440,
      typeof window !== 'undefined' ? window.innerHeight : 900
    )
  );

  const updatePhase = useCallback((next: WildRevealPhase) => {
    setPhase(next);
    onPhaseChangeRef.current?.(next);
  }, []);

  const cancelAnimations = useCallback(() => {
    for (const anim of animsRef.current) {
      try {
        anim.cancel();
      } catch {
        // Ignore already cancelled animation
      }
    }
    animsRef.current = [];
  }, []);

  const applySnappedState = useCallback(
    (s: WildPillSizing, open: boolean) => {
      const rowEl = rowRef.current;
      const pillEl = pillRef.current;
      const overlayEl = hairlineOverlayRef.current;
      if (!rowEl || !pillEl || !overlayEl) return;

      if (s.isMobile) {
        rowEl.style.gap = `${open ? s.gapFinalPx : s.gapRestPx}px`;
        pillEl.style.width = `${s.pillFinalWidthPx}px`;
        pillEl.style.height = open ? `${s.pillFinalHeightPx}px` : '1.5px';
        pillEl.style.clipPath = open ? 'inset(0)' : 'inset(0 50%)';
      } else {
        rowEl.style.gap = `${open ? s.gapFinalPx : s.gapRestPx}px`;
        pillEl.style.width = `${open ? s.pillFinalWidthPx : 0.012 * s.fsPx}px`;
        pillEl.style.height = `${s.pillFinalHeightPx}px`;
        pillEl.style.clipPath = open ? 'inset(0)' : 'inset(50% 0)';
      }

      overlayEl.style.opacity = open ? '0' : '1';
    },
    [pillRef]
  );

  // Sync sizing on resize and settle snapped state cleanly
  useEffect(() => {
    const handleResize = () => {
      cancelAnimations();
      const next = computeWildPillSizing(window.innerWidth, window.innerHeight);
      setSizing(next);
      applySnappedState(next, active);
      if (active) updatePhase('revealed');
    };

    window.addEventListener('resize', handleResize, { passive: true });
    return () => window.removeEventListener('resize', handleResize);
  }, [active, applySnappedState, cancelAnimations, updatePhase]);

  // Run the deliberate 3.4s hairline -> slit -> circle -> stadium pill Web Animations timeline
  useEffect(() => {
    const rowEl = rowRef.current;
    const pillEl = pillRef.current;
    const overlayEl = hairlineOverlayRef.current;

    if (!active) {
      cancelAnimations();
      applySnappedState(sizing, false);
      updatePhase('idle');
      return;
    }

    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    if (prefersReducedMotion) {
      cancelAnimations();
      applySnappedState(sizing, true);
      updatePhase('revealed');
      return;
    }

    let cancelled = false;

    const startTimeline = async () => {
      if (document.fonts?.ready) {
        try {
          await document.fonts.ready;
        } catch {
          // Proceed if fonts API rejects
        }
      }
      if (cancelled || !rowEl || !pillEl || !overlayEl) return;

      cancelAnimations();
      applySnappedState(sizing, false);
      updatePhase('revealing');

      const opts: KeyframeAnimationOptions = {
        duration: 3400,
        fill: 'forwards',
      };

      let pillAnim: Animation;
      let rowAnim: Animation;

      if (sizing.isMobile) {
        pillAnim = pillEl.animate(
          [
            {
              offset: 0,
              width: `${sizing.pillFinalWidthPx}px`,
              height: '1.5px',
              clipPath: 'inset(0 50%)',
            },
            {
              offset: 0.16,
              width: `${sizing.pillFinalWidthPx}px`,
              height: '1.5px',
              clipPath: 'inset(0)',
              easing: 'cubic-bezier(0.5, 0, 0.3, 1)',
            },
            {
              offset: 0.34,
              width: `${sizing.pillFinalWidthPx}px`,
              height: `${0.1 * sizing.pillFinalHeightPx}px`,
              clipPath: 'inset(0)',
              easing: 'cubic-bezier(0.45, 0, 0.3, 1)',
            },
            {
              offset: 0.62,
              width: `${sizing.pillFinalWidthPx}px`,
              height: `${0.55 * sizing.pillFinalHeightPx}px`,
              clipPath: 'inset(0)',
              easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
            },
            {
              offset: 1,
              width: `${sizing.pillFinalWidthPx}px`,
              height: `${sizing.pillFinalHeightPx}px`,
              clipPath: 'inset(0)',
            },
          ],
          opts
        );

        rowAnim = rowEl.animate(
          [
            { offset: 0, gap: `${sizing.gapRestPx}px` },
            {
              offset: 0.16,
              gap: `${sizing.gapRestPx}px`,
              easing: 'cubic-bezier(0.45, 0, 0.3, 1)',
            },
            {
              offset: 0.62,
              gap: `${sizing.gapMidPx}px`,
              easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
            },
            { offset: 1, gap: `${sizing.gapFinalPx}px` },
          ],
          opts
        );
      } else {
        const fs = sizing.fsPx;
        pillAnim = pillEl.animate(
          [
            {
              offset: 0,
              width: `${0.012 * fs}px`,
              height: `${sizing.pillFinalHeightPx}px`,
              clipPath: 'inset(50% 0)',
            },
            {
              offset: 0.16,
              width: `${0.012 * fs}px`,
              height: `${sizing.pillFinalHeightPx}px`,
              clipPath: 'inset(0)',
              easing: 'cubic-bezier(0.5, 0, 0.3, 1)',
            },
            {
              offset: 0.34,
              width: `${0.16 * fs}px`,
              height: `${sizing.pillFinalHeightPx}px`,
              clipPath: 'inset(0)',
              easing: 'cubic-bezier(0.45, 0, 0.3, 1)',
            },
            {
              offset: 0.62,
              width: `${1.81 * fs}px`,
              height: `${sizing.pillFinalHeightPx}px`,
              clipPath: 'inset(0)',
              easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
            },
            {
              offset: 1,
              width: `${sizing.pillFinalWidthPx}px`,
              height: `${sizing.pillFinalHeightPx}px`,
              clipPath: 'inset(0)',
            },
          ],
          opts
        );

        rowAnim = rowEl.animate(
          [
            { offset: 0, gap: `${sizing.gapRestPx}px` },
            {
              offset: 0.16,
              gap: `${sizing.gapRestPx}px`,
              easing: 'cubic-bezier(0.45, 0, 0.3, 1)',
            },
            {
              offset: 0.62,
              gap: `${sizing.gapMidPx}px`,
              easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
            },
            { offset: 1, gap: `${sizing.gapFinalPx}px` },
          ],
          opts
        );
      }

      const overlayAnim = overlayEl.animate(
        [
          { offset: 0, opacity: 1 },
          { offset: 0.16, opacity: 1, easing: 'ease-out' },
          { offset: 0.34, opacity: 0 },
          { offset: 1, opacity: 0 },
        ],
        opts
      );

      animsRef.current = [pillAnim, rowAnim, overlayAnim];

      pillAnim.finished
        .then(() => {
          if (cancelled) return;
          applySnappedState(sizing, true);
          cancelAnimations();
          updatePhase('revealed');
        })
        .catch(() => {});
    };

    startTimeline();

    return () => {
      cancelled = true;
      cancelAnimations();
    };
  }, [active, applySnappedState, cancelAnimations, pillRef, sizing, updatePhase]);

  return (
    <div
      data-testid="wild-pill-hero"
      data-wild-state={phase}
      dir="ltr"
      className="w-full h-full flex items-center justify-center px-5"
      style={{
        fontFamily: "'Kanit', sans-serif",
        fontSize: `${sizing.fsPx}px`,
      }}
    >
      <div
        ref={rowRef}
        className={`flex items-center justify-center ${
          sizing.isMobile ? 'flex-col' : 'flex-row'
        }`}
        style={{ gap: `${sizing.gapRestPx}px` }}
      >
        <span
          ref={leftWordRef}
          className="hero-heading font-black uppercase tracking-[-0.045em] leading-[0.8] select-none"
          style={{ willChange: 'transform, opacity' }}
        >
          WI
        </span>

        <div
          ref={pillRef}
          data-testid="wild-center-pill"
          className="relative rounded-full overflow-hidden bg-[#2C2933] shrink-0"
          style={
            sizing.isMobile
              ? {
                  width: `${sizing.pillFinalWidthPx}px`,
                  height: '1.5px',
                  clipPath: 'inset(0 50%)',
                }
              : {
                  width: `${0.012 * sizing.fsPx}px`,
                  height: `${sizing.pillFinalHeightPx}px`,
                  clipPath: 'inset(50% 0)',
                }
          }
        >
          {previewUrl ? (
            <img
              ref={previewImgRef}
              src={previewUrl}
              alt="Lanterns — Haunted Hall preview"
              draggable={false}
              className="opacity-100 object-cover object-center pointer-events-none select-none"
              style={
                sizing.isMobile
                  ? {
                      position: 'absolute',
                      left: 0,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      width: '100%',
                      height: `${sizing.pillFinalHeightPx}px`,
                    }
                  : {
                      position: 'absolute',
                      left: '50%',
                      top: 0,
                      transform: 'translateX(-50%)',
                      width: `${sizing.videoMinWidthPx}px`,
                      minWidth: `${sizing.videoMinWidthPx}px`,
                      height: '100%',
                    }
              }
            />
          ) : (
            <div
              aria-hidden="true"
              className="absolute inset-0"
              style={{
                background:
                  'radial-gradient(ellipse at 50% 55%, #3B3238 0%, #26232C 65%, #18161C 100%)',
              }}
            />
          )}

          {/* Warm phosphor hairline overlay that fades out as the pill opens */}
          <div
            ref={hairlineOverlayRef}
            aria-hidden="true"
            className="absolute inset-0 bg-[#ffb36b]/85 pointer-events-none"
          />
        </div>

        <span
          ref={rightWordRef}
          className="hero-heading font-black uppercase tracking-[-0.045em] leading-[0.8] select-none"
          style={{ willChange: 'transform, opacity' }}
        >
          LD
        </span>
      </div>
    </div>
  );
}
