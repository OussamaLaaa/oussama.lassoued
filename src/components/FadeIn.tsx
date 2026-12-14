import type { ReactNode } from 'react';
import { motion } from 'motion/react';

type MotionTag = 'div' | 'section' | 'header' | 'p' | 'h1' | 'h2' | 'span' | 'article';

const MOTION_COMPONENTS = {
  div: motion.div,
  section: motion.section,
  header: motion.header,
  p: motion.p,
  h1: motion.h1,
  h2: motion.h2,
  span: motion.span,
  article: motion.article,
} as const;

interface FadeInProps {
  children: ReactNode;
  delay?: number;
  duration?: number;
  x?: number;
  y?: number;
  className?: string;
  as?: MotionTag;
}

export function FadeIn({
  children,
  delay = 0,
  duration = 0.7,
  x = 0,
  y = 30,
  className = '',
  as = 'div',
}: FadeInProps) {
  const MotionComponent = MOTION_COMPONENTS[as];

  return (
    <MotionComponent
      initial={{ opacity: 0, x, y }}
      whileInView={{ opacity: 1, x: 0, y: 0 }}
      viewport={{ once: true, margin: '50px', amount: 0 }}
      transition={{
        duration,
        delay,
        ease: [0.25, 0.1, 0.25, 1],
      }}
      className={className}
    >
      {children}
    </MotionComponent>
  );
}
