import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import {
  MARQUEE_CREDITS_ITEMS,
  POSTER_CARDS,
  POSTER_SHEET_URL,
  type PosterCardItem,
} from '../data/phosphorData';
import { clamp, computeCarouselCellTransform } from '../utils/phosphorMath';
import { BinaryScrambleText } from './BinaryScrambleText';

interface SourceCreditsSectionProps {
  onSelectPoster?: (poster: PosterCardItem) => void;
}

export function SourceCreditsSection({ onSelectPoster }: SourceCreditsSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const marqueeViewportRef = useRef<HTMLDivElement>(null);
  const marqueeTrackRef = useRef<HTMLDivElement>(null);
  const marqueeParallaxRef = useRef<HTMLDivElement>(null);

  const carouselWrapRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const bubbleRef = useRef<HTMLDivElement>(null);

  const [headingActive, setHeadingActive] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(1);
  const [bubbleVisible, setBubbleVisible] = useState(false);

  const selectedIdxRef = useRef(1);
  const dragOffsetPxRef = useRef(0);
  const isDraggingRef = useRef(false);
  const dragStartXRef = useRef(0);
  const dragMovedRef = useRef(false);
  const wheelCooldownUntilRef = useRef(0);
  const wheelQueuedDeltaRef = useRef(0);

  // Heading scroll reveal observer
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setHeadingActive(true);
          io.disconnect();
        }
      },
      { threshold: 0.15 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Direction-flipping marquee + scrubbed +/-10vw strip parallax
  useEffect(() => {
    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    let rafId = 0;
    let inView = false;
    let direction = -1; // -1 moves left, +1 flips right on upward scroll
    let lastScrollY = window.scrollY;
    let progress = 0.5;
    let lastTime = performance.now();

    const startMarqueeLoop = () => {
      if (rafId || prefersReducedMotion || !inView) return;
      lastTime = performance.now();
      rafId = window.requestAnimationFrame(tick);
    };

    const stopMarqueeLoop = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const io = new IntersectionObserver(
      (entries) => {
        inView = entries[0]?.isIntersecting ?? false;
        if (inView) {
          startMarqueeLoop();
        } else {
          stopMarqueeLoop();
        }
      },
      { threshold: 0.01 }
    );
    if (marqueeViewportRef.current) {
      io.observe(marqueeViewportRef.current);
    }

    const onScroll = () => {
      const y = window.scrollY;
      if (y > lastScrollY + 1) direction = -1;
      else if (y < lastScrollY - 1) direction = 1;
      lastScrollY = y;

      if (marqueeParallaxRef.current && marqueeViewportRef.current) {
        const rect = marqueeViewportRef.current.getBoundingClientRect();
        const vh = Math.max(1, window.innerHeight);
        const t = clamp((vh - rect.top) / (vh + rect.height), 0, 1);
        const shiftVw = (0.5 - t) * 20;
        marqueeParallaxRef.current.style.transform = `translate3d(${shiftVw}vw, 0, 0)`;
      }
    };

    const tick = (now: number) => {
      rafId = 0;
      if (!inView || prefersReducedMotion) return;

      const dtSec = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      if (marqueeTrackRef.current) {
        const firstCopy = marqueeTrackRef.current.firstElementChild as HTMLElement | null;
        const copyWidth = firstCopy ? firstCopy.offsetWidth : 1200;
        const vw = Math.max(320, window.innerWidth);
        const speedFactor = vw <= 540 ? 0.25 : vw <= 1024 ? 0.5 : 1;
        const duration = Math.max(4, (22 * copyWidth) / vw) * speedFactor;

        progress = (progress + (direction * dtSec) / duration + 1) % 1;
        marqueeTrackRef.current.style.transform = `translate3d(${-progress * 50}%, 0, 0)`;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });

    return () => {
      io.disconnect();
      stopMarqueeLoop();
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  // 3D Carousel animation & Flickity-Transformer curve (on-demand settling loop)
  const wakeCarouselRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    let rafId = 0;
    let currentX = 0;
    let initialized = false;

    const getCellStride = () => {
      const vw = Math.max(320, window.innerWidth);
      const cellRatio = vw <= 560 ? 0.7 : vw <= 990 ? 0.66 : 0.427;
      const marginRatio = 0.028; // 1.4vw * 2
      return vw * (cellRatio + marginRatio);
    };

    const tick = () => {
      rafId = 0;
      const stride = getCellStride();
      const targetX =
        -selectedIdxRef.current * stride +
        (isDraggingRef.current ? dragOffsetPxRef.current : 0);

      if (!initialized) {
        currentX = targetX;
        initialized = true;
      } else {
        const attraction = isDraggingRef.current ? 0.45 : 0.14;
        currentX += (targetX - currentX) * attraction;
      }

      if (Math.abs(targetX - currentX) < 0.25 && !isDraggingRef.current) {
        currentX = targetX;
      }

      const vw = Math.max(320, window.innerWidth);
      for (let i = 0; i < POSTER_CARDS.length; i++) {
        const el = cardRefs.current[i];
        if (!el) continue;
        const cardCenterX = i * stride + currentX;
        const { scale, rotateY } = computeCarouselCellTransform(cardCenterX, vw);
        el.style.transform = `translate3d(${cardCenterX}px, 0, 0) perspective(${vw}px) scale(${scale}) rotateY(${rotateY}deg)`;
        el.style.zIndex = String(Math.round((1 - Math.abs(cardCenterX) / vw) * 20));
      }

      if (isDraggingRef.current || Math.abs(targetX - currentX) >= 0.25) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const wake = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    wakeCarouselRef.current = wake;
    wake();
    window.addEventListener('resize', wake, { passive: true });

    return () => {
      wakeCarouselRef.current = null;
      window.removeEventListener('resize', wake);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  // Drag cursor bubble tracking (runs only while bubble is active/settling)
  useEffect(() => {
    let targetX = 0;
    let targetY = 0;
    let posX = 0;
    let posY = 0;
    let rafId = 0;

    const tick = () => {
      rafId = 0;
      const speed = isDraggingRef.current ? 0.75 : 0.18;
      posX += (targetX - posX) * speed;
      posY += (targetY - posY) * speed;
      if (Math.abs(targetX - posX) < 0.3 && Math.abs(targetY - posY) < 0.3) {
        posX = targetX;
        posY = targetY;
      }
      if (bubbleRef.current) {
        bubbleRef.current.style.transform = `translate3d(${posX}px, ${posY}px, 0) scale(${
          bubbleVisible ? 1 : 0.6
        })`;
      }
      if (bubbleVisible && (Math.abs(targetX - posX) >= 0.3 || Math.abs(targetY - posY) >= 0.3)) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const onMove = (e: globalThis.MouseEvent) => {
      targetX = e.clientX + 18;
      targetY = e.clientY + 18;
      if (bubbleVisible && !rafId) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    window.addEventListener('mousemove', onMove, { passive: true });
    if (bubbleVisible) {
      rafId = window.requestAnimationFrame(tick);
    }
    return () => {
      window.removeEventListener('mousemove', onMove);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [bubbleVisible]);

  const selectCard = (nextIdx: number) => {
    const clamped = clamp(nextIdx, 0, POSTER_CARDS.length - 1);
    selectedIdxRef.current = clamped;
    setSelectedIndex(clamped);
    wakeCarouselRef.current?.();
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    const delta = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
    if (Math.abs(delta) < 8) return;

    const dir = delta > 0 ? 1 : -1;
    const current = selectedIdxRef.current;

    // Pass wheel through to the page at edges
    if ((dir < 0 && current === 0) || (dir > 0 && current === POSTER_CARDS.length - 1)) {
      return;
    }

    e.preventDefault();
    const now = performance.now();

    if (now < wheelCooldownUntilRef.current) {
      wheelQueuedDeltaRef.current = dir;
      return;
    }

    selectCard(current + dir);
    wheelCooldownUntilRef.current = now + 500;
    window.setTimeout(() => {
      if (wheelQueuedDeltaRef.current !== 0) {
        const queued = wheelQueuedDeltaRef.current;
        wheelQueuedDeltaRef.current = 0;
        selectCard(selectedIdxRef.current + queued);
      }
    }, 510);
  };

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    isDraggingRef.current = true;
    dragStartXRef.current = e.clientX;
    dragOffsetPxRef.current = 0;
    dragMovedRef.current = false;
    e.currentTarget.setPointerCapture(e.pointerId);
    wakeCarouselRef.current?.();
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return;
    const delta = e.clientX - dragStartXRef.current;
    if (Math.abs(delta) > 8) {
      dragMovedRef.current = true;
    }
    dragOffsetPxRef.current = delta;
    wakeCarouselRef.current?.();
  };

  const handlePointerUp = () => {
    if (!isDraggingRef.current) return;
    const delta = dragOffsetPxRef.current;
    isDraggingRef.current = false;
    dragOffsetPxRef.current = 0;

    if (Math.abs(delta) > 55) {
      selectCard(selectedIdxRef.current + (delta < 0 ? 1 : -1));
    } else {
      wakeCarouselRef.current?.();
    }
  };

  return (
    <section
      id="credits"
      ref={sectionRef}
      className="phosphor-section relative overflow-hidden"
      style={{
        backgroundColor: 'var(--bg)',
        padding: 'clamp(80px, 10.5vw, 150px) 0 140px',
      }}
    >
      <h2
        className="text-center font-bold uppercase leading-[0.9] tracking-[-0.05em] text-[var(--text)] px-[var(--pad)] text-[12.4vw] sm:text-[11vw] lg:text-[7.9vw]"
      >
        <BinaryScrambleText
          text="SOURCE CREDITS"
          active={headingActive}
          staggerSec={0.035}
        />
      </h2>

      {/* Direction-flipping marquee */}
      <div
        ref={marqueeViewportRef}
        className="overflow-hidden border-y border-[var(--line)] h-[46px] flex items-center"
        style={{ margin: 'clamp(28px, 3vw, 44px) var(--pad) 0' }}
      >
        <div ref={marqueeParallaxRef} className="w-full" style={{ willChange: 'transform' }}>
          <div ref={marqueeTrackRef} className="flex w-max" style={{ willChange: 'transform' }}>
            {[0, 1].map((copyIdx) => (
              <div key={copyIdx} className="flex items-center shrink-0">
                {MARQUEE_CREDITS_ITEMS.map((item) => (
                  <span
                    key={`${copyIdx}-${item}`}
                    className="inline-flex items-center tracking-[0.16em] text-[var(--text)] whitespace-nowrap"
                    style={{
                      fontSize: 'clamp(12px, 1.18vw, 17px)',
                      padding: '0 2.3vw',
                    }}
                  >
                    <span>{item}</span>
                    <span className="opacity-60 pl-[2.3vw]">/</span>
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 3D Perspective Poster Carousel */}
      <div
        ref={carouselWrapRef}
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onMouseEnter={() => setBubbleVisible(true)}
        onMouseLeave={() => setBubbleVisible(false)}
        className="relative select-none touch-pan-y cursor-grab active:cursor-grabbing"
        style={{ marginTop: 'clamp(28px, 3vw, 44px)' }}
      >
        <div className="relative h-[50vw] sm:h-[46vw] lg:h-[32vw] max-h-[520px] min-h-[260px] flex items-center justify-center overflow-visible">
          {POSTER_CARDS.map((card, index) => {
            const isSelected = index === selectedIndex;
            return (
              <div
                key={card.id}
                ref={(el) => {
                  cardRefs.current[index] = el;
                }}
                onClick={() => {
                  if (dragMovedRef.current) return;
                  if (index !== selectedIndex) {
                    selectCard(index);
                  } else if (onSelectPoster) {
                    onSelectPoster(card);
                  }
                }}
                role="button"
                tabIndex={0}
                aria-label={`${card.title} — ${card.crew}`}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    if (index !== selectedIndex) {
                      selectCard(index);
                    } else if (onSelectPoster) {
                      onSelectPoster(card);
                    }
                  } else if (e.key === 'ArrowRight') {
                    selectCard(selectedIndex + 1);
                  } else if (e.key === 'ArrowLeft') {
                    selectCard(selectedIndex - 1);
                  }
                }}
                className="absolute w-[70vw] sm:w-[66vw] lg:w-[42.7vw] cursor-pointer outline-none"
                style={{ willChange: 'transform' }}
              >
                <div
                  className="w-full aspect-[960/590] rounded-[12px] border border-[rgba(255,138,61,0.4)] bg-[#1a1512] shadow-[0_30px_60px_-30px_rgba(0,0,0,0.8)] transition-colors duration-300 hover:border-[var(--accent)]"
                  style={{
                    backgroundImage: `url(${POSTER_SHEET_URL})`,
                    backgroundSize: '213.333% auto',
                    backgroundPosition: card.bgPos,
                    backgroundRepeat: 'no-repeat',
                  }}
                />
                <div
                  className={`mt-[14px] flex items-center justify-between text-[var(--small)] tracking-[0.06em] text-[var(--dim)] transition-opacity duration-400 ${
                    isSelected ? 'opacity-100' : 'opacity-0 pointer-events-none'
                  }`}
                >
                  <span className="text-[var(--text)]">{card.title}</span>
                  <span>{card.crew}</span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Indicator buttons for quick jump */}
        <div className="mt-6 flex items-center justify-center gap-2">
          {POSTER_CARDS.map((card, index) => (
            <button
              key={card.id}
              type="button"
              aria-label={`Select ${card.title}`}
              onClick={() => selectCard(index)}
              className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer border-0 ${
                index === selectedIndex
                  ? 'w-7 bg-[var(--accent)]'
                  : 'w-2 bg-[var(--line)] hover:bg-[var(--dim)]'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Desktop DRAG cursor bubble (native cursor remains visible) */}
      <div
        ref={bubbleRef}
        aria-hidden="true"
        className={`hidden lg:flex fixed top-0 left-0 z-[90] pointer-events-none items-center gap-2 rounded-[10px] border border-[rgba(255,138,61,0.7)] bg-[rgba(16,16,16,0.82)] backdrop-blur-[6px] px-[14px] py-[9px] text-[var(--small)] tracking-[0.06em] text-[var(--text)] transition-opacity duration-300 ${
          bubbleVisible ? 'opacity-100' : 'opacity-0'
        }`}
        style={{ transformOrigin: '0 0' }}
      >
        <span className="w-[6px] h-[6px] rounded-full bg-[var(--accent)] shadow-[0_0_8px_#ff8a3d]" />
        <span>DRAG</span>
      </div>
    </section>
  );
}
