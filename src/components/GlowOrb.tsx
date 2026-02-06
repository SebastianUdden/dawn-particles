"use client";

import { motion } from "framer-motion";

interface OrbConfig {
  size: number;
  initialX: string;
  initialY: string;
  color1: string;
  color2: string;
  duration: number;
  delay: number;
  opacity: number;
}

const orbs: OrbConfig[] = [
  {
    size: 600,
    initialX: "10%",
    initialY: "15%",
    color1: "rgba(0, 212, 255, 0.35)",
    color2: "rgba(123, 47, 247, 0.15)",
    duration: 25,
    delay: 0,
    opacity: 0.15,
  },
  {
    size: 500,
    initialX: "70%",
    initialY: "60%",
    color1: "rgba(123, 47, 247, 0.35)",
    color2: "rgba(255, 45, 149, 0.15)",
    duration: 30,
    delay: 2,
    opacity: 0.12,
  },
  {
    size: 450,
    initialX: "40%",
    initialY: "80%",
    color1: "rgba(255, 45, 149, 0.35)",
    color2: "rgba(0, 212, 255, 0.15)",
    duration: 22,
    delay: 5,
    opacity: 0.1,
  },
  {
    size: 350,
    initialX: "85%",
    initialY: "10%",
    color1: "rgba(0, 212, 255, 0.25)",
    color2: "rgba(255, 45, 149, 0.2)",
    duration: 28,
    delay: 8,
    opacity: 0.13,
  },
];

export default function GlowOrb() {
  return (
    <div
      className="fixed inset-0 overflow-hidden pointer-events-none"
      style={{ zIndex: 0 }}
      aria-hidden="true"
    >
      {orbs.map((orb, i) => (
        <motion.div
          key={i}
          className="absolute rounded-full"
          style={{
            width: orb.size,
            height: orb.size,
            left: orb.initialX,
            top: orb.initialY,
            background: `radial-gradient(circle at 40% 40%, ${orb.color1}, ${orb.color2}, transparent 70%)`,
            filter: `blur(${orb.size * 0.3}px)`,
            opacity: orb.opacity,
            willChange: "transform",
          }}
          animate={{
            x: [0, 80, -60, 40, 0],
            y: [0, -70, 50, -30, 0],
            scale: [1, 1.1, 0.95, 1.05, 1],
          }}
          transition={{
            duration: orb.duration,
            delay: orb.delay,
            repeat: Infinity,
            repeatType: "loop",
            ease: "easeInOut",
          }}
        />
      ))}
    </div>
  );
}
