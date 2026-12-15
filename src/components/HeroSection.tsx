import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react';
import { LisaWelcome } from './LisaWelcome';
import { NovaRobot } from './NovaRobot';
import type { ContactPrefill } from './ContactModal';
import { clampTime } from '../utils/heroMotion';
import {
  TRANSLATIONS,
  type Locale,
} from '../utils/i18n';

interface HeroSectionProps {
  locale: Locale;
  onNavigate: (href: string) => void;
  onSeeProjects: () => void;
  onOpenContact: (topic?: string, prefill?: ContactPrefill) => void;
  onHeroSurfaceChange?: (active: boolean) => void;
}

export function HeroSection({
  locale,
  onNavigate,
  onSeeProjects,
  onOpenContact,
  onHeroSurfaceChange,
}: HeroSectionProps) {
  const t = TRANSLATIONS[locale].hero;
  const isArabic = locale === 'ar';

  const [robotStarted, setRobotStarted] = useState(false);
  const [robotSpeaking, setRobotSpeaking] = useState(false);
  const [sceneTheme, setSceneTheme] = useState<'light' | 'studio'>('light');
  const stageRef = useRef<HTMLDivElement>(null);
  const scrimRef = useRef<HTMLDivElement>(null);
  const editorialCopyRef = useRef<HTMLDivElement>(null);
  const eyeBloomRef = useRef<HTMLDivElement>(null);
  const robotProgressRef = useRef(0);
  const cinematicTransitionRef = useRef(false);
  const transitionFrameRef = useRef(0);
  const bodyOverflowRef = useRef<string | null>(null);
  const heroSurfaceActiveRef = useRef(false);
  const eyeTransitionCompletedRef = useRef(false);
  const touchStartYRef = useRef<number | null>(null);
  const skipDialogueRef = useRef<() => void>(() => {});

  const completeEyeTransition = useCallback(() => {
    if (!cinematicTransitionRef.current) return;
    if (transitionFrameRef.current) {
      window.cancelAnimationFrame(transitionFrameRef.current);
      transitionFrameRef.current = 0;
    }
    robotProgressRef.current = 1;
    cinematicTransitionRef.current = false;
    eyeTransitionCompletedRef.current = true;
    if (bodyOverflowRef.current !== null) {
      document.body.style.overflow = bodyOverflowRef.current;
      bodyOverflowRef.current = null;
    }
    onSeeProjects();
  }, [onSeeProjects]);

  const startEyeTransition = useCallback(() => {
    if (cinematicTransitionRef.current) return;

    cinematicTransitionRef.current = true;
    bodyOverflowRef.current = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const from = clampTime(robotProgressRef.current, 0, 1);
    const duration = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 0
      : 1800;
    let startTime = 0;
    const animate = (now: number) => {
      if (!startTime) startTime = now;
      const linear = duration ? clampTime((now - startTime) / duration, 0, 1) : 1;
      const eased =
        linear < 0.5
          ? 4 * linear * linear * linear
          : 1 - Math.pow(-2 * linear + 2, 3) / 2;
      robotProgressRef.current = from + (1 - from) * eased;

      if (linear < 1) {
        transitionFrameRef.current = window.requestAnimationFrame(animate);
        return;
      }

      completeEyeTransition();
    };

    transitionFrameRef.current = window.requestAnimationFrame(animate);
  }, [completeEyeTransition]);

  const setSkipDialogue = useCallback((handler: () => void) => {
    skipDialogueRef.current = handler;
  }, []);

  const handleSceneClick = useCallback(
    (event: MouseEvent<HTMLElement>) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (
        target.closest(
          'button, a, input, textarea, select, [role="button"], [contenteditable="true"]'
        )
      ) {
        return;
      }

      if (cinematicTransitionRef.current) {
        completeEyeTransition();
        return;
      }
      if (robotStarted) skipDialogueRef.current();
    },
    [completeEyeTransition, robotStarted]
  );

  useEffect(
    () => () => {
      if (transitionFrameRef.current) {
        window.cancelAnimationFrame(transitionFrameRef.current);
      }
      cinematicTransitionRef.current = false;
      if (bodyOverflowRef.current !== null) {
        document.body.style.overflow = bodyOverflowRef.current;
        bodyOverflowRef.current = null;
      }
    },
    []
  );

  useEffect(() => {
    let rafId = 0;

    const updateScroll = () => {
      rafId = 0;
      const stage = stageRef.current;
      if (!stage) return;

      const viewportHeight = Math.max(1, window.innerHeight);
      const scrollable = Math.max(1, stage.offsetHeight - viewportHeight);
      const stageRect = stage.getBoundingClientRect();
      const stageProgress = clampTime(-stageRect.top / scrollable, 0, 1);
      const heroSurfaceActive =
        stageRect.bottom > 0 && stageRect.top < viewportHeight;
      if (stageProgress <= 0.001 && !cinematicTransitionRef.current) {
        eyeTransitionCompletedRef.current = false;
      }
      if (heroSurfaceActiveRef.current !== heroSurfaceActive) {
        heroSurfaceActiveRef.current = heroSurfaceActive;
        onHeroSurfaceChange?.(heroSurfaceActive);
      }

      if (!cinematicTransitionRef.current) {
        robotProgressRef.current = stageProgress;
      }

      const fadeT = clampTime((stageProgress - 0.02) / 0.2, 0, 1);
      const chromeOpacity = 1 - fadeT * fadeT * (3 - 2 * fadeT);
      const shiftT = clampTime((stageProgress - 0.02) / 0.26, 0, 1);
      const chromeShift = shiftT * shiftT * (3 - 2 * shiftT) * 28;

      if (editorialCopyRef.current) {
        editorialCopyRef.current.style.opacity = String(chromeOpacity);
        editorialCopyRef.current.style.pointerEvents =
          chromeOpacity < 0.15 ? 'none' : 'auto';
        editorialCopyRef.current.style.transform =
          `translate3d(0, ${(chromeShift * 0.45).toFixed(1)}px, 0)`;
      }

      if (scrimRef.current) {
        scrimRef.current.style.opacity = String(chromeOpacity);
      }
      if (eyeBloomRef.current && stageProgress < 0.7) {
        eyeBloomRef.current.style.opacity = '0';
        eyeBloomRef.current.style.clipPath = 'circle(0% at 50% 50%)';
      }
    };

    const handleWheel = (event: WheelEvent) => {
      if (eyeTransitionCompletedRef.current) return;
      const stage = stageRef.current;
      if (!stage) return;
      const stageRect = stage.getBoundingClientRect();
      const heroSurfaceActive =
        stageRect.bottom > 0 && stageRect.top < window.innerHeight;
      heroSurfaceActiveRef.current = heroSurfaceActive;
      if (!heroSurfaceActive) return;
      if (!cinematicTransitionRef.current && event.deltaY <= 0) return;
      event.preventDefault();
      startEyeTransition();
    };

    const handleTouchStart = (event: TouchEvent) => {
      touchStartYRef.current = event.touches[0]?.clientY ?? null;
    };

    const handleTouchMove = (event: TouchEvent) => {
      const currentY = event.touches[0]?.clientY;
      const startY = touchStartYRef.current;
      if (currentY === undefined || startY === null) return;
      if (eyeTransitionCompletedRef.current) {
        touchStartYRef.current = currentY;
        return;
      }
      const movingDownPage = startY - currentY > 8;
      const stage = stageRef.current;
      const stageRect = stage?.getBoundingClientRect();
      const heroSurfaceActive = Boolean(
        stageRect && stageRect.bottom > 0 && stageRect.top < window.innerHeight
      );
      heroSurfaceActiveRef.current = heroSurfaceActive;
      if (!heroSurfaceActive || (!cinematicTransitionRef.current && !movingDownPage)) {
        touchStartYRef.current = currentY;
        return;
      }
      event.preventDefault();
      startEyeTransition();
      touchStartYRef.current = currentY;
    };

    const resetTouch = () => {
      touchStartYRef.current = null;
    };

    const schedule = () => {
      if (!rafId) rafId = window.requestAnimationFrame(updateScroll);
    };

    updateScroll();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
    window.addEventListener('wheel', handleWheel, { passive: false });
    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: false });
    window.addEventListener('touchend', resetTouch, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      window.removeEventListener('wheel', handleWheel);
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', resetTouch);
      if (heroSurfaceActiveRef.current) onHeroSurfaceChange?.(false);
    };
  }, [onHeroSurfaceChange, startEyeTransition]);

  return (
    <div
      id="hero-stage"
      ref={stageRef}
      className="relative z-30 h-[200vh] bg-transparent pointer-events-none"
    >
      <section
        aria-label={t.ariaLabel}
        onClick={handleSceneClick}
        data-scene-theme={sceneTheme}
        className={`hero-scene sticky top-0 h-screen overflow-hidden pointer-events-auto flex flex-col px-5 sm:px-8 md:px-12 pt-[78px] pb-7 sm:pb-8 md:py-0 md:pt-14 ${
          sceneTheme === 'light' ? 'bg-[#fffdf9]' : 'bg-[#898784]'
        }`}
        style={{
          fontFamily: isArabic
            ? "'Cairo', 'IBM Plex Sans Arabic', sans-serif"
            : "'Plus Jakarta Sans', 'Outfit', sans-serif",
        }}
      >
        <NovaRobot
          progressRef={robotProgressRef}
          cinematicTransitionRef={cinematicTransitionRef}
          ariaLabel={t.canvasAria}
          started={robotStarted}
          isSpeaking={robotSpeaking}
        />

        <div className="hero-theme-switch" role="group" aria-label={isArabic ? 'نمط الخلفية' : 'Background style'}>
          <button
            type="button"
            aria-pressed={sceneTheme === 'light'}
            onClick={() => setSceneTheme('light')}
          >
            {isArabic ? 'فاتح' : 'Light'}
          </button>
          <button
            type="button"
            aria-pressed={sceneTheme === 'studio'}
            onClick={() => setSceneTheme('studio')}
          >
            {isArabic ? 'استوديو' : 'Studio'}
          </button>
        </div>

        <div
          ref={scrimRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10"
          style={{ willChange: 'opacity' }}
        >
          <div
            className="hidden md:block absolute inset-0"
            style={{
              background:
                sceneTheme === 'studio'
                  ? 'none'
                  : isArabic
                    ? 'linear-gradient(270deg, rgba(239,237,233,0.78) 0%, rgba(239,237,233,0.44) 26%, rgba(239,237,233,0) 52%), linear-gradient(180deg, rgba(239,237,233,0.22) 0%, rgba(239,237,233,0) 24%)'
                    : 'linear-gradient(90deg, rgba(239,237,233,0.78) 0%, rgba(239,237,233,0.44) 26%, rgba(239,237,233,0) 52%), linear-gradient(180deg, rgba(239,237,233,0.22) 0%, rgba(239,237,233,0) 24%)',
            }}
          />
          <div
            className="md:hidden absolute inset-0"
            style={{
              background:
                sceneTheme === 'studio'
                  ? 'none'
                  : 'linear-gradient(180deg, rgba(239,237,233,0.78) 0%, rgba(239,237,233,0.38) 23%, rgba(239,237,233,0) 45%, rgba(239,237,233,0) 76%, rgba(239,237,233,0.25) 100%)',
            }}
          />
        </div>

        <div
          ref={editorialCopyRef}
          data-testid="hero-editorial-copy"
          className="absolute inset-0 z-20 pointer-events-none"
          style={{ willChange: 'opacity, transform' }}
        >
          <LisaWelcome
            locale={locale}
            onNavigate={onNavigate}
            onSeeProjects={startEyeTransition}
            onOpenContact={onOpenContact}
            onExperienceStateChange={setRobotStarted}
            onSpeakingChange={setRobotSpeaking}
            onSkipCurrentChange={setSkipDialogue}
          />
        </div>

        <div
          ref={eyeBloomRef}
          className="hero-eye-bloom absolute inset-0 z-30 pointer-events-none opacity-0"
          aria-hidden="true"
          style={{
            background: '#fffdf9',
            clipPath: 'circle(0% at 50% 50%)',
            willChange: 'clip-path, opacity',
          }}
        />
      </section>
    </div>
  );
}
