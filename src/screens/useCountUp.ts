import { useEffect, useState } from "react";

const DURATION_MILLISECONDS = 800;

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function easeOut(progress: number) {
  return 1 - (1 - progress) ** 3;
}

export function useCountUp(target: number): number {
  const [progress, setProgress] = useState(() =>
    prefersReducedMotion() ? 1 : 0,
  );

  useEffect(() => {
    if (progress === 1) {
      return;
    }
    const start = performance.now();
    let frame = 0;
    const step = (now: number) => {
      const elapsed = Math.min((now - start) / DURATION_MILLISECONDS, 1);
      setProgress(easeOut(elapsed));
      if (elapsed < 1) {
        frame = requestAnimationFrame(step);
      }
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, []);

  return Math.round(target * progress);
}
