import { useEffect, useRef, useState } from 'react';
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
  const stageRef = useRef<HTMLDivElement>(null);
  const scrimRef = useRef<HTMLDivElement>(null);
  const editorialCopyRef = useRef<HTMLDivElement>(null);
  const eyeBloomRef = useRef<HTMLDivElement>(null);
  const eyeGreetingRef = useRef<HTMLParagraphElement>(null);
  const robotProgressRef = useRef(0);
  const heroSurfaceActiveRef = useRef(false);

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
      if (heroSurfaceActiveRef.current !== heroSurfaceActive) {
        heroSurfaceActiveRef.current = heroSurfaceActive;
        onHeroSurfaceChange?.(heroSurfaceActive);
      }

      robotProgressRef.current = stageProgress;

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
      if (eyeGreetingRef.current) {
        const greetingOpacity = clampTime((stageProgress - 0.94) / 0.06, 0, 1);
        eyeGreetingRef.current.style.opacity = String(greetingOpacity);
        eyeGreetingRef.current.style.transform =
          `translateY(${((1 - greetingOpacity) * 10).toFixed(1)}px)`;
      }
      if (eyeBloomRef.current && stageProgress < 0.7) {
        eyeBloomRef.current.style.opacity = '0';
        eyeBloomRef.current.style.clipPath = 'circle(0% at 50% 50%)';
      }
    };

    const schedule = () => {
      if (!rafId) rafId = window.requestAnimationFrame(updateScroll);
    };

    updateScroll();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      if (heroSurfaceActiveRef.current) onHeroSurfaceChange?.(false);
    };
  }, [onHeroSurfaceChange]);

  return (
    <div
      id="hero-stage"
      ref={stageRef}
      className="relative z-30 h-[200vh] bg-transparent pointer-events-none"
    >
      <section
        aria-label={t.ariaLabel}
        className="sticky top-0 h-screen overflow-hidden pointer-events-auto bg-[#aaa9a6] flex flex-col px-5 sm:px-8 md:px-12 pt-[78px] pb-7 sm:pb-8 md:py-0 md:pt-14"
        style={{
          fontFamily: isArabic
            ? "'Cairo', 'IBM Plex Sans Arabic', sans-serif"
            : "'Plus Jakarta Sans', 'Outfit', sans-serif",
        }}
      >
        <NovaRobot
          progressRef={robotProgressRef}
          ariaLabel={t.canvasAria}
          started={robotStarted}
          isSpeaking={robotSpeaking}
        />

        <div
          ref={scrimRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10"
          style={{ willChange: 'opacity' }}
        >
          <div
            className="hidden md:block absolute inset-0"
            style={{
              background: isArabic
                ? 'linear-gradient(270deg, rgba(239,237,233,0.78) 0%, rgba(239,237,233,0.44) 26%, rgba(239,237,233,0) 52%), linear-gradient(180deg, rgba(239,237,233,0.22) 0%, rgba(239,237,233,0) 24%)'
                : 'linear-gradient(90deg, rgba(239,237,233,0.78) 0%, rgba(239,237,233,0.44) 26%, rgba(239,237,233,0) 52%), linear-gradient(180deg, rgba(239,237,233,0.22) 0%, rgba(239,237,233,0) 24%)',
            }}
          />
          <div
            className="md:hidden absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(239,237,233,0.78) 0%, rgba(239,237,233,0.38) 23%, rgba(239,237,233,0) 45%, rgba(239,237,233,0) 76%, rgba(239,237,233,0.25) 100%)',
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
            onSeeProjects={onSeeProjects}
            onOpenContact={onOpenContact}
            onExperienceStateChange={setRobotStarted}
            onSpeakingChange={setRobotSpeaking}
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
        >
          <p
            ref={eyeGreetingRef}
            className="absolute inset-0 flex items-center justify-center px-6 text-center text-[#141414] text-2xl sm:text-4xl font-medium tracking-[-0.04em]"
            style={{ opacity: 0, willChange: 'opacity, transform' }}
          >
            Hello, Oussama.
          </p>
        </div>
      </section>
    </div>
  );
}
