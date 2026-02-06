"use client";

import { motion } from "framer-motion";

interface EmptyStateProps {
  mode: "connecting" | "simulation" | "file";
}

const modeContent = {
  connecting: {
    title: "Connecting to agents...",
    subtitle: "Establishing real-time data stream",
    iconColor: "var(--neon-blue)",
    glowClass: "glow-blue",
    animate: true,
  },
  simulation: {
    title: "No simulation data yet",
    subtitle: "Waiting for simulated agents to start reporting",
    iconColor: "var(--neon-purple)",
    glowClass: "glow-purple",
    animate: false,
  },
  file: {
    title: "No agents reporting",
    subtitle: "Run `npm run demo:agents` to start the demo.",
    iconColor: "var(--neon-green)",
    glowClass: "glow-green",
    animate: false,
  },
} as const;

/**
 * SVG illustration: a stylized network/nodes icon representing agent connections.
 * Pure SVG, no external images.
 */
function AgentNetworkIcon({
  color,
  animate,
}: {
  color: string;
  animate: boolean;
}) {
  return (
    <svg
      viewBox="0 0 120 120"
      className="w-24 h-24"
      fill="none"
      aria-hidden="true"
    >
      {/* Connection lines */}
      <motion.line
        x1="60"
        y1="35"
        x2="30"
        y2="75"
        stroke={color}
        strokeWidth="1.5"
        strokeOpacity={0.3}
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 1, delay: 0.3 }}
      />
      <motion.line
        x1="60"
        y1="35"
        x2="90"
        y2="75"
        stroke={color}
        strokeWidth="1.5"
        strokeOpacity={0.3}
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 1, delay: 0.5 }}
      />
      <motion.line
        x1="30"
        y1="75"
        x2="90"
        y2="75"
        stroke={color}
        strokeWidth="1.5"
        strokeOpacity={0.3}
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 1, delay: 0.7 }}
      />

      {/* Central node (top) */}
      <motion.circle
        cx="60"
        cy="35"
        r="12"
        fill={`${color}22`}
        stroke={color}
        strokeWidth="1.5"
        strokeOpacity={0.5}
        initial={{ scale: 0 }}
        animate={
          animate
            ? { scale: [0, 1, 1.1, 1], opacity: [0, 1, 0.7, 1] }
            : { scale: 1 }
        }
        transition={
          animate
            ? { duration: 2, repeat: Infinity, repeatType: "loop" }
            : { duration: 0.6, delay: 0.1 }
        }
      />
      <motion.circle
        cx="60"
        cy="35"
        r="4"
        fill={color}
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ duration: 0.4, delay: 0.2 }}
      />

      {/* Left node */}
      <motion.circle
        cx="30"
        cy="75"
        r="10"
        fill={`${color}18`}
        stroke={color}
        strokeWidth="1.5"
        strokeOpacity={0.4}
        initial={{ scale: 0 }}
        animate={
          animate
            ? { scale: [0, 1, 1.08, 1], opacity: [0, 0.8, 0.5, 0.8] }
            : { scale: 1 }
        }
        transition={
          animate
            ? {
                duration: 2,
                repeat: Infinity,
                repeatType: "loop",
                delay: 0.6,
              }
            : { duration: 0.6, delay: 0.3 }
        }
      />
      <motion.circle
        cx="30"
        cy="75"
        r="3.5"
        fill={color}
        fillOpacity={0.7}
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ duration: 0.4, delay: 0.4 }}
      />

      {/* Right node */}
      <motion.circle
        cx="90"
        cy="75"
        r="10"
        fill={`${color}18`}
        stroke={color}
        strokeWidth="1.5"
        strokeOpacity={0.4}
        initial={{ scale: 0 }}
        animate={
          animate
            ? { scale: [0, 1, 1.08, 1], opacity: [0, 0.8, 0.5, 0.8] }
            : { scale: 1 }
        }
        transition={
          animate
            ? {
                duration: 2,
                repeat: Infinity,
                repeatType: "loop",
                delay: 1.2,
              }
            : { duration: 0.6, delay: 0.5 }
        }
      />
      <motion.circle
        cx="90"
        cy="75"
        r="3.5"
        fill={color}
        fillOpacity={0.7}
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ duration: 0.4, delay: 0.6 }}
      />

      {/* Data pulse traveling along lines (connecting mode only) */}
      {animate && (
        <>
          <motion.circle
            r="2"
            fill={color}
            animate={{
              cx: [60, 30],
              cy: [35, 75],
              opacity: [1, 0],
            }}
            transition={{
              duration: 1.5,
              repeat: Infinity,
              repeatDelay: 1,
              ease: "easeInOut",
            }}
          />
          <motion.circle
            r="2"
            fill={color}
            animate={{
              cx: [60, 90],
              cy: [35, 75],
              opacity: [1, 0],
            }}
            transition={{
              duration: 1.5,
              repeat: Infinity,
              repeatDelay: 1,
              ease: "easeInOut",
              delay: 0.5,
            }}
          />
        </>
      )}
    </svg>
  );
}

export default function EmptyState({ mode }: EmptyStateProps) {
  const content = modeContent[mode];

  return (
    <motion.div
      className="flex items-center justify-center w-full min-h-[400px] px-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
    >
      <motion.div
        className={`glass ${content.glowClass} rounded-3xl px-10 py-12 flex flex-col items-center gap-6 max-w-md text-center`}
        initial={{ opacity: 0, y: 20, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{
          duration: 0.6,
          ease: [0.22, 1, 0.36, 1],
        }}
      >
        {/* Icon illustration */}
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.15 }}
        >
          <AgentNetworkIcon
            color={content.iconColor}
            animate={content.animate}
          />
        </motion.div>

        {/* Title */}
        <motion.h2
          className="text-lg font-semibold text-white/90"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.25 }}
        >
          {content.title}
        </motion.h2>

        {/* Subtitle */}
        <motion.p
          className="text-sm text-gray-400 leading-relaxed"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.35 }}
        >
          {mode === "file" ? (
            <>
              Run{" "}
              <code className="px-1.5 py-0.5 rounded bg-white/5 border border-white/10 text-neon-green text-xs font-mono">
                npm run demo:agents
              </code>{" "}
              to start the demo.
            </>
          ) : (
            content.subtitle
          )}
        </motion.p>

        {/* Connecting progress indicator */}
        {mode === "connecting" && (
          <motion.div
            className="flex items-center gap-1.5 mt-2"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
          >
            {[0, 1, 2].map((i) => (
              <motion.span
                key={i}
                className="w-1.5 h-1.5 rounded-full bg-neon-blue"
                animate={{
                  opacity: [0.3, 1, 0.3],
                  scale: [0.8, 1.2, 0.8],
                }}
                transition={{
                  duration: 1.2,
                  repeat: Infinity,
                  delay: i * 0.2,
                  ease: "easeInOut",
                }}
              />
            ))}
          </motion.div>
        )}
      </motion.div>
    </motion.div>
  );
}
