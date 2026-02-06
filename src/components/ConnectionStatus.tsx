"use client";

import { motion, AnimatePresence } from "framer-motion";

interface ConnectionStatusProps {
  mode: "file" | "simulation" | "connecting";
}

const modeConfig = {
  file: {
    label: "Live",
    dotColor: "bg-neon-green",
    glowColor: "shadow-[0_0_8px_rgba(0,255,136,0.6)]",
    textColor: "text-neon-green",
    borderAccent: "border-neon-green/20",
    pingColor: "border-neon-green",
    pulse: true,
    spinner: false,
  },
  simulation: {
    label: "Simulation",
    dotColor: "bg-neon-purple",
    glowColor: "shadow-[0_0_6px_rgba(123,47,247,0.5)]",
    textColor: "text-neon-purple",
    borderAccent: "border-neon-purple/20",
    pingColor: "border-neon-purple",
    pulse: false,
    spinner: false,
  },
  connecting: {
    label: "Connecting...",
    dotColor: "bg-neon-blue",
    glowColor: "shadow-[0_0_8px_rgba(0,212,255,0.6)]",
    textColor: "text-neon-blue",
    borderAccent: "border-neon-blue/20",
    pingColor: "border-neon-blue",
    pulse: false,
    spinner: true,
  },
} as const;

export default function ConnectionStatus({ mode }: ConnectionStatusProps) {
  const config = modeConfig[mode];

  return (
    <div
      className="glass rounded-full px-3 py-1.5 flex items-center gap-2"
      role="status"
      aria-live="polite"
      aria-label={`Connection status: ${config.label}`}
    >
      {/* Indicator dot / spinner */}
      <span className="relative inline-flex items-center justify-center w-3 h-3">
        {config.spinner ? (
          /* Spinning ring for connecting mode */
          <motion.span
            className={`absolute inset-0 rounded-full border-2 border-transparent ${config.borderAccent}`}
            style={{
              borderTopColor: "var(--neon-blue)",
              borderRightColor: "transparent",
              borderBottomColor: "transparent",
              borderLeftColor: "transparent",
            }}
            animate={{ rotate: 360 }}
            transition={{
              duration: 1,
              repeat: Infinity,
              ease: "linear",
            }}
          />
        ) : (
          <>
            {/* Core dot */}
            <span
              className={`relative w-2 h-2 rounded-full ${config.dotColor} ${config.glowColor}`}
            />

            {/* Ping ring for file (live) mode */}
            {config.pulse && (
              <span
                className={`absolute w-6 h-6 -inset-2 rounded-full border ${config.pingColor} opacity-0`}
                style={{
                  animation:
                    "status-ping 2s cubic-bezier(0, 0, 0.2, 1) infinite",
                }}
              />
            )}
          </>
        )}
      </span>

      {/* Label with AnimatePresence for smooth transitions */}
      <AnimatePresence mode="wait">
        <motion.span
          key={mode}
          className={`text-[10px] uppercase tracking-widest font-medium ${config.textColor} leading-none`}
          initial={{ opacity: 0, y: 4, filter: "blur(4px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          exit={{ opacity: 0, y: -4, filter: "blur(4px)" }}
          transition={{ duration: 0.2, ease: "easeOut" }}
        >
          {config.spinner ? (
            /* Shimmer effect for "Connecting..." */
            <span
              className="inline-block animate-shimmer bg-clip-text"
              style={{
                backgroundImage:
                  "linear-gradient(120deg, var(--neon-blue) 0%, rgba(0,212,255,0.4) 40%, #ffffff 50%, rgba(0,212,255,0.4) 60%, var(--neon-blue) 100%)",
                backgroundSize: "200% 100%",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
              }}
            >
              {config.label}
            </span>
          ) : (
            config.label
          )}
        </motion.span>
      </AnimatePresence>
    </div>
  );
}
