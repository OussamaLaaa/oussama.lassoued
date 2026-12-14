import { useEffect, useMemo, useRef, useState } from 'react';

interface BinaryScrambleTextProps {
  text: string;
  active: boolean;
  staggerSec?: number;
  revealDelaySec?: number;
  className?: string;
  charClassName?: string;
  hoverScramble?: boolean;
}

export function BinaryScrambleText({
  text,
  active,
  staggerSec = 0.015,
  revealDelaySec = 0.2,
  className = '',
  charClassName = '',
  hoverScramble = false,
}: BinaryScrambleTextProps) {
  const tokens = useMemo(() => {
    const words = text.split(' ');
    let charIdx = 0;
    return words.map((word, wIdx) => {
      const chars = word.split('').map((ch) => {
        const idx = charIdx;
        charIdx += 1;
        return { ch, idx };
      });
      return { word, wIdx, chars };
    });
  }, [text]);

  const totalChars = useMemo(
    () => tokens.reduce((sum, item) => sum + item.chars.length, 0),
    [tokens]
  );

  const [rendered, setRendered] = useState<string[]>(() => Array(totalChars).fill(''));
  const [visible, setVisible] = useState<boolean[]>(() => Array(totalChars).fill(false));
  const [replayNonce, setReplayNonce] = useState(0);
  const hasPlayedRef = useRef(false);

  useEffect(() => {
    if (!active) return;

    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    const flatChars = tokens.flatMap((w) => w.chars.map((c) => c.ch));

    if (prefersReducedMotion) {
      setRendered(flatChars);
      setVisible(Array(totalChars).fill(true));
      hasPlayedRef.current = true;
      return;
    }

    hasPlayedRef.current = true;
    const startTime = performance.now();
    const scrambleMs = revealDelaySec * 1000;
    const staggerMs = staggerSec * 1000;
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const nextChars: string[] = new Array(totalChars);
      const nextVis: boolean[] = new Array(totalChars);
      let allSettled = true;

      for (let i = 0; i < totalChars; i++) {
        const charStart = i * staggerMs;
        if (elapsed < charStart) {
          nextVis[i] = false;
          nextChars[i] = '0';
          allSettled = false;
        } else if (elapsed < charStart + scrambleMs) {
          nextVis[i] = true;
          nextChars[i] = Math.random() > 0.5 ? '1' : '0';
          allSettled = false;
        } else {
          nextVis[i] = true;
          nextChars[i] = flatChars[i];
        }
      }

      setVisible(nextVis);
      setRendered(nextChars);

      if (!allSettled) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [active, replayNonce, revealDelaySec, staggerSec, tokens, totalChars]);

  const handleMouseEnter = () => {
    if (!hoverScramble || !hasPlayedRef.current) return;
    setReplayNonce((n) => n + 1);
  };

  return (
    <span onMouseEnter={handleMouseEnter} aria-label={text} className={className}>
      <span aria-hidden="true">
        {tokens.map((wordObj, wIdx) => (
          <span key={`${wIdx}-${wordObj.word}`}>
            <span className="inline-block whitespace-nowrap">
              {wordObj.chars.map((c) => (
                <span
                  key={c.idx}
                  className={`inline-block whitespace-pre ${charClassName}`}
                  style={{ opacity: visible[c.idx] ? 1 : 0 }}
                >
                  {rendered[c.idx] || c.ch}
                </span>
              ))}
            </span>
            {wIdx < tokens.length - 1 ? ' ' : null}
          </span>
        ))}
      </span>
    </span>
  );
}
