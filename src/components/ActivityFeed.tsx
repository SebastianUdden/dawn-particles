"use client";

import { motion } from "framer-motion";
import type { Agent } from "@/types/agent";

interface ActivityFeedProps {
  agents: Agent[];
}

const typeColors: Record<string, string> = {
  info: "bg-blue-400",
  success: "bg-green-400",
  warning: "bg-yellow-400",
  error: "bg-red-400",
  code: "bg-purple-400",
};

function relativeTime(timestamp: string): string {
  const diff = Date.now() - new Date(timestamp).getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  return `${hours}h ago`;
}

export default function ActivityFeed({ agents }: ActivityFeedProps) {
  // Combine all agents' activity logs and sort by timestamp descending
  const allActivities = agents
    .flatMap((agent) =>
      agent.activityLog.map((entry) => ({
        ...entry,
        agentName: agent.name,
        agentColor: agent.color,
      }))
    )
    .sort(
      (a, b) =>
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    )
    .slice(0, 20);

  return (
    <motion.aside
      initial={{ opacity: 0, x: 30 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.6, ease: "easeOut", delay: 0.3 }}
      className="glass rounded-2xl p-4 flex flex-col h-full max-h-[calc(100vh-12rem)]"
    >
      <h2 className="text-sm font-semibold text-white uppercase tracking-wider mb-3">
        Activity Feed
      </h2>

      <div className="flex-1 overflow-y-auto space-y-2 pr-1">
        {allActivities.map((entry, i) => (
          <motion.div
            key={entry.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: i * 0.03 }}
            className="flex items-start gap-2 py-1.5 border-b border-white/5 last:border-b-0"
          >
            <span
              className={`mt-1.5 w-1.5 h-1.5 rounded-full shrink-0 ${typeColors[entry.type] || "bg-gray-400"}`}
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-semibold text-gray-300">
                  {entry.agentName}
                </span>
                <span className="text-[10px] text-gray-600">
                  {relativeTime(entry.timestamp)}
                </span>
              </div>
              <p className="text-xs text-gray-400 line-clamp-2 mt-0.5">
                {entry.message}
              </p>
            </div>
          </motion.div>
        ))}
      </div>
    </motion.aside>
  );
}
