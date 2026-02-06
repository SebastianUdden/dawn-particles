"use client";

import { motion } from "framer-motion";
import type { Agent, AgentStatus } from "@/types/agent";
import ProgressRing from "./ProgressRing";

interface AgentCardProps {
  agent: Agent;
  index?: number;
}

const statusConfig: Record<
  AgentStatus,
  { dot: string; label: string; ringColor: string }
> = {
  working: { dot: "bg-green-400", label: "Working", ringColor: "#4ade80" },
  reviewing: { dot: "bg-blue-400", label: "Reviewing", ringColor: "#60a5fa" },
  idle: { dot: "bg-gray-400", label: "Idle", ringColor: "#9ca3af" },
  blocked: { dot: "bg-red-400", label: "Blocked", ringColor: "#f87171" },
  completed: { dot: "bg-yellow-400", label: "Completed", ringColor: "#facc15" },
};

const activityTypeColors: Record<string, string> = {
  info: "bg-blue-400",
  success: "bg-green-400",
  warning: "bg-yellow-400",
  error: "bg-red-400",
  code: "bg-purple-400",
};

const colorMap: Record<string, string> = {
  "neon-blue": "#00d4ff",
  "neon-purple": "#7b2ff7",
  "neon-pink": "#ff2d95",
  "neon-green": "#00ff88",
  "neon-orange": "#ff6b35",
};

const roleBadgeColors: Record<string, string> = {
  developer: "border-neon-blue/40 text-neon-blue",
  "visual-developer": "border-neon-pink/40 text-neon-pink",
  "ux-designer": "border-neon-green/40 text-neon-green",
  "qa-engineer": "border-neon-orange/40 text-neon-orange",
};

function formatRole(role: string): string {
  return role
    .split("-")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

function relativeTime(timestamp: string): string {
  const diff = Date.now() - new Date(timestamp).getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  return `${hours}h ago`;
}

export default function AgentCard({ agent, index = 0 }: AgentCardProps) {
  const status = statusConfig[agent.status];
  const agentHexColor = colorMap[agent.color] || "#00d4ff";
  const recentActivities = agent.activityLog.slice(0, 3);

  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: index * 0.1, ease: "easeOut" }}
      className={`glass glass-hover ${agent.glowClass} rounded-2xl p-5 flex flex-col gap-4 transition-all duration-300`}
    >
      {/* Header: Avatar, Name, Role, Status */}
      <div className="flex items-center gap-3">
        {/* Avatar */}
        <div
          className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold shrink-0"
          style={{
            backgroundColor: `${agentHexColor}22`,
            color: agentHexColor,
            border: `2px solid ${agentHexColor}66`,
          }}
        >
          {agent.avatar}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h3 className="text-white font-semibold text-base truncate">
              {agent.name}
            </h3>
            {/* Pulsing status dot */}
            <span className="relative flex h-2.5 w-2.5 shrink-0">
              <span
                className={`absolute inline-flex h-full w-full rounded-full ${status.dot} opacity-75 animate-ping`}
              />
              <span
                className={`relative inline-flex h-2.5 w-2.5 rounded-full ${status.dot}`}
              />
            </span>
          </div>
          <div className="flex items-center gap-2 mt-0.5">
            <span
              className={`text-[10px] uppercase tracking-wider font-medium border rounded-full px-2 py-0.5 ${roleBadgeColors[agent.role] || "border-gray-500/40 text-gray-400"}`}
            >
              {formatRole(agent.role)}
            </span>
            <span className="text-[10px] text-gray-500">{status.label}</span>
          </div>
        </div>
      </div>

      {/* Current Task */}
      {agent.currentTask && (
        <div className="space-y-2">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-gray-200 truncate">
                {agent.currentTask.title}
              </p>
              <p className="text-xs text-gray-500 line-clamp-1 mt-0.5">
                {agent.currentTask.description}
              </p>
            </div>
            <ProgressRing
              value={agent.currentTask.progress}
              color={agentHexColor}
              size={48}
              strokeWidth={4}
            />
          </div>

          {/* Linear progress bar */}
          <div className="w-full h-1.5 rounded-full bg-white/5 overflow-hidden">
            <motion.div
              className="h-full rounded-full"
              style={{ backgroundColor: agentHexColor }}
              initial={{ width: 0 }}
              animate={{ width: `${agent.currentTask.progress}%` }}
              transition={{ duration: 1, ease: "easeOut", delay: index * 0.1 + 0.3 }}
            />
          </div>
        </div>
      )}

      {/* Tasks Count */}
      <div className="flex items-center justify-between text-xs">
        <span className="text-gray-400">
          Tasks:{" "}
          <span className="text-white font-medium">
            {agent.completedTasks}/{agent.totalTasks}
          </span>
        </span>
        <span className="text-gray-500">
          {Math.round((agent.completedTasks / agent.totalTasks) * 100)}% done
        </span>
      </div>

      {/* Recent Activity Log */}
      {recentActivities.length > 0 && (
        <div className="space-y-1.5 border-t border-white/5 pt-3">
          <p className="text-[10px] uppercase tracking-wider text-gray-500 font-medium">
            Recent Activity
          </p>
          {recentActivities.map((entry) => (
            <div key={entry.id} className="flex items-start gap-2 text-xs">
              <span
                className={`mt-1 w-1.5 h-1.5 rounded-full shrink-0 ${activityTypeColors[entry.type] || "bg-gray-400"}`}
              />
              <p className="text-gray-400 line-clamp-1 flex-1 min-w-0">
                {entry.message}
              </p>
              <span className="text-gray-600 shrink-0 text-[10px]">
                {relativeTime(entry.timestamp)}
              </span>
            </div>
          ))}
        </div>
      )}
    </motion.div>
  );
}
