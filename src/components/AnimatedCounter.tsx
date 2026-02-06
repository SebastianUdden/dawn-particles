"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface AnimatedCounterProps {
  value: number;
  prefix?: string;
  suffix?: string;
  className?: string;
  duration?: number;
}

function splitDigits(n: number): string[] {
  return String(n).split("");
}

interface DigitColumnProps {
  digit: string;
  index: number;
}

function DigitColumn({ digit, index }: DigitColumnProps) {
  const prevDigitRef = useRef(digit);
  const direction = digit >= prevDigitRef.current ? 1 : -1;

  useEffect(() => {
    prevDigitRef.current = digit;
  }, [digit]);

  return (
    <span
      className="relative inline-flex overflow-hidden"
      style={{ width: "0.65em", height: "1.15em" }}
    >
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={`${index}-${digit}`}
          className="absolute inset-0 flex items-center justify-center"
          initial={{ y: direction * 20, opacity: 0, filter: "blur(3px)" }}
          animate={{ y: 0, opacity: 1, filter: "blur(0px)" }}
          exit={{ y: direction * -20, opacity: 0, filter: "blur(3px)" }}
          transition={{
            type: "spring",
            stiffness: 300,
            damping: 25,
            mass: 0.8,
          }}
        >
          {digit}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

export default function AnimatedCounter({
  value,
  prefix,
  suffix,
  className = "",
  duration: _duration,
}: AnimatedCounterProps) {
  const [displayValue, setDisplayValue] = useState(value);
  const digits = splitDigits(displayValue);

  useEffect(() => {
    setDisplayValue(value);
  }, [value]);

  return (
    <span
      className={`inline-flex items-center tabular-nums font-mono ${className}`}
      aria-live="polite"
      aria-atomic="true"
    >
      {prefix && (
        <span className="mr-0.5 opacity-60">{prefix}</span>
      )}
      <span className="inline-flex">
        <AnimatePresence mode="popLayout" initial={false}>
          {digits.map((digit, i) => {
            // Use the position from the right as key anchor for stable layout
            const posFromRight = digits.length - 1 - i;
            return (
              <DigitColumn
                key={`pos-${posFromRight}`}
                digit={digit}
                index={i}
              />
            );
          })}
        </AnimatePresence>
      </span>
      {suffix && (
        <span className="ml-0.5 opacity-60">{suffix}</span>
      )}
    </span>
  );
}
