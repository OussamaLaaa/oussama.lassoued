import { useEffect, useRef, useState } from 'react';
import { SATINADE_SHEET_URL } from '../../data/satinadeData';
import { computeDomCropStyle, type DomCropStyle } from '../../utils/satinadeMath';

interface SatinadeCropThumbProps {
  printIdx: number;
  className?: string;
  style?: React.CSSProperties;
  ariaLabel?: string;
  innerRef?: React.RefObject<HTMLDivElement | null>;
}

export function SatinadeCropThumb({
  printIdx,
  className = '',
  style,
  ariaLabel,
  innerRef,
}: SatinadeCropThumbProps) {
  const localRef = useRef<HTMLDivElement>(null);
  const ref = innerRef ?? localRef;

  const [cropStyle, setCropStyle] = useState<DomCropStyle>(() =>
    computeDomCropStyle(printIdx, 360, 489)
  );

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const recompute = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setCropStyle(computeDomCropStyle(printIdx, rect.width, rect.height));
      }
    };

    recompute();

    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', recompute, { passive: true });
      return () => window.removeEventListener('resize', recompute);
    }

    const observer = new ResizeObserver(() => {
      recompute();
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [printIdx, ref]);

  return (
    <div
      ref={ref}
      role={ariaLabel ? 'img' : undefined}
      aria-label={ariaLabel}
      className={className}
      style={{
        backgroundImage: `url("${SATINADE_SHEET_URL}")`,
        backgroundSize: cropStyle.backgroundSize,
        backgroundPosition: cropStyle.backgroundPosition,
        backgroundRepeat: cropStyle.backgroundRepeat,
        ...style,
      }}
    />
  );
}
