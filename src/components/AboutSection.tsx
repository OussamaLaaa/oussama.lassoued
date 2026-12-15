import { useCallback, useEffect, useRef, useState, type MutableRefObject } from 'react';
import { clamp } from '../utils/phosphorMath';
import {
  computeAboutToWildStageState,
  WILD_LOCK_PROGRESS,
} from '../utils/wildPillMath';
import { SatinadeGallery, type SatinadeDiveHandle } from './satinade/SatinadeGallery';
import { WildPillReveal, type WildRevealPhase } from './WildPillReveal';
import { cancelActiveProgrammaticScroll, smoothScrollToY } from '../utils/scrollNav';
import type { AudioControlsHandle } from '../utils/audioControls';
import type { Locale } from '../utils/i18n';

export interface AboutSectionProps {
  locale: Locale;
  audioEnabled: boolean;
  audioControlsRef: MutableRefObject<AudioControlsHandle | null>;
  onSurfaceStateChange?: (state: {
    lightSurface: boolean;
    sheetOpen: boolean;
    roomActive?: boolean;
  }) => void;
  navigationHandleRef?: React.RefObject<((href: string) => void) | null>;
}

export function AboutSection({
  locale,
  audioEnabled,
  audioControlsRef,
  onSurfaceStateChange,
  navigationHandleRef,
}: AboutSectionProps) {
  const stageRef = useRef<HTMLElement>(null);
  const wildLayerRef = useRef<HTMLDivElement>(null);
  const wildPillRef = useRef<HTMLDivElement>(null);
  const wildLeftWordRef = useRef<HTMLSpanElement>(null);
  const wildRightWordRef = useRef<HTMLSpanElement>(null);
  const satinadePortalRef = useRef<HTMLDivElement>(null);
  const satinadeDiveHandleRef = useRef<SatinadeDiveHandle | null>(null);
  const satinadeResetViewRef = useRef<(() => void) | null>(null);
  const onSurfaceRef = useRef(onSurfaceStateChange);
  onSurfaceRef.current = onSurfaceStateChange;
  const lightSurfaceRef = useRef(false);
  const [satinadeSheetOpen, setSatinadeSheetOpen] = useState(false);

  const [wildTriggered, setWildTriggered] = useState(false);
  const [satinadeMounted, setSatinadeMounted] = useState(true);
  const [satinadeActive, setSatinadeActive] = useState(false);
  const [satinadeDiveOpen, setSatinadeDiveOpen] = useState(false);
  const [satinadePreviewUrl, setSatinadePreviewUrl] = useState<string | null>(null);

  // Refs for smart scroll lock during Wild reveal
  const wildRevealCompletedRef = useRef(false);
  const wildScrollLockActiveRef = useRef(false);
  const wildTriggeredRef = useRef(false);
  const programmaticBypassRef = useRef(false);

  const lockScrollForWild = useCallback(() => {
    if (wildScrollLockActiveRef.current || wildRevealCompletedRef.current) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      wildRevealCompletedRef.current = true;
      return;
    }

    const stage = stageRef.current;
    if (!stage) return;
    const vh = Math.max(1, window.innerHeight);
    const scrollable = Math.max(1, stage.offsetHeight - vh);
    const stageTop = window.scrollY + stage.getBoundingClientRect().top;
    const lockY = stageTop + scrollable * WILD_LOCK_PROGRESS;

    wildScrollLockActiveRef.current = true;
    document.body.style.overflow = 'hidden';
    window.scrollTo({ top: lockY, behavior: 'auto' });
  }, []);

  const unlockScrollAfterWild = useCallback(() => {
    if (!wildScrollLockActiveRef.current) return;
    wildScrollLockActiveRef.current = false;
    if (!satinadeActive) {
      document.body.style.overflow = '';
    }
  }, [satinadeActive]);

  const handleWildPhaseChange = useCallback(
    (phase: WildRevealPhase) => {
      if (phase === 'revealed') {
        wildRevealCompletedRef.current = true;
        unlockScrollAfterWild();
      }
    },
    [unlockScrollAfterWild]
  );

  // Intercept wheel / touchmove / scroll keys while Wild reveal animation is in progress
  useEffect(() => {
    const preventWhileWildAnimating = (e: Event) => {
      if (wildScrollLockActiveRef.current) {
        e.preventDefault();
      }
    };

    const preventKeyWhileWildAnimating = (e: KeyboardEvent) => {
      if (!wildScrollLockActiveRef.current) return;
      if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Space', ' '].includes(e.key)) {
        e.preventDefault();
      }
    };

    window.addEventListener('wheel', preventWhileWildAnimating, { passive: false });
    window.addEventListener('touchmove', preventWhileWildAnimating, { passive: false });
    window.addEventListener('keydown', preventKeyWhileWildAnimating);

    return () => {
      window.removeEventListener('wheel', preventWhileWildAnimating);
      window.removeEventListener('touchmove', preventWhileWildAnimating);
      window.removeEventListener('keydown', preventKeyWhileWildAnimating);
    };
  }, []);

  // Lock body scroll cleanly while full-screen Satinade Silk Room is active
  useEffect(() => {
    if (satinadeActive) {
      wildScrollLockActiveRef.current = false;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = '';
      };
    }
    if (!wildScrollLockActiveRef.current) {
      document.body.style.overflow = '';
    }
    return undefined;
  }, [satinadeActive]);

  const handleExitFromSatinade = useCallback(() => {
    document.body.style.overflow = '';
    setSatinadeActive(false);
    setSatinadeSheetOpen(false);

    const stage = stageRef.current;
    if (!stage) return;
    const vh = Math.max(1, window.innerHeight);
    const scrollable = Math.max(1, stage.offsetHeight - vh);
    const stageTop = window.scrollY + stage.getBoundingClientRect().top;
    const targetY = stageTop + scrollable * 0.78;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({
      top: Math.max(0, targetY),
      behavior: reduced ? 'auto' : 'smooth',
    });
  }, []);

  useEffect(() => {
    onSurfaceRef.current?.({
      lightSurface: lightSurfaceRef.current,
      sheetOpen: satinadeActive && satinadeSheetOpen,
      roomActive: satinadeActive,
    });
  }, [satinadeActive, satinadeSheetOpen]);

  useEffect(() => {
    if (!navigationHandleRef) return;
    navigationHandleRef.current = (href: string) => {
      // If jumping back to Projects while already inside Silk Room, return cleanly to the room view
      if (href === '#world-portal' && satinadeActive) {
        satinadeResetViewRef.current?.();
        setSatinadeSheetOpen(false);
        return;
      }

      // Release scroll locks, clear Satinade surface tone & close any open sheets before jumping
      const wasInSatinade = satinadeActive;
      satinadeResetViewRef.current?.();
      setSatinadeSheetOpen(false);
      wildScrollLockActiveRef.current = false;
      document.body.style.overflow = '';
      lightSurfaceRef.current = false;
      onSurfaceRef.current?.({ lightSurface: false, sheetOpen: false });

      if (href === '#top') {
        programmaticBypassRef.current = true;
        wildRevealCompletedRef.current = false;
        setSatinadeActive(false);
        smoothScrollToY(0, {
          instant: wasInSatinade,
          onComplete: () => {
            programmaticBypassRef.current = false;
          },
          onCancel: () => {
            programmaticBypassRef.current = false;
          },
        });
        return;
      }

      if (href === '#phosphor-statement') {
        programmaticBypassRef.current = true;
        wildRevealCompletedRef.current = false;
        setSatinadeActive(false);
        const phosphorEl = document.querySelector<HTMLElement>('#phosphor-statement');
        if (phosphorEl) {
          const vh = Math.max(1, window.innerHeight);
          const scrollable = Math.max(1, phosphorEl.offsetHeight - vh);
          const stageTop = window.scrollY + phosphorEl.getBoundingClientRect().top;
          smoothScrollToY(Math.max(0, stageTop + scrollable * 0.14), {
            instant: wasInSatinade,
            onComplete: () => {
              programmaticBypassRef.current = false;
            },
            onCancel: () => {
              programmaticBypassRef.current = false;
            },
          });
        }
        return;
      }

      if (href === '#world-portal') {
        programmaticBypassRef.current = false;
        const stage = stageRef.current;
        if (stage) {
          const vh = Math.max(1, window.innerHeight);
          const scrollable = Math.max(1, stage.offsetHeight - vh);
          const stageTop = window.scrollY + stage.getBoundingClientRect().top;
          smoothScrollToY(Math.max(0, stageTop + scrollable * WILD_LOCK_PROGRESS));
        }
      }
    };
    return () => {
      cancelActiveProgrammaticScroll();
      if (navigationHandleRef) navigationHandleRef.current = null;
    };
  }, [navigationHandleRef, satinadeActive]);

  useEffect(() => {
    let rafId = 0;

    const update = () => {
      rafId = 0;
      const stage = stageRef.current;
      if (!stage) return;

      const vw = Math.max(1, window.innerWidth);
      const vh = Math.max(1, window.innerHeight);
      const rect = stage.getBoundingClientRect();
      const scrollable = Math.max(1, stage.offsetHeight - vh);
      let p = clamp(-rect.top / scrollable, 0, 1);

      // Reset Wild lock cycle if user scrolls back up above the portal stage
      if (p < 0.03) {
        wildRevealCompletedRef.current = false;
        programmaticBypassRef.current = false;
        unlockScrollAfterWild();
      }

      // Engage smart scroll lock when crossing Wild threshold until reveal finishes
      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (
        p >= 0.095 &&
        p < 0.94 &&
        !wildRevealCompletedRef.current &&
        !programmaticBypassRef.current &&
        !reducedMotion
      ) {
        lockScrollForWild();
        p = WILD_LOCK_PROGRESS;
      }

      const state = computeAboutToWildStageState(p);

      // Layer 1: Wild pill reveal — zoom WI·[pill]·LD cleanly into the compact center pill
      if (wildLayerRef.current) {
        const showWild = state.wildOpacity > 0.01 && state.diveProgress < 0.99;
        wildLayerRef.current.style.opacity = String(state.wildOpacity);
        wildLayerRef.current.style.visibility = showWild ? 'visible' : 'hidden';
        wildLayerRef.current.style.pointerEvents =
          state.wildOpacity > 0.2 && state.diveProgress < 0.15 ? 'auto' : 'none';
        wildLayerRef.current.style.transform = `scale(${state.worldStageScale.toFixed(4)})`;
        wildLayerRef.current.style.transformOrigin = 'center center';
      }

      const isMobile = vw <= 720;
      if (wildLeftWordRef.current) {
        wildLeftWordRef.current.style.opacity = String(state.wildWordsOpacity);
        wildLeftWordRef.current.style.transform = isMobile
          ? `translate3d(0, ${-state.wildWordsOffsetPct}%, 0)`
          : `translate3d(${-state.wildWordsOffsetPct}%, 0, 0)`;
      }
      if (wildRightWordRef.current) {
        wildRightWordRef.current.style.opacity = String(state.wildWordsOpacity);
        wildRightWordRef.current.style.transform = isMobile
          ? `translate3d(0, ${state.wildWordsOffsetPct}%, 0)`
          : `translate3d(${state.wildWordsOffsetPct}%, 0, 0)`;
      }

      // Drive 3D dive camera imperatively without triggering React re-renders
      if (!state.satinadeActive) {
        satinadeDiveHandleRef.current?.setDiveProgress(state.diveProgress);
      }

      // Layer 2: Full-viewport Satinade portal stays strictly clipped inside pill until entered
      const portalEl = satinadePortalRef.current;
      if (portalEl) {
        if (state.satinadeActive) {
          portalEl.style.visibility = 'visible';
          portalEl.style.opacity = '1';
          portalEl.style.clipPath = 'none';
          portalEl.style.pointerEvents = 'auto';
        } else if (state.diveProgress > 0.002) {
          const pillEl = wildPillRef.current;
          const u = state.portalUnclipProgress;
          const pr = pillEl?.getBoundingClientRect();
          if (pr && pr.width > 4 && pr.height > 4) {
            const top = Math.max(0, pr.top * (1 - u));
            const right = Math.max(0, (vw - pr.right) * (1 - u));
            const bottom = Math.max(0, (vh - pr.bottom) * (1 - u));
            const left = Math.max(0, pr.left * (1 - u));
            const radius = Math.max(0, (Math.min(pr.width, pr.height) / 2) * (1 - u));
            portalEl.style.clipPath = `inset(${top.toFixed(1)}px ${right.toFixed(1)}px ${bottom.toFixed(1)}px ${left.toFixed(1)}px round ${radius.toFixed(1)}px)`;
          } else {
            const insetY = vh * 0.35 * (1 - u);
            const insetX = vw * 0.25 * (1 - u);
            const radius = 999 * (1 - u);
            portalEl.style.clipPath = `inset(${insetY.toFixed(1)}px ${insetX.toFixed(1)}px ${insetY.toFixed(1)}px ${insetX.toFixed(1)}px round ${radius.toFixed(1)}px)`;
          }
          const alpha = clamp(state.diveProgress / 0.1, 0, 1);
          portalEl.style.opacity = String(alpha);
          portalEl.style.visibility = 'visible';
          portalEl.style.pointerEvents = 'none';
        } else {
          portalEl.style.opacity = '0';
          portalEl.style.visibility = 'hidden';
          portalEl.style.clipPath = 'inset(50% 50% 50% 50% round 999px)';
          portalEl.style.pointerEvents = 'none';
        }
      }

      const nextLightSurface = state.wildOpacity > 0.01 && !state.satinadeActive;
      if (lightSurfaceRef.current !== nextLightSurface) {
        lightSurfaceRef.current = nextLightSurface;
        onSurfaceRef.current?.({
          lightSurface: nextLightSurface,
          sheetOpen: state.satinadeActive && satinadeSheetOpen,
        });
      }

      if (wildTriggeredRef.current !== state.wildTriggered) {
        wildTriggeredRef.current = state.wildTriggered;
        setWildTriggered(state.wildTriggered);
      }
      setSatinadeMounted((prev) => prev || state.satinadeMount);
      setSatinadeDiveOpen((prev) => {
        const next = state.diveProgress > 0.01;
        return prev === next ? prev : next;
      });
      setSatinadeActive((prev) => (prev === state.satinadeActive ? prev : state.satinadeActive));
    };

    const schedule = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      document.body.style.overflow = '';
    };
  }, [lockScrollForWild, unlockScrollAfterWild]);

  return (
    <section
      id="world-portal"
      ref={stageRef}
      aria-label="Wild portal and Lanterns Haunted Hall gallery"
      className="world-portal-light relative z-10 -mt-[100vh] h-[340vh] bg-[#fffdf9]"
      style={{ overflowX: 'clip' }}
    >
      <div className="sticky top-0 h-screen overflow-hidden bg-[#fffdf9]">
        {/* Layer 1: Pinned WILD split-word pill reveal showing Silk Room preview */}
        <div
          ref={wildLayerRef}
          className="absolute inset-0 z-20 opacity-0 pointer-events-none"
          style={{ visibility: 'hidden', willChange: 'opacity, transform' }}
        >
          <WildPillReveal
            active={wildTriggered}
            previewUrl={satinadePreviewUrl}
            pillRef={wildPillRef}
            leftWordRef={wildLeftWordRef}
            rightWordRef={wildRightWordRef}
            onPhaseChange={handleWildPhaseChange}
          />
        </div>
      </div>

      {/* Layer 2: Full-screen Satinade portal clipped inside center pill until entered */}
      <div
        ref={satinadePortalRef}
        className="fixed inset-0 z-[45] opacity-0 pointer-events-none"
        style={{
          visibility: 'hidden',
          clipPath: 'inset(50% 50% 50% 50% round 999px)',
        }}
      >
        <SatinadeGallery
          mounted={satinadeMounted}
          active={satinadeActive}
          locale={locale}
          audioEnabled={audioEnabled}
          audioControlsRef={audioControlsRef}
          diveOpen={satinadeDiveOpen}
          diveHandleRef={satinadeDiveHandleRef}
          onPreviewCapture={(url) => setSatinadePreviewUrl(url)}
          onExitToPortfolio={handleExitFromSatinade}
          onSheetOpenChange={setSatinadeSheetOpen}
          resetViewRef={satinadeResetViewRef}
        />
      </div>
    </section>
  );
}
