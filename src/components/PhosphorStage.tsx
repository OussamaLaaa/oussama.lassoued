import { useEffect, useRef } from 'react';
import {
  computeManifestoAutoplayProgress,
  computeManifestoFontSizePx,
  computeManifestoStageState,
  computeManifestoTrackX,
  computeSpriteCropStyle,
  isTidewellMobile,
  MANIFESTO_AUTOPLAY_DURATION_MS,
  STICKER_CROPS,
  TIDEWELL_STICKER_SHEET_URL,
} from '../utils/manifestoMath';
import { TRANSLATIONS, type Locale } from '../utils/i18n';
import { clamp } from '../utils/phosphorMath';

const CONCH_STYLE = computeSpriteCropStyle(STICKER_CROPS.conch);
const PEARL_STYLE = computeSpriteCropStyle(STICKER_CROPS.pearl);
const CAPSULE_STYLE = computeSpriteCropStyle(STICKER_CROPS.capsule);

interface ManifestoWordProps {
  text: string;
  locale: Locale;
  muted?: boolean;
  registerReveal: (el: HTMLElement | null) => void;
}

function ManifestoWord({
  text,
  locale,
  muted = false,
  registerReveal,
}: ManifestoWordProps) {
  return (
    <span
      ref={registerReveal}
      className={`manifesto-word inline-block whitespace-nowrap ${
        muted ? 'manifesto-grey-glow' : 'manifesto-yellow-glow'
      }`}
    >
      {locale === 'ar' ? (
        <span className="manifesto-char" style={{ ['--char-idx' as string]: 0 }}>
          {text}
        </span>
      ) : (
        Array.from(text).map((ch, idx) => (
          <span
            key={idx}
            className="manifesto-char"
            style={{ ['--char-idx' as string]: idx }}
          >
            {ch === ' ' ? '\u00A0' : ch}
          </span>
        ))
      )}
    </span>
  );
}

function SparkleIcon({ registerReveal }: { registerReveal: (el: HTMLElement | null) => void }) {
  return (
    <svg
      ref={registerReveal as unknown as React.Ref<SVGSVGElement>}
      viewBox="0 0 20 20"
      fill="currentColor"
      aria-hidden="true"
      className="manifesto-pop shrink-0 text-[#d28a43]"
      style={{
        width: '0.34em',
        height: '0.34em',
        ['--rest-rot' as string]: '0deg',
        filter: 'drop-shadow(0 0 8px rgba(255, 224, 130, 0.35))',
      }}
    >
      <path d="M10 0c.8 5.6 3.6 8.6 10 10-6.4 1.4-9.2 4.4-10 10-.8-5.6-3.6-8.6-10-10 6.4-1.4 9.2-4.4 10-10z" />
    </svg>
  );
}

interface TrinketProps {
  cropStyle: { backgroundSize: string; backgroundPosition: string };
  widthEm: number;
  aspectRatio: number;
  rotateDeg: number;
  registerReveal: (el: HTMLElement | null) => void;
}

function CoastalTrinket({
  cropStyle,
  widthEm,
  aspectRatio,
  rotateDeg,
  registerReveal,
}: TrinketProps) {
  return (
    <span
      ref={registerReveal}
      aria-hidden="true"
      className="manifesto-pop inline-block shrink-0 bg-no-repeat"
      style={{
        width: `${widthEm}em`,
        height: `${(widthEm / aspectRatio).toFixed(3)}em`,
        backgroundImage: `url(${TIDEWELL_STICKER_SHEET_URL})`,
        backgroundSize: cropStyle.backgroundSize,
        backgroundPosition: cropStyle.backgroundPosition,
        ['--rest-rot' as string]: `${rotateDeg}deg`,
        filter: 'drop-shadow(0 0.14em 0.28em rgba(0, 0, 0, 0.45))',
      }}
    />
  );
}

interface StickerLabelProps {
  text: string;
  bg: string;
  rotateDeg: number;
  small?: boolean;
  dot?: boolean;
  registerReveal: (el: HTMLElement | null) => void;
  extraStyle?: React.CSSProperties;
}

function StickerLabel({
  text,
  bg,
  rotateDeg,
  small = false,
  dot = false,
  registerReveal,
  extraStyle,
}: StickerLabelProps) {
  return (
    <span
      ref={registerReveal}
      className="manifesto-pop relative inline-flex items-center justify-center whitespace-nowrap select-none font-medium text-[#1F2430]"
      style={{
        fontSize: small ? 'calc(0.24 * var(--mfs))' : 'calc(0.42 * var(--mfs))',
        padding: small ? '0.3em 0.6em' : '0.28em 0.62em 0.3em',
        borderRadius: '0.16em',
        lineHeight: 1.05,
        letterSpacing: '-0.02em',
        backgroundColor: bg,
        boxShadow: '0 0.12em 0.3em rgba(0, 0, 0, 0.35)',
        ['--rest-rot' as string]: `${rotateDeg}deg`,
        ...extraStyle,
      }}
    >
      {text}
      {dot && (
        <span
          aria-hidden="true"
          className="absolute top-[0.2em] right-[0.22em] w-[0.16em] h-[0.16em] rounded-full bg-[#1F2430]"
        />
      )}
    </span>
  );
}

