import { useCallback, useEffect, useRef, useState } from 'react';
import {
  CRT_PHOSPHOR_STILL_URL,
  WORKSHOP_DIVE_VIDEO_URL,
  WORKSHOP_LOOP_VIDEO_URL,
  WORKSHOP_POSTER_URL,
} from '../data/phosphorData';
import {
  clamp,
  computeCoverRectPlacement,
  computeWorkshopHeroState,
  type CoverRectPlacement,
} from '../utils/phosphorMath';
const BOOT_LINES = [
  'booting creative tools...',
  'loading portfolio...',
  'ready.',
] as const;

export function PhosphorWorkshopHero() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLElement>(null);
  const cameraZoomRef = useRef<HTMLDivElement>(null);
  const loopLayerRef = useRef<HTMLDivElement>(null);
  const loopVideoRef = useRef<HTMLVideoElement>(null);
  const diveWrapRef = useRef<HTMLDivElement>(null);
  const diveVideoRef = useRef<HTMLVideoElement>(null);
  const shadeRef = useRef<HTMLDivElement>(null);
  const stillFadeRef = useRef<HTMLDivElement>(null);
  const bootBoxRef = useRef<HTMLDivElement>(null);
  const enterBtnRef = useRef<HTMLButtonElement>(null);
  const cursorBubbleRef = useRef<HTMLDivElement>(null);

  const diveModeRef = useRef<'idle' | 'diving' | 'done'>('idle');
  const diveTimerRef = useRef<number>(0);

  const [bootActive, setBootActive] = useState(false);
  const [typedCounts, setTypedCounts] = useState<[number, number, number]>([0, 0, 0]);
  const [cursorVisible, setCursorVisible] = useState(false);
  const [bootPlacement, setBootPlacement] = useState<CoverRectPlacement>(() =>
    computeCoverRectPlacement(
      typeof window !== 'undefined' ? window.innerWidth : 1440,
      typeof window !== 'undefined' ? window.innerHeight : 900
    )
  );

  const getStageScrollTarget = useCallback(() => {
    const wrap = wrapRef.current;
    if (!wrap) return 0;
    const wrapTop = wrap.getBoundingClientRect().top + window.scrollY;
    return Math.round(wrapTop + Math.max(0, wrap.offsetHeight - window.innerHeight));
  }, []);

  const applyVisualProgress = useCallback((p: number) => {
    const state = computeWorkshopHeroState(p);

    if (cameraZoomRef.current) {
      cameraZoomRef.current.style.transform = `scale(${state.zoomScale})`;
    }
    if (bootBoxRef.current) {
      bootBoxRef.current.style.opacity = String(state.bootOpacity);
    }
    if (stillFadeRef.current) {
      stillFadeRef.current.style.opacity = String(state.stillOpacity);
    }
    if (enterBtnRef.current) {
      enterBtnRef.current.style.pointerEvents = p > 0.15 ? 'none' : 'auto';
    }
    if (stageRef.current) {
      stageRef.current.style.opacity = String(state.overlayOpacity);
      const hidden = state.overlayOpacity < 0.03;
      stageRef.current.style.visibility = hidden ? 'hidden' : 'visible';
      stageRef.current.style.pointerEvents = state.overlayOpacity < 0.05 ? 'none' : 'auto';
      if (hidden && loopVideoRef.current && !loopVideoRef.current.paused) {
        loopVideoRef.current.pause();
      } else if (!hidden && diveModeRef.current === 'idle' && loopVideoRef.current?.paused) {
        loopVideoRef.current.play().catch(() => {});
      }
    }
  }, []);

  // Recompute CRT monitor boot-text placement on resize
  useEffect(() => {
    const syncPlacement = () => {
      setBootPlacement(computeCoverRectPlacement(window.innerWidth, window.innerHeight));
    };
    syncPlacement();
    window.addEventListener('resize', syncPlacement, { passive: true });
    return () => window.removeEventListener('resize', syncPlacement);
  }, []);

  // Type CRT boot lines onto the workshop monitor screen
  useEffect(() => {
    if (!bootActive) return;

    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    if (prefersReducedMotion) {
      setTypedCounts([BOOT_LINES[0].length, BOOT_LINES[1].length, BOOT_LINES[2].length]);
      return;
    }

    let cancelled = false;
    let timerId = 0;
    let lineIdx = 0;
    let charIdx = 0;

    setTypedCounts([0, 0, 0]);

    const step = () => {
      if (cancelled) return;
      const line = BOOT_LINES[lineIdx];
      if (!line) return;

      if (charIdx < line.length) {
        charIdx += 1;
        setTypedCounts((prev) => {
          const next: [number, number, number] = [...prev] as [number, number, number];
          next[lineIdx] = charIdx;
          return next;
        });
        timerId = window.setTimeout(step, 34);
      } else if (lineIdx < BOOT_LINES.length - 1) {
        lineIdx += 1;
        charIdx = 0;
        timerId = window.setTimeout(step, 260);
      }
    };

    timerId = window.setTimeout(step, 220);

    return () => {
      cancelled = true;
      window.clearTimeout(timerId);
    };
  }, [bootActive]);

  // Scroll sync between Oussama eye-zoom exit and CRT workshop stage
  useEffect(() => {
    let rafId = 0;

    const update = () => {
      rafId = 0;
      const wrap = wrapRef.current;
      if (!wrap) return;

      const rect = wrap.getBoundingClientRect();
      const scrollable = Math.max(1, wrap.offsetHeight - window.innerHeight);
      const p = clamp(-rect.top / scrollable, 0, 1);

      if (rect.top <= window.innerHeight * 0.15 && p < 0.9) {
        setBootActive(true);
      }

      if (diveModeRef.current === 'diving') return;

      if (diveModeRef.current === 'done' && p < 0.88) {
        diveModeRef.current = 'idle';
        if (diveWrapRef.current) {
          diveWrapRef.current.style.opacity = '0';
        }
        if (diveVideoRef.current) {
          diveVideoRef.current.pause();
          diveVideoRef.current.currentTime = 0;
        }
        loopVideoRef.current?.play().catch(() => {});
      }

      applyVisualProgress(p);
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
      if (diveTimerRef.current) window.clearTimeout(diveTimerRef.current);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [applyVisualProgress]);

  // Desktop custom "CLICK TO ENTER" pill
  useEffect(() => {
    const stage = stageRef.current;
    const bubble = cursorBubbleRef.current;
    if (!stage || !bubble) return;

    const isTouch = window.matchMedia('(pointer: coarse)').matches;
    if (isTouch || window.innerWidth < 991) return;

    let targetX = window.innerWidth / 2;
    let targetY = window.innerHeight / 2;
    let curX = targetX;
    let curY = targetY;
    let rafId = 0;
    let active = false;

    const tick = () => {
      curX += (targetX - curX) * 0.16;
      curY += (targetY - curY) * 0.16;
      bubble.style.transform = `translate3d(${curX + 18}px, ${curY + 18}px, 0) scale(${
        active ? 1 : 0.65
      })`;
      if (active) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        rafId = 0;
      }
    };

    const onMove = (e: PointerEvent) => {
      if (window.innerWidth < 991 || diveModeRef.current !== 'idle') {
        active = false;
        setCursorVisible(false);
        return;
      }
      targetX = e.clientX;
      targetY = e.clientY;
      if (!active) {
        active = true;
        setCursorVisible(true);
        if (!rafId) rafId = window.requestAnimationFrame(tick);
      }
    };

    const onLeave = () => {
      active = false;
      setCursorVisible(false);
    };

    stage.addEventListener('pointermove', onMove, { passive: true });
    stage.addEventListener('pointerleave', onLeave);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      stage.removeEventListener('pointermove', onMove);
      stage.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  const handleEnterDive = () => {
    if (diveModeRef.current !== 'idle') return;
    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    if (prefersReducedMotion) {
      diveModeRef.current = 'done';
      setCursorVisible(false);
      applyVisualProgress(1);
      window.scrollTo({ top: getStageScrollTarget(), behavior: 'auto' });
      return;
    }

    diveModeRef.current = 'diving';
    setCursorVisible(false);

    if (enterBtnRef.current) enterBtnRef.current.style.pointerEvents = 'none';
    if (bootBoxRef.current) {
      bootBoxRef.current.style.transition = 'opacity 0.35s ease-out';
      bootBoxRef.current.style.opacity = '0';
    }

    if (diveWrapRef.current) {
      diveWrapRef.current.style.transition = 'opacity 0.45s ease-in-out';
      diveWrapRef.current.style.opacity = '1';
    }
    if (shadeRef.current) {
      shadeRef.current.style.opacity = '1';
      window.setTimeout(() => {
        if (shadeRef.current && diveModeRef.current === 'diving') {
          shadeRef.current.style.transition = 'opacity 1.6s ease-in-out';
          shadeRef.current.style.opacity = '0';
        }
      }, 280);
    }

    const diveVid = diveVideoRef.current;
    if (diveVid) {
      diveVid.currentTime = 0;
      diveVid.play().catch(() => {});
    }

    // Smoothly transition into the CRT phosphor still & statement stage
    diveTimerRef.current = window.setTimeout(() => {
      if (diveModeRef.current !== 'diving') return;
      if (stillFadeRef.current) {
        stillFadeRef.current.style.transition = 'opacity 0.85s ease-in-out';
        stillFadeRef.current.style.opacity = '1';
      }
    }, 2400);

    window.setTimeout(() => {
      if (diveModeRef.current !== 'diving') return;
      const targetY = getStageScrollTarget();
      window.scrollTo({ top: targetY, behavior: 'auto' });
      diveModeRef.current = 'done';
      if (bootBoxRef.current) bootBoxRef.current.style.transition = '';
      if (stillFadeRef.current) stillFadeRef.current.style.transition = '';
      if (diveWrapRef.current) {
        diveWrapRef.current.style.transition = '';
        diveWrapRef.current.style.opacity = '0';
      }
      applyVisualProgress(1);
    }, 3300);
  };

  const activeLineIdx =
    typedCounts[0] < BOOT_LINES[0].length
      ? 0
      : typedCounts[1] < BOOT_LINES[1].length
        ? 1
        : 2;

  return (
    <div
      id="phosphor-workshop"
      ref={wrapRef}
      className="relative z-20 -mt-[100vh] h-[240vh] bg-transparent pointer-events-none"
    >
      <section
        ref={stageRef}
        aria-label="Creative workshop CRT entrance"
        className="sticky top-0 h-screen overflow-hidden bg-[#0b0908]"
      >
        {/* Camera zoom rig targeting the desk CRT monitor */}
        <div
          ref={cameraZoomRef}
          className="absolute inset-0"
          style={{ transformOrigin: '50% 46%', willChange: 'transform' }}
        >
          {/* Layer 1: Workshop loop video + gradient vignette + grain */}
          <div ref={loopLayerRef} className="absolute inset-0">
            <video
              ref={loopVideoRef}
              src={WORKSHOP_LOOP_VIDEO_URL}
              poster={WORKSHOP_POSTER_URL}
              muted
              loop
              playsInline
              autoPlay
              preload="auto"
              className="w-full h-full object-cover"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 pointer-events-none"
              style={{
                background: [
                  'linear-gradient(90deg, rgba(10,8,7,0.82) 0%, rgba(10,8,7,0.32) 44%, rgba(10,8,7,0) 62%)',
                  'linear-gradient(0deg, rgba(10,8,7,0.86) 0%, rgba(10,8,7,0) 32%)',
                  'linear-gradient(180deg, rgba(10,8,7,0.72) 0%, rgba(10,8,7,0) 20%)',
                ].join(', '),
              }}
            />
            <div aria-hidden="true" className="absolute inset-0 phosphor-grain" />
          </div>

          {/* Layer 2: CRT monitor boot text pinned inside video bezel */}
          <div
            ref={bootBoxRef}
            aria-hidden="true"
            className="absolute pointer-events-none select-none z-[4]"
            style={{
              left: `${bootPlacement.left}px`,
              top: `${bootPlacement.top}px`,
              width: `${bootPlacement.width}px`,
              height: `${bootPlacement.height}px`,
              fontFamily: "'Sometype Mono', ui-monospace, monospace",
              fontSize: `${bootPlacement.fontSize}px`,
              lineHeight: 1.62,
              letterSpacing: '0.01em',
              color: '#ffc48a',
              textTransform: 'none',
              whiteSpace: 'pre',
              textShadow:
                '0 0 6px rgba(255,120,40,0.85), 0 0 18px rgba(255,90,20,0.45)',
            }}
          >
            {BOOT_LINES.map((line, idx) => {
              const typed = line.slice(0, typedCounts[idx]);
              const showLine = idx === 0 || typedCounts[idx - 1] > 0;
              if (!showLine) return null;
              return (
                <div key={line}>
                  <span style={{ color: '#ff7a2a' }}>&gt; </span>
                  <span>{typed}</span>
                  {activeLineIdx === idx && (
                    <span className="phosphor-caret">_</span>
                  )}
                </div>
              );
            })}
          </div>

          {/* Layer 3: Dive transition video + shade */}
          <div
            ref={diveWrapRef}
            aria-hidden="true"
            className="absolute inset-0 z-[5] opacity-0 bg-[#140602] pointer-events-none"
          >
            <video
              ref={diveVideoRef}
              src={WORKSHOP_DIVE_VIDEO_URL}
              muted
              playsInline
              preload="auto"
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div
              ref={shadeRef}
              className="absolute inset-0 pointer-events-none"
              style={{
                background: [
                  'linear-gradient(90deg, rgba(10,8,7,0.72) 0%, rgba(10,8,7,0.25) 42%, rgba(10,8,7,0) 60%)',
                  'linear-gradient(0deg, rgba(10,8,7,0.85) 0%, rgba(10,8,7,0) 30%)',
                  'linear-gradient(180deg, rgba(10,8,7,0.7) 0%, rgba(10,8,7,0) 18%)',
                ].join(', '),
              }}
            />
          </div>
        </div>

        {/* Seamless orange CRT phosphor still crossfade */}
        <div
          ref={stillFadeRef}
          aria-hidden="true"
          className="absolute inset-0 z-[5] opacity-0 pointer-events-none bg-cover bg-center phosphor-scanlines"
          style={{ backgroundImage: `url(${CRT_PHOSPHOR_STILL_URL})` }}
        />

        {/* Layer 4: Full-screen interactive click-to-enter surface */}
        <button
          ref={enterBtnRef}
          type="button"
          onClick={handleEnterDive}
          aria-label="Click to enter CRT screen"
          className="absolute inset-0 z-[5] w-full h-full bg-transparent border-0 cursor-pointer"
        />

        {/* Desktop floating Click to enter indicator */}
        <div
          ref={cursorBubbleRef}
          aria-hidden="true"
          className={`phosphor-text-glow hidden lg:flex fixed top-0 left-0 z-[90] pointer-events-none items-center gap-2.5 px-[14px] py-[9px] border border-[rgba(255,138,61,0.55)] bg-[rgba(16,16,16,0.82)] text-xs font-medium tracking-[-0.01em] transition-opacity duration-300 ${
            cursorVisible ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <span className="w-[6px] h-[6px] rounded-full bg-[var(--accent)] shadow-[0_0_8px_#ff8a3d]" />
          <span>Click to enter</span>
        </div>
      </section>
    </div>
  );
}
