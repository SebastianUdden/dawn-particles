"use client";

import { motion } from "framer-motion";

interface ShimmerTextProps {
  children: React.ReactNode;
  as?: "h1" | "h2" | "h3" | "h4" | "span" | "p" | "div";
  className?: string;
  shimmerColor?: string;
  duration?: number;
}

export default function ShimmerText({
  children,
  as: Tag = "span",
  className = "",
  shimmerColor = "rgba(255, 255, 255, 0.15)",
  duration = 2,
}: ShimmerTextProps) {
  return (
    <Tag className={`relative inline-block ${className}`}>
      {/* Base text layer */}
      <span className="relative z-10">{children}</span>

      {/* Shimmer overlay — clips to text shape */}
      <motion.span
        className="absolute inset-0 z-20 pointer-events-none"
        style={{
          background: `linear-gradient(
            120deg,
            transparent 0%,
            transparent 30%,
            ${shimmerColor} 45%,
            ${shimmerColor} 55%,
            transparent 70%,
            transparent 100%
          )`,
          backgroundSize: "200% 100%",
          WebkitBackgroundClip: "text",
          backgroundClip: "text",
          WebkitTextFillColor: "transparent",
          color: "transparent",
        }}
        animate={{
          backgroundPosition: ["200% 0%", "-200% 0%"],
        }}
        transition={{
          duration,
          repeat: Infinity,
          repeatDelay: 1.5,
          ease: "easeInOut",
        }}
        aria-hidden="true"
      >
        {children}
      </motion.span>
    </Tag>
  );
}
