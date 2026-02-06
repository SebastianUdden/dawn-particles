"use client";

import { motion } from "framer-motion";
import type { DashboardStats } from "@/types/agent";

interface StatsBarProps {
  stats: DashboardStats;
}

const containerVariants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.1,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: "easeOut" } },
};

export default function StatsBar({ stats }: StatsBarProps) {
  const statItems = [
    { label: "Total Agents", value: stats.totalAgents.toString(), icon: "\u2726" },
    { label: "Active Now", value: stats.activeAgents.toString(), icon: "\u26A1" },
    {
      label: "Tasks Completed",
      value: `${stats.tasksCompleted}/${stats.totalTasks}`,
      icon: "\u2714",
    },
    { label: "Uptime", value: stats.uptime, icon: "\u29D7" },
  ];

  return (
    <motion.div
      className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4"
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      {statItems.map((item) => (
        <motion.div
          key={item.label}
          variants={itemVariants}
          className="glass glass-hover rounded-xl p-4 flex items-center gap-3 transition-all duration-300"
        >
          <span className="text-2xl">{item.icon}</span>
          <div className="min-w-0">
            <p className="text-xs text-gray-400 uppercase tracking-wider truncate">
              {item.label}
            </p>
            <p className="text-xl font-bold text-white">{item.value}</p>
          </div>
        </motion.div>
      ))}
    </motion.div>
  );
}
