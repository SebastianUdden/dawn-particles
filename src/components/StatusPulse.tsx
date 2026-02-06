"use client";

import type { AgentStatus } from "@/types/agent";

interface StatusPulseProps {
  status: AgentStatus;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const statusColors: Record<AgentStatus, { bg: string; ring: string; glow: string }> = {
  working: {
    bg: "bg-neon-green",
    ring: "border-neon-green",
    glow: "shadow-[0_0_8px_rgba(0,255,136,0.6)]",
  },
  reviewing: {
    bg: "bg-neon-blue",
    ring: "border-neon-blue",
    glow: "shadow-[0_0_8px_rgba(0,212,255,0.6)]",
  },
  idle: {
    bg: "bg-gray-500",
    ring: "border-gray-500",
    glow: "shadow-[0_0_8px_rgba(107,114,128,0.4)]",
  },
  blocked: {
    bg: "bg-red-500",
    ring: "border-red-500",
    glow: "shadow-[0_0_8px_rgba(239,68,68,0.6)]",
  },
  completed: {
    bg: "bg-yellow-400",
    ring: "border-yellow-400",
    glow: "shadow-[0_0_8px_rgba(250,204,21,0.6)]",
  },
};

const sizes: Record<string, { dot: string; ring: string }> = {
  sm: { dot: "w-2 h-2", ring: "w-6 h-6 -inset-2" },
  md: { dot: "w-3 h-3", ring: "w-8 h-8 -inset-2.5" },
  lg: { dot: "w-4 h-4", ring: "w-10 h-10 -inset-3" },
};

export default function StatusPulse({
  status,
  size = "md",
  className = "",
}: StatusPulseProps) {
  const colors = statusColors[status];
  const sizeConfig = sizes[size];
  const isActive = status === "working" || status === "reviewing";

  return (
    <span
      className={`relative inline-flex items-center justify-center ${className}`}
      aria-label={`Status: ${status}`}
    >
      {/* Core dot */}
      <span
        className={`relative rounded-full ${sizeConfig.dot} ${colors.bg} ${colors.glow}`}
      />

      {/* Ping ring 1 - CSS only animation */}
      {isActive && (
        <span
          className={`absolute rounded-full ${sizeConfig.ring} border ${colors.ring} opacity-0`}
          style={{
            animation: "status-ping 2s cubic-bezier(0, 0, 0.2, 1) infinite",
          }}
        />
      )}

      {/* Ping ring 2 - staggered for continuous effect */}
      {isActive && (
        <span
          className={`absolute rounded-full ${sizeConfig.ring} border ${colors.ring} opacity-0`}
          style={{
            animation: "status-ping 2s cubic-bezier(0, 0, 0.2, 1) infinite 1s",
          }}
        />
      )}

    </span>
  );
}
