import { useRef } from 'react';
import { motion, useScroll, useTransform, type MotionValue } from 'motion/react';
import { computeCharOpacityRange } from '../utils/scrollMath';

interface AnimatedCharProps {
  char: string;
  range: [number, number];
  progress: MotionValue<number>;
}

function AnimatedChar({ char, range, progress }: AnimatedCharProps) {
  const opacity = useTransform(progress, range, [0.2, 1]);

  return (
    <span className="relative inline-block">
      <span className="opacity-20 select-none" aria-hidden="true">
        {char}
      </span>
      <motion.span style={{ opacity }} className="absolute left-0 top-0">
        {char}
      </motion.span>
    </span>
  );
}

interface AnimatedTextProps {
  text: string;
  className?: string;
  progress?: MotionValue<number>;
}

export function AnimatedText({ text, className = '', progress }: AnimatedTextProps) {
  const containerRef = useRef<HTMLParagraphElement>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start 0.8', 'end 0.2'],
  });
  const activeProgress = progress ?? scrollYProgress;

  const words = text.split(' ');
  const totalChars = words.reduce((sum, word) => sum + word.length, 0);
  let runningCharIndex = 0;

  return (
    <p ref={containerRef} className={className} aria-label={text}>
      {words.map((word, wordIdx) => {
        const chars = word.split('');
        return (
          <span
            key={`${wordIdx}-${word}`}
            className="inline-block whitespace-nowrap mr-[0.28em]"
          >
            {chars.map((char, charIdx) => {
              const range = computeCharOpacityRange(runningCharIndex, totalChars);
              runningCharIndex += 1;
              return (
                <AnimatedChar
                  key={`${wordIdx}-${charIdx}`}
                  char={char}
                  range={range}
                  progress={activeProgress}
                />
              );
            })}
          </span>
        );
      })}
    </p>
  );
}