export interface PhosphorStageProps {
  locale?: Locale;
  onFlashSurfaceChange?: (active: boolean) => void;
  autoAdvance?: boolean;
  onAutoAdvanceComplete?: () => void;
}

export function PhosphorStage({
  locale = 'en',
  onFlashSurfaceChange,
  autoAdvance = false,
  onAutoAdvanceComplete,
}: PhosphorStageProps = {}) {
  const m = TRANSLATIONS[locale].manifesto;
  const mp = m.phrases;
  const stageWrapRef = useRef<HTMLDivElement>(null);
  const stickyStageRef = useRef<HTMLDivElement>(null);
  const flickerOverlayRef = useRef<HTMLDivElement>(null);
  const trackWrapRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const onFlashRef = useRef(onFlashSurfaceChange);
  onFlashRef.current = onFlashSurfaceChange;
  const onAutoAdvanceCompleteRef = useRef(onAutoAdvanceComplete);
  onAutoAdvanceCompleteRef.current = onAutoAdvanceComplete;
  const lastFlashActiveRef = useRef(false);
  const autoProgressRef = useRef<number | null>(null);

  const revealElsRef = useRef<HTMLElement[]>([]);
  revealElsRef.current = [];
  const registerReveal = (el: HTMLElement | null) => {
    if (el && !revealElsRef.current.includes(el)) {
      revealElsRef.current.push(el);
    }
  };

  useEffect(() => {
    let rafId = 0;
    let autoAdvanceRafId = 0;
    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    const update = () => {
      rafId = 0;
      const stageWrap = stageWrapRef.current;
      const sticky = stickyStageRef.current;
      const track = trackRef.current;
      if (!stageWrap || !sticky || !track) return;

      const vw = Math.max(1, window.innerWidth);
      const vh = Math.max(1, window.innerHeight);
      const isMobile = isTidewellMobile(vw, vh);
      const mfs = computeManifestoFontSizePx(vw, vh);
      sticky.style.setProperty('--mfs', `${mfs.toFixed(2)}px`);

      const rect = stageWrap.getBoundingClientRect();
      const scrollable = Math.max(1, stageWrap.offsetHeight - vh);
      const scrollProgress = clamp(-rect.top / scrollable, 0, 1);
      const p = autoProgressRef.current ?? scrollProgress;

      const state = computeManifestoStageState(p);
      const visible = p < 0.992;
      sticky.style.visibility = visible ? 'visible' : 'hidden';
      sticky.style.pointerEvents = visible ? 'auto' : 'none';

      // Pure screen-wide strobe/flicker flash Glitch right upon entering from white eye
      const flashOp = prefersReducedMotion ? 0 : state.flickerFlashOpacity;
      if (flickerOverlayRef.current) {
        flickerOverlayRef.current.style.opacity = flashOp.toFixed(3);
        flickerOverlayRef.current.style.visibility = flashOp > 0.01 ? 'visible' : 'hidden';
      }

      const flashBright = visible && p > 0.005 && flashOp >= 0.55;
      if (lastFlashActiveRef.current !== flashBright) {
        lastFlashActiveRef.current = flashBright;
        onFlashRef.current?.(flashBright);
      }

      if (trackWrapRef.current) {
        trackWrapRef.current.style.opacity = prefersReducedMotion
          ? String(1 - clamp((p - 0.9) / 0.1, 0, 1))
          : state.trackOpacity.toFixed(3);
        trackWrapRef.current.style.transform =
          !prefersReducedMotion && Math.abs(state.flickerJitterPx) > 0.1
            ? `translate3d(${state.flickerJitterPx.toFixed(1)}px, 0, 0)`
            : 'translate3d(0, 0, 0)';
      }

      const trackWidth = track.scrollWidth;
      const tx = computeManifestoTrackX(state.trackProgress, vw, trackWidth, isMobile);
      track.style.transform = `translate3d(${tx.toFixed(1)}px, -50%, 0)`;

      // Per-item threshold reveal as words/stickers enter the viewport horizontally
      const thresholdX = vw * (isMobile ? 0.92 : 0.86);
      const sectionNearViewport = rect.top <= vh * 0.2 && rect.bottom >= 0;

      if (prefersReducedMotion) {
        for (const el of revealElsRef.current) {
          el.classList.add('is-revealed');
        }
      } else if (sectionNearViewport && state.active) {
        for (const el of revealElsRef.current) {
          if (el.classList.contains('is-revealed')) continue;
          const r = el.getBoundingClientRect();
          if (r.left < thresholdX) {
            el.classList.add('is-revealed');
          }
        }
      }
    };

    const schedule = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });

    if (autoAdvance) {
      const duration = prefersReducedMotion ? 0 : MANIFESTO_AUTOPLAY_DURATION_MS;
      let startTime = 0;
      const advance = (now: number) => {
        if (!startTime) startTime = now;
        const elapsed = duration ? now - startTime : duration;
        autoProgressRef.current = computeManifestoAutoplayProgress(elapsed, duration);
        update();

        if (elapsed < duration) {
          autoAdvanceRafId = window.requestAnimationFrame(advance);
          return;
        }

        autoProgressRef.current = null;
        onAutoAdvanceCompleteRef.current?.();
      };

      autoAdvanceRafId = window.requestAnimationFrame(advance);
    }

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      if (autoAdvanceRafId) window.cancelAnimationFrame(autoAdvanceRafId);
      autoProgressRef.current = null;
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [autoAdvance]);

  return (
    <section
      id="phosphor-statement"
      ref={stageWrapRef}
      aria-label={m.ariaLabel}
      className="relative z-20 -mt-[100vh] h-[520vh] bg-transparent pointer-events-none"
    >
      <div
        ref={stickyStageRef}
        className="sticky top-0 h-screen overflow-hidden bg-[#fffdf9]"
        style={{
          fontFamily:
            locale === 'ar'
              ? "'Cairo', 'IBM Plex Sans Arabic', sans-serif"
              : "'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif",
        }}
      >
        {/* Subtle luminous white phosphor flicker flash (Glitch وميض — zero bar shapes) */}
        <div
          ref={flickerOverlayRef}
          aria-hidden="true"
          className="absolute inset-0 z-30 pointer-events-none opacity-0"
          style={{
            background:
              'radial-gradient(ellipse at 50% 50%, #ffffff 0%, #fffaf0 65%, #f6eed8 100%)',
          }}
        />

        {/* Horizontal Manifesto Track (keeps mathematical LTR conveyor belt in both FR and AR) */}
        <div
          ref={trackWrapRef}
          dir="ltr"
          className="relative z-10 w-full h-full opacity-0"
          style={{ willChange: 'opacity, transform' }}
        >
          <div
            ref={trackRef}
            className="absolute left-0 top-1/2 flex flex-row items-center whitespace-nowrap font-medium tracking-[-0.03em]"
            style={{
              fontSize: 'var(--mfs)',
              gap: '0.32em',
              lineHeight: 1.05,
              willChange: 'transform',
            }}
          >
            {/* 1. Intro block + tilted floating stickers */}
            <div
              className="relative flex flex-col shrink-0"
              style={{ fontSize: '0.72em', gap: '0.26em', marginRight: '0.2em' }}
            >
              <div className="flex items-center" style={{ gap: '0.28em' }}>
                <ManifestoWord text={mp.designing} locale={locale} muted registerReveal={registerReveal} />
                <ManifestoWord text={mp.motion} locale={locale} registerReveal={registerReveal} />
              </div>
              <div className="flex items-center" style={{ gap: '0.28em' }}>
                <ManifestoWord text={mp.thatMoves} locale={locale} registerReveal={registerReveal} />
                <ManifestoWord text={mp.people} locale={locale} muted registerReveal={registerReveal} />
              </div>

              <StickerLabel
                text={mp.stickerStudio}
                bg="#EFCEBE"
                rotateDeg={-6}
                small
                registerReveal={registerReveal}
                extraStyle={{ position: 'absolute', top: '-2.6em', left: '0' }}
              />
              <StickerLabel
                text={mp.stickerTide}
                bg="#EBC9AE"
                rotateDeg={-4}
                small
                registerReveal={registerReveal}
                extraStyle={{ position: 'absolute', top: '-3em', left: '10.2em' }}
              />
              <StickerLabel
                text={mp.stickerCoast}
                bg="#BAD9E6"
                rotateDeg={4}
                small
                registerReveal={registerReveal}
                extraStyle={{ position: 'absolute', bottom: '-2.8em', left: '1.8em' }}
              />
            </div>

            {/* 2. Conch shell */}
            <CoastalTrinket
              cropStyle={CONCH_STYLE}
              widthEm={1.25}
              aspectRatio={1.066}
              rotateDeg={-12}
              registerReveal={registerReveal}
            />

            {/* 3. Crafting */}
            <ManifestoWord text={mp.crafting} locale={locale} muted registerReveal={registerReveal} />

            {/* 4. Vertical stack stickers */}
            <div className="inline-flex flex-col items-start shrink-0" style={{ gap: '0.08em' }}>
              <StickerLabel
                text={mp.stickerTidal}
                bg="#DDAD95"
                rotateDeg={-8}
                dot
                registerReveal={registerReveal}
              />
              <StickerLabel
                text={mp.stickerImmersive}
                bg="#B0AEC6"
                rotateDeg={6}
                small
                registerReveal={registerReveal}
              />
            </div>

            {/* 5. animation experiences */}
            <ManifestoWord text={mp.animation} locale={locale} muted registerReveal={registerReveal} />
            <ManifestoWord text={mp.experiences} locale={locale} registerReveal={registerReveal} />

            {/* 6. Sparkle + pearl */}
            <SparkleIcon registerReveal={registerReveal} />
            <CoastalTrinket
              cropStyle={PEARL_STYLE}
              widthEm={0.8}
              aspectRatio={0.98}
              rotateDeg={0}
              registerReveal={registerReveal}
            />

            {/* 7. Middle phrase */}
            <ManifestoWord text={mp.the} locale={locale} registerReveal={registerReveal} />
            <ManifestoWord text={mp.ocean} locale={locale} registerReveal={registerReveal} />
            <ManifestoWord text={mp.dash} locale={locale} muted registerReveal={registerReveal} />
            <ManifestoWord text={mp.isWord} locale={locale} muted registerReveal={registerReveal} />
            <ManifestoWord text={mp.aWord} locale={locale} muted registerReveal={registerReveal} />

            {/* 8. Stickers + shells */}
            <StickerLabel
              text={mp.stickerTidal}
              bg="#EFCEBE"
              rotateDeg={-8}
              registerReveal={registerReveal}
            />
            <CoastalTrinket
              cropStyle={CONCH_STYLE}
              widthEm={1.05}
              aspectRatio={1.066}
              rotateDeg={10}
              registerReveal={registerReveal}
            />
            <CoastalTrinket
              cropStyle={PEARL_STYLE}
              widthEm={0.5}
              aspectRatio={0.98}
              rotateDeg={0}
              registerReveal={registerReveal}
            />
            <SparkleIcon registerReveal={registerReveal} />
            <StickerLabel
              text={mp.stickerCoastal}
              bg="#B0AEC6"
              rotateDeg={3}
              registerReveal={registerReveal}
            />

            {/* 9. Connectors + sticker + capsule */}
            <ManifestoWord text={mp.andWord} locale={locale} muted registerReveal={registerReveal} />
            <ManifestoWord text={mp.aWord} locale={locale} muted registerReveal={registerReveal} />
            <StickerLabel
              text={mp.stickerDrift}
              bg="#BAD9E6"
              rotateDeg={-10}
              registerReveal={registerReveal}
            />
            <CoastalTrinket
              cropStyle={CAPSULE_STYLE}
              widthEm={1.05}
              aspectRatio={2.365}
              rotateDeg={-8}
              registerReveal={registerReveal}
            />

            {/* 10. Closing manifesto phrase + 30vw spacer */}
            <ManifestoWord text={mp.atelier} locale={locale} registerReveal={registerReveal} />
            <ManifestoWord text={mp.that} locale={locale} registerReveal={registerReveal} />
            <ManifestoWord text={mp.brings} locale={locale} registerReveal={registerReveal} />
            <ManifestoWord text={mp.brands} locale={locale} registerReveal={registerReveal} />
            <ManifestoWord text={mp.stories} locale={locale} registerReveal={registerReveal} />
            <ManifestoWord text={mp.andWord} locale={locale} muted registerReveal={registerReveal} />
            <ManifestoWord text={mp.experiences2} locale={locale} registerReveal={registerReveal} />
            <ManifestoWord text={mp.toWord} locale={locale} muted registerReveal={registerReveal} />
            <ManifestoWord text={mp.life} locale={locale} muted registerReveal={registerReveal} />
            <ManifestoWord text={mp.through} locale={locale} muted registerReveal={registerReveal} />
            <ManifestoWord text={mp.art} locale={locale} registerReveal={registerReveal} />
            <ManifestoWord text={mp.design} locale={locale} registerReveal={registerReveal} />
            <ManifestoWord text={mp.andWord} locale={locale} muted registerReveal={registerReveal} />
            <ManifestoWord text={mp.technology} locale={locale} registerReveal={registerReveal} />

            <span aria-hidden="true" className="inline-block shrink-0 w-[30vw]" />
          </div>
        </div>
      </div>
    </section>
  );
}
