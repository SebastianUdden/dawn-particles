"use client";

import { useEffect, useRef } from "react";
import { motion, useAnimationControls } from "framer-motion";

interface DataTransitionProps {
  children: React.ReactNode;
  dataKey: string; // changes when data updates, triggering transition
}

export default function DataTransition({
  children,
  dataKey,
}: DataTransitionProps) {
  const controls = useAnimationControls();
  const isFirstRender = useRef(true);
  const prevKeyRef = useRef(dataKey);

  useEffect(() => {
    // Skip the very first render — no flash on mount
    if (isFirstRender.current) {
      isFirstRender.current = false;
      prevKeyRef.current = dataKey;
      return;
    }

    // Only trigger when dataKey actually changes
    if (prevKeyRef.current === dataKey) return;
    prevKeyRef.current = dataKey;

    // Subtle opacity dip: 1 -> 0.95 -> 1 over ~300ms
    controls.start({
      opacity: [1, 0.95, 1],
      transition: {
        duration: 0.3,
        ease: "easeInOut",
        times: [0, 0.4, 1],
      },
    });
  }, [dataKey, controls]);

  return (
    <motion.div animate={controls} style={{ opacity: 1 }}>
      {children}
    </motion.div>
  );
}
