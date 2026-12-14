import { useEffect, useState } from 'react';

export function useTypewriter(
  text: string,
  speed = 38,
  startDelay = 600
): { displayed: string; done: boolean } {
  const [count, setCount] = useState(0);

  useEffect(() => {
    setCount(0);
    if (!text) return;

    let intervalId = 0;
    const delayId = window.setTimeout(() => {
      intervalId = window.setInterval(() => {
        setCount((prev) => {
          if (prev >= text.length) {
            window.clearInterval(intervalId);
            return prev;
          }
          const next = prev + 1;
          if (next >= text.length) {
            window.clearInterval(intervalId);
          }
          return next;
        });
      }, speed);
    }, startDelay);

    return () => {
      window.clearTimeout(delayId);
      if (intervalId) window.clearInterval(intervalId);
    };
  }, [text, speed, startDelay]);

  return {
    displayed: text.slice(0, count),
    done: count >= text.length,
  };
}
