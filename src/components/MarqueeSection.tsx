import { useEffect, useRef } from 'react';
import { MARQUEE_GIFS } from '../data/portfolioData';
import { computeMarqueeOffset, computeMarqueeRowTransforms } from '../utils/scrollMath';
import { ResilientImage } from './ResilientImage';

const ROW_1_ITEMS = MARQUEE_GIFS.slice(0, 11);
const ROW_2_ITEMS = MARQUEE_GIFS.slice(11);

const ROW_1_TRIPLED = [...ROW_1_ITEMS, ...ROW_1_ITEMS, ...ROW_1_ITEMS];
const ROW_2_TRIPLED = [...ROW_2_ITEMS, ...ROW_2_ITEMS, ...ROW_2_ITEMS];

export function MarqueeSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const row1Ref = useRef<HTMLDivElement>(null);
  const row2Ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let rafId = 0;

    const updateTransforms = () => {
      rafId = 0;
      const section = sectionRef.current;
      if (!section) return;
      const rect = section.getBoundingClientRect();
      const sectionTop = window.scrollY + rect.top;
      const offset = computeMarqueeOffset(window.scrollY, sectionTop, window.innerHeight);
      const { row1X, row2X } = computeMarqueeRowTransforms(offset);

      if (row1Ref.current) {
        row1Ref.current.style.transform = `translate3d(${row1X}px, 0, 0)`;
      }
      if (row2Ref.current) {
        row2Ref.current.style.transform = `translate3d(${row2X}px, 0, 0)`;
      }
    };

    const handleScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(updateTransforms);
    };

    updateTransforms();
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      aria-label="3D motion showcase marquee"
      className="bg-[#0C0C0C] pt-24 sm:pt-32 md:pt-40 pb-10"
      style={{ overflowX: 'clip' }}
    >
      <div className="flex flex-col gap-3">
        <div
          ref={row1Ref}
          className="flex gap-3 w-max"
          style={{ willChange: 'transform' }}
        >
          {ROW_1_TRIPLED.map((url, index) => (
            <div
              key={`row1-${index}`}
              className="w-[420px] h-[270px] shrink-0 rounded-2xl overflow-hidden bg-[#141518]"
            >
              <ResilientImage
                src={url}
                alt={`3D project showcase ${(index % ROW_1_ITEMS.length) + 1}`}
                fallbackLabel={`Showcase ${(index % ROW_1_ITEMS.length) + 1}`}
                className="w-full h-full object-cover"
              />
            </div>
          ))}
        </div>

        <div
          ref={row2Ref}
          className="flex gap-3 w-max"
          style={{ willChange: 'transform' }}
        >
          {ROW_2_TRIPLED.map((url, index) => (
            <div
              key={`row2-${index}`}
              className="w-[420px] h-[270px] shrink-0 rounded-2xl overflow-hidden bg-[#141518]"
            >
              <ResilientImage
                src={url}
                alt={`3D project showcase ${ROW_1_ITEMS.length + (index % ROW_2_ITEMS.length) + 1}`}
                fallbackLabel={`Showcase ${ROW_1_ITEMS.length + (index % ROW_2_ITEMS.length) + 1}`}
                className="w-full h-full object-cover"
              />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
