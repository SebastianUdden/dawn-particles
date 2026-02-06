"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Smoothly animates a numeric value toward a target using requestAnimationFrame.
 *
 * @param target  - The number to animate toward.
 * @param duration - Animation duration in milliseconds (default 500ms).
 * @returns The current animated value (updates at ~60 fps during transitions).
 */
export function useAnimatedValue(target: number, duration: number = 500): number {
  const [current, setCurrent] = useState(target);

  // Refs to track animation state across frames without causing re-renders.
  const rafId = useRef<number>(0);
  const startTime = useRef<number | null>(null);
  const startValue = useRef(target);
  const prevTarget = useRef(target);

  useEffect(() => {
    // Nothing to animate if the target hasn't actually changed.
    if (prevTarget.current === target) return;

    // Capture where we're starting from (current rendered value).
    startValue.current = current;
    prevTarget.current = target;
    startTime.current = null;

    // Cancel any in-flight animation.
    if (rafId.current) {
      cancelAnimationFrame(rafId.current);
    }

    function step(timestamp: number) {
      if (startTime.current === null) {
        startTime.current = timestamp;
      }

      const elapsed = timestamp - startTime.current;
      const progress = duration <= 0 ? 1 : Math.min(elapsed / duration, 1);

      // Ease-out cubic for a natural deceleration curve.
      const eased = 1 - Math.pow(1 - progress, 3);

      const next = startValue.current + (target - startValue.current) * eased;
      setCurrent(next);

      if (progress < 1) {
        rafId.current = requestAnimationFrame(step);
      } else {
        // Snap to exact target to avoid floating-point drift.
        setCurrent(target);
      }
    }

    rafId.current = requestAnimationFrame(step);

    return () => {
      if (rafId.current) {
        cancelAnimationFrame(rafId.current);
      }
    };
    // We intentionally exclude `current` from deps — we capture it via ref
    // at the moment the target changes, not reactively.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target, duration]);

  return current;
}
