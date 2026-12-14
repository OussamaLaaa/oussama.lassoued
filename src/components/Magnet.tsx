import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { computeMagnetOffset } from '../utils/scrollMath';

interface MagnetProps {
  children: ReactNode;
  padding?: number;
  strength?: number;
  activeTransition?: string;
  inactiveTransition?: string;
  className?: string;
  wrapperStyle?: CSSProperties;
  innerClassName?: string;
  disabled?: boolean;
}

export function Magnet({
  children,
  padding = 150,
  strength = 3,
  activeTransition = 'transform 0.3s ease-out',
  inactiveTransition = 'transform 0.6s ease-in-out',
  className = '',
  wrapperStyle,
  innerClassName = '',
  disabled = false,
}: MagnetProps) {
  const magnetRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState({ active: false, x: 0, y: 0 });

  useEffect(() => {
    if (disabled) {
      setPosition({ active: false, x: 0, y: 0 });
      return;
    }

    const handleMouseMove = (event: globalThis.MouseEvent) => {
      const node = magnetRef.current;
      if (!node) return;
      const rect = node.getBoundingClientRect();
      const next = computeMagnetOffset(
        event.clientX,
        event.clientY,
        rect,
        padding,
        strength
      );
      setPosition(next);
    };

    const handleMouseLeave = () => {
      setPosition({ active: false, x: 0, y: 0 });
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    document.documentElement.addEventListener('mouseleave', handleMouseLeave);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      document.documentElement.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, [padding, strength, disabled]);

  return (
    <div ref={magnetRef} className={className} style={wrapperStyle}>
      <div
        className={innerClassName}
        style={{
          transform: `translate3d(${position.x}px, ${position.y}px, 0)`,
          transition: position.active ? activeTransition : inactiveTransition,
          willChange: 'transform',
        }}
      >
        {children}
      </div>
    </div>
  );
}
