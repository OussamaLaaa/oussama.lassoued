import { useEffect, useRef } from 'react';
import { ArrowUpRight, Download } from 'lucide-react';
import { ContactButton } from './ContactButton';
import {
  startHeroFrameBankDecoder,
  type HeroFrameBank,
} from '../utils/heroFrameCache';
import {
  clampTime,
  computeBottomCenteredHeroLayout,
  computeCrtEyeZoomState,
  computeCursorLookTarget,
  findBracketingFrames,
  HERO_CENTER_POSE_EYE_POINT,
  stepDampedRatio,
} from '../utils/heroMotion';
import {
  TRANSLATIONS,
  type Locale,
} from '../utils/i18n';

const HERO_VIDEO_URL =
  'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260530_042513_df96a13b-6155-4f6e-8b93-c9dee66fba08.mp4';

interface HeroSectionProps {
  locale: Locale;
  onSeeWork: () => void;
  onWhiteBloomChange?: (active: boolean) => void;
}

export function HeroSection({
  locale,
  onSeeWork,
  onWhiteBloomChange,
}: HeroSectionProps) {
  const t = TRANSLATIONS[locale].hero;
  const isArabic = locale === 'ar';

  const stageRef = useRef<HTMLDivElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const bgZoomWrapRef = useRef<HTMLDivElement>(null);
  const scrimRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const scratchCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const featherMaskRef = useRef<HTMLCanvasElement | null>(null);
  const lastMaskDimsRef = useRef<string>('');
  const editorialCopyRef = useRef<HTMLDivElement>(null);
  const whiteBloomRef = useRef<HTMLDivElement>(null);
  const onWhiteBloomRef = useRef(onWhiteBloomChange);
  onWhiteBloomRef.current = onWhiteBloomChange;
  const lastBloomActiveRef = useRef(false);

  const bankRef = useRef<HeroFrameBank | null>(null);
  const targetRatioRef = useRef(0.5);
  const currentRatioRef = useRef(0.5);
  const needsDrawRef = useRef(true);
  const scrollProgressRef = useRef(0);
  const heroHiddenRef = useRef(false);

  // Pre-decode CRT-head frames + ultra-fast GPU-only 60-120fps render (no CPU pixel loops)
  useEffect(() => {
    let rafId = 0;
    let lastTs = 0;
    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    const getScratchCanvas = (w: number, h: number): HTMLCanvasElement => {
      let scratch = scratchCanvasRef.current;
      if (!scratch) {
        scratch = document.createElement('canvas');
        scratchCanvasRef.current = scratch;
      }
      if (scratch.width !== w || scratch.height !== h) {
        scratch.width = w;
        scratch.height = h;
      }
      return scratch;
    };

    const getFeatherMask = (w: number, h: number): HTMLCanvasElement => {
      const dimsKey = `${w}:${h}`;
      if (featherMaskRef.current && lastMaskDimsRef.current === dimsKey) {
        return featherMaskRef.current;
      }
      const mask = featherMaskRef.current ?? document.createElement('canvas');
      mask.width = w;
      mask.height = h;
      lastMaskDimsRef.current = dimsKey;

      const mctx = mask.getContext('2d');
      if (mctx) {
        mctx.clearRect(0, 0, w, h);
        mctx.fillStyle = '#ffffff';
        mctx.fillRect(0, 0, w, h);
        mctx.globalCompositeOperation = 'destination-in';

        // Soft horizontal edge blend (left & right margins) into uninterrupted plaster backdrop
        const hg = mctx.createLinearGradient(0, 0, w, 0);
        hg.addColorStop(0, 'rgba(0,0,0,0)');
        hg.addColorStop(0.16, 'rgba(0,0,0,1)');
        hg.addColorStop(0.84, 'rgba(0,0,0,1)');
        hg.addColorStop(1, 'rgba(0,0,0,0)');
        mctx.fillStyle = hg;
        mctx.fillRect(0, 0, w, h);

        // Soft top edge blend (keep lower blazer bottom edge 100% solid)
        const vg = mctx.createLinearGradient(0, 0, 0, h);
        vg.addColorStop(0, 'rgba(0,0,0,0)');
        vg.addColorStop(0.14, 'rgba(0,0,0,1)');
        vg.addColorStop(1, 'rgba(0,0,0,1)');
        mctx.fillStyle = vg;
        mctx.fillRect(0, 0, w, h);
        mctx.globalCompositeOperation = 'source-over';
      }

      featherMaskRef.current = mask;
      return mask;
    };

    const syncCanvasBackingSize = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const vw = Math.max(1, window.innerWidth);
      const vh = Math.max(1, window.innerHeight);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const nextW = Math.round(vw * dpr);
      const nextH = Math.round(vh * dpr);

      if (canvas.width !== nextW || canvas.height !== nextH) {
        canvas.width = nextW;
        canvas.height = nextH;
        needsDrawRef.current = true;
      }
    };

    const drawFrame = (ratio: number) => {
      const canvas = canvasRef.current;
      const bank = bankRef.current;
      if (!canvas || !bank || !bank.ready || bank.decodedIndices.length === 0) {
        return;
      }

      const ctx = canvas.getContext('2d', { alpha: false });
      if (!ctx) return;

      const bracket = findBracketingFrames(
        ratio,
        bank.decodedIndices,
        bank.totalFrames
      );
      if (!bracket) return;

      const f0 = bank.frames[bracket.lowIndex];
      const f1 = bank.frames[bracket.highIndex];
      if (!f0) return;

      const vw = Math.max(1, window.innerWidth);
      const vh = Math.max(1, window.innerHeight);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      const layout = computeBottomCenteredHeroLayout(
        vw,
        vh,
        bank.frameWidth,
        bank.frameHeight,
        HERO_CENTER_POSE_EYE_POINT
      );
      const { bgSrc, subjectSrc, subjectDest } = layout;
      const hasBlend = Boolean(f1 && f1 !== f0 && bracket.blendAlpha > 0.01);

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      // 1. Uninterrupted plaster studio backdrop across full viewport
      ctx.globalAlpha = 1;
      ctx.drawImage(
        f0,
        bgSrc.sx,
        0,
        bgSrc.sw,
        bank.frameHeight,
        0,
        0,
        vw,
        vh
      );
      if (hasBlend && f1) {
        ctx.globalAlpha = bracket.blendAlpha;
        ctx.drawImage(
          f1,
          bgSrc.sx,
          0,
          bgSrc.sw,
          bank.frameHeight,
          0,
          0,
          vw,
          vh
        );
      }

      // 2. Smoothly feathered TV-head character sized to viewport render bounds (zero lag)
      const destPxW = Math.max(1, Math.round(subjectDest.w * dpr));
      const destPxH = Math.max(1, Math.round(subjectDest.h * dpr));
      const scratch = getScratchCanvas(destPxW, destPxH);
      const sctx = scratch.getContext('2d');
      if (sctx) {
        sctx.globalCompositeOperation = 'source-over';
        sctx.clearRect(0, 0, destPxW, destPxH);
        sctx.imageSmoothingEnabled = true;
        sctx.imageSmoothingQuality = 'high';
        sctx.globalAlpha = 1;
        sctx.drawImage(
          f0,
          subjectSrc.sx,
          subjectSrc.sy,
          subjectSrc.sw,
          subjectSrc.sh,
          0,
          0,
          destPxW,
          destPxH
        );
        if (hasBlend && f1) {
          sctx.globalAlpha = bracket.blendAlpha;
          sctx.drawImage(
            f1,
            subjectSrc.sx,
            subjectSrc.sy,
            subjectSrc.sw,
            subjectSrc.sh,
            0,
            0,
            destPxW,
            destPxH
          );
          sctx.globalAlpha = 1;
        }
        sctx.globalCompositeOperation = 'destination-in';
        sctx.drawImage(getFeatherMask(destPxW, destPxH), 0, 0);
        sctx.globalCompositeOperation = 'source-over';

        ctx.globalAlpha = 1;
        ctx.drawImage(
          scratch,
          0,
          0,
          destPxW,
          destPxH,
          subjectDest.x,
          subjectDest.y,
          subjectDest.w,
          subjectDest.h
        );
      }

      ctx.restore();
    };

    const tick = (ts: number) => {
      rafId = 0;
      if (heroHiddenRef.current) return;

      const dt = lastTs > 0 ? (ts - lastTs) / 1000 : 1 / 60;
      lastTs = ts;

      const p = scrollProgressRef.current;
      const desiredRatio =
        p > 0.04 ? 0.5 : prefersReducedMotion ? 0.5 : targetRatioRef.current;

      const prevRatio = currentRatioRef.current;
      const nextRatio = prefersReducedMotion
        ? 0.5
        : stepDampedRatio(prevRatio, desiredRatio, dt, 14);
      currentRatioRef.current = nextRatio;

      if (Math.abs(nextRatio - prevRatio) > 0.0002 || needsDrawRef.current) {
        drawFrame(nextRatio);
        needsDrawRef.current = false;
      }

      if (Math.abs(nextRatio - desiredRatio) > 0.0004) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        lastTs = 0;
      }
    };

    const wakeLoop = () => {
      if (!rafId && !heroHiddenRef.current) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    syncCanvasBackingSize();

    const stopDecoder = startHeroFrameBankDecoder(
      HERO_VIDEO_URL,
      (bank) => {
        bankRef.current = bank;
        syncCanvasBackingSize();
        needsDrawRef.current = true;
        wakeLoop();
      },
      () => {
        needsDrawRef.current = true;
        wakeLoop();
      }
    );

    const handlePointerMove = (e: PointerEvent) => {
      if (heroHiddenRef.current || scrollProgressRef.current > 0.04) return;
      targetRatioRef.current = computeCursorLookTarget(e.clientX, window.innerWidth);
      wakeLoop();
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (heroHiddenRef.current || scrollProgressRef.current > 0.04) return;
      const touch = e.touches[0];
      if (!touch) return;
      targetRatioRef.current = computeCursorLookTarget(
        touch.clientX,
        window.innerWidth
      );
      wakeLoop();
    };

    const handleResize = () => {
      syncCanvasBackingSize();
      wakeLoop();
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('resize', handleResize, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('resize', handleResize);
      stopDecoder();
    };
  }, []);

  // Scroll-driven camera dive into the TV-head figure's glowing right eye
  useEffect(() => {
    let rafId = 0;
    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    const updateScroll = () => {
      rafId = 0;
      const stage = stageRef.current;
      const section = sectionRef.current;
      const zoomWrap = bgZoomWrapRef.current;
      if (!stage || !section) return;

      const vw = Math.max(1, window.innerWidth);
      const vh = Math.max(1, window.innerHeight);
      const rect = stage.getBoundingClientRect();
      const scrollable = Math.max(1, stage.offsetHeight - vh);
      const progress = clampTime(-rect.top / scrollable, 0, 1);
      scrollProgressRef.current = progress;

      const mw = bankRef.current?.frameWidth || 1280;
      const mh = bankRef.current?.frameHeight || 724;
      const { eyeViewportPt: eyePt } = computeBottomCenteredHeroLayout(
        vw,
        vh,
        mw,
        mh,
        HERO_CENTER_POSE_EYE_POINT
      );

      const dxToCenter = vw / 2 - eyePt.x;
      const dyToCenter = vh / 2 - eyePt.y;
      const originX = (eyePt.x / vw) * 100;
      const originY = (eyePt.y / vh) * 100;

      const state = computeCrtEyeZoomState(
        progress,
        prefersReducedMotion ? 0 : dxToCenter,
        prefersReducedMotion ? 0 : dyToCenter
      );

      if (zoomWrap) {
        const effectiveScale = prefersReducedMotion ? 1 : state.scale;
        zoomWrap.style.transformOrigin = `${originX.toFixed(2)}% ${originY.toFixed(2)}%`;
        zoomWrap.style.transform = `translate3d(${state.translateX.toFixed(1)}px, ${state.translateY.toFixed(1)}px, 0) scale(${effectiveScale.toFixed(4)})`;
      }

      if (editorialCopyRef.current) {
        editorialCopyRef.current.style.opacity = String(state.chromeOpacity);
        editorialCopyRef.current.style.pointerEvents =
          state.chromeOpacity < 0.15 ? 'none' : 'auto';
        editorialCopyRef.current.style.transform = `translate3d(0, ${(
          state.chromeShiftPx * 0.45
        ).toFixed(1)}px, 0)`;
      }

      if (whiteBloomRef.current) {
        whiteBloomRef.current.style.opacity = String(state.whiteBloomOpacity);
      }

      const bloomActive = !state.hidden && state.whiteBloomOpacity >= 0.42;
      if (lastBloomActiveRef.current !== bloomActive) {
        lastBloomActiveRef.current = bloomActive;
        onWhiteBloomRef.current?.(bloomActive);
      }

      if (scrimRef.current) {
        scrimRef.current.style.opacity = String(state.chromeOpacity);
      }

      heroHiddenRef.current = state.hidden;
      section.style.opacity = String(state.overlayOpacity);
      section.style.pointerEvents = state.overlayOpacity < 0.05 ? 'none' : 'auto';
      section.style.visibility = state.hidden ? 'hidden' : 'visible';
    };

    const schedule = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(updateScroll);
    };

    updateScroll();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, []);

  return (
    <div
      ref={stageRef}
      className="relative z-30 h-[280vh] bg-transparent pointer-events-none"
    >
      <section
        ref={sectionRef}
        aria-label={t.ariaLabel}
        className="sticky top-0 h-screen overflow-hidden pointer-events-auto bg-[#5A5753] flex flex-col px-5 sm:px-8 md:px-12 pt-[78px] pb-7 sm:pb-8 md:py-0 md:pt-14"
        style={{
          fontFamily: isArabic
            ? "'Cairo', 'IBM Plex Sans Arabic', sans-serif"
            : "'Plus Jakarta Sans', 'Outfit', sans-serif",
        }}
      >
        {/* Single GPU canvas composite preserving eye-dive zoom & smooth 60-120fps mouse tracking */}
        <div
          ref={bgZoomWrapRef}
          className="fixed inset-0 z-0 pointer-events-none"
          style={{ willChange: 'transform' }}
        >
          <canvas
            ref={canvasRef}
            data-testid="hero-tv-canvas"
            aria-label={t.canvasAria}
            className="absolute inset-0 w-full h-full block"
          />
        </div>

        {/* Measured studio lighting scrim: edge legibility on inline-start corridor & mobile top/bottom without obscuring TV-head center */}
        <div
          ref={scrimRef}
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-10"
          style={{ willChange: 'opacity' }}
        >
          <div
            className="hidden md:block absolute inset-0"
            style={{
              background: isArabic
                ? 'linear-gradient(270deg, rgba(12,12,13,0.52) 0%, rgba(12,12,13,0.24) 26%, rgba(12,12,13,0) 48%), linear-gradient(180deg, rgba(12,12,13,0.34) 0%, rgba(12,12,13,0) 20%)'
                : 'linear-gradient(90deg, rgba(12,12,13,0.52) 0%, rgba(12,12,13,0.24) 26%, rgba(12,12,13,0) 48%), linear-gradient(180deg, rgba(12,12,13,0.34) 0%, rgba(12,12,13,0) 20%)',
            }}
          />
          <div
            className="md:hidden absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(12,12,13,0.56) 0%, rgba(12,12,13,0.28) 26%, rgba(12,12,13,0) 40%, rgba(12,12,13,0) 76%, rgba(10,10,11,0.78) 100%)',
            }}
          />
        </div>

        {/* Rebuilt Hero Editorial Composition: top plaster + bottom CTAs on mobile; unified mid-corridor lockup on desktop */}
        <div
          ref={editorialCopyRef}
          data-testid="hero-editorial-copy"
          className="relative z-20 w-full flex-1 flex flex-col justify-between md:justify-center md:gap-5 pointer-events-none"
          style={{ willChange: 'opacity, transform' }}
        >
          <div className="pointer-events-auto max-w-[335px] lg:max-w-[368px] xl:max-w-[392px] flex flex-col items-start gap-2 sm:gap-3.5">
            <p className="text-[12.5px] sm:text-[14px] font-medium tracking-[0.02em] text-white/80">
              {t.roleLabel}
            </p>

            <h1
              className="text-[25px] sm:text-[32px] lg:text-[38px] xl:text-[42px] font-semibold leading-[1.12] tracking-[-0.025em] text-white"
              style={{
                textWrap: 'balance',
                fontFamily: isArabic
                  ? "'Cairo', 'IBM Plex Sans Arabic', sans-serif"
                  : "'Outfit', 'Plus Jakarta Sans', sans-serif",
                textShadow: '0 2px 24px rgba(0, 0, 0, 0.24)',
              }}
            >
              {t.headline}
            </h1>

            <p className="text-[13px] sm:text-[14.5px] md:text-[15px] leading-[1.54] sm:leading-[1.58] text-white/85 font-normal max-w-[36ch]">
              {t.bio}
            </p>
          </div>

          <div className="pointer-events-auto flex flex-wrap items-center gap-2.5 sm:gap-3">
            <ContactButton
              variant="primary"
              testId="hero-see-work"
              label={t.seeMyWork}
              className="!px-4 !min-h-[42px] !text-[13px] sm:!px-6 sm:!min-h-[46px] sm:!text-[14px]"
              icon={<ArrowUpRight className="w-4 h-4 rtl:-scale-x-100" />}
              onClick={onSeeWork}
            />

            <ContactButton
              href="/Oussama-El-Assad-CV.pdf"
              download={t.cvFilename}
              variant="secondary"
              testId="hero-download-cv"
              label={t.downloadCv}
              className="!px-4 !min-h-[42px] !text-[13px] sm:!px-6 sm:!min-h-[46px] sm:!text-[14px]"
              icon={<Download className="w-4 h-4" />}
            />
          </div>
        </div>

        {/* Luminous white CRT eye bloom as scroll dives inside the right eye */}
        <div
          ref={whiteBloomRef}
          aria-hidden="true"
          className="fixed inset-0 z-30 pointer-events-none opacity-0"
          style={{
            background:
              'radial-gradient(circle at 50% 50%, #ffffff 0%, #fffdf9 44%, #fff6ec 74%, #ffffff 100%)',
            willChange: 'opacity',
          }}
        />
      </section>
    </div>
  );
}
