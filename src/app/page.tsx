"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAgents } from "@/hooks/useAgents";
import type { AgentMode } from "@/hooks/useAgents";
import AgentCard from "@/components/AgentCard";
import StatsBar from "@/components/StatsBar";
import ActivityFeed from "@/components/ActivityFeed";
import ParticleField from "@/components/ParticleField";
import GlowOrb from "@/components/GlowOrb";
import ShimmerText from "@/components/ShimmerText";
import GravityControls from "@/components/GravityControls";

// ---------------------------------------------------------------------------
// Framer Motion Variants
// ---------------------------------------------------------------------------

const headerVariants = {
  hidden: { opacity: 0, y: -30, filter: "blur(8px)" },
  visible: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { duration: 0.9, ease: [0.22, 1, 0.36, 1] },
  },
};

const subtitleVariants = {
  hidden: { opacity: 0, y: -12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.7, delay: 0.3, ease: [0.22, 1, 0.36, 1] },
  },
};

const dividerVariants = {
  hidden: { scaleX: 0, opacity: 0 },
  visible: {
    scaleX: 1,
    opacity: 1,
    transition: { duration: 0.9, delay: 0.45, ease: [0.22, 1, 0.36, 1] },
  },
};

const statsVariants = {
  hidden: { opacity: 0, y: 24 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, delay: 0.5, ease: "easeOut" },
  },
};

const gridContainerVariants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.1,
      delayChildren: 0.65,
    },
  },
};

const cardWrapperVariants = {
  hidden: { opacity: 0, y: 36, scale: 0.96 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      duration: 0.5,
      ease: [0.22, 1, 0.36, 1],
    },
  },
};

const sidebarVariants = {
  hidden: { opacity: 0, x: 60 },
  visible: {
    opacity: 1,
    x: 0,
    transition: {
      duration: 0.7,
      delay: 1.0,
      ease: [0.22, 1, 0.36, 1],
    },
  },
};

const footerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { duration: 1.2, delay: 1.5, ease: "easeOut" },
  },
};

// ---------------------------------------------------------------------------
// Mode indicator label + color
// ---------------------------------------------------------------------------

function modeLabel(mode: AgentMode): string {
  switch (mode) {
    case "file":
      return "Live";
    case "simulation":
      return "Simulation";
    case "connecting":
      return "Connecting...";
  }
}

function modeDotClass(mode: AgentMode): string {
  switch (mode) {
    case "file":
      return "bg-emerald-400";
    case "simulation":
      return "bg-amber-400";
    case "connecting":
      return "bg-gray-400 animate-pulse";
  }
}

// ---------------------------------------------------------------------------
// Dashboard Page
// ---------------------------------------------------------------------------

export default function DashboardPage() {
  const { agents, getStats, mode } = useAgents();
  const stats = getStats();

  const [gravitationalPull, setGravitationalPull] = useState(0.3);
  const [gravityRadius, setGravityRadius] = useState(200);
  const [immersive, setImmersive] = useState(true);

  const [currentTime, setCurrentTime] = useState<string>("");

  useEffect(() => {
    const format = () =>
      new Date().toLocaleString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: true,
      });

    setCurrentTime(format());
    const interval = setInterval(() => setCurrentTime(format()), 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <>
      {/* ================================================================== */}
      {/*  BACKGROUND LAYER — fixed, behind all content                     */}
      {/* ================================================================== */}
      <div className="fixed inset-0 z-0 pointer-events-none" aria-hidden>
        <ParticleField gravitationalPull={gravitationalPull} gravityRadius={gravityRadius} />
        <GlowOrb />
      </div>

      {/* ================================================================== */}
      {/*  IMMERSIVE TOGGLE — always visible                                */}
      {/* ================================================================== */}
      <button
        onClick={() => setImmersive((v) => !v)}
        className="fixed top-5 right-5 z-50 pointer-events-auto glass w-9 h-9 rounded-full flex items-center justify-center text-white/50 hover:text-white/90 hover:scale-110 transition-all duration-200 border border-white/10 hover:border-white/20"
        aria-label={immersive ? "Show dashboard" : "Deep water lights"}
        title={immersive ? "Show dashboard" : "Deep water lights"}
      >
        <span className="text-sm">{immersive ? "◉" : "◎"}</span>
      </button>

      {/* ================================================================== */}
      {/*  CONTENT SHELL                                                     */}
      {/* ================================================================== */}
      <AnimatePresence>
        {!immersive && (
          <motion.div
            key="dashboard"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, filter: "blur(8px)", transition: { duration: 0.5 } }}
            transition={{ duration: 0.5 }}
            className="relative z-10 flex min-h-screen flex-col px-4 sm:px-6 lg:px-10 xl:px-16 py-8 lg:py-10 max-w-[1600px] mx-auto"
          >

            {/* ---------------------------------------------------------------- */}
            {/*  HEADER                                                          */}
            {/* ---------------------------------------------------------------- */}
            <header className="mb-10 lg:mb-12 text-center">
              <motion.div
                variants={headerVariants}
                initial="hidden"
                animate="visible"
              >
                <ShimmerText
                  as="h1"
                  className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-tight"
                >
                  <span className="text-gradient">Agent Command Center</span>
                </ShimmerText>
              </motion.div>

              <motion.p
                variants={subtitleVariants}
                initial="hidden"
                animate="visible"
                className="mt-3 text-sm sm:text-base text-gray-400/80 tracking-wide font-light"
              >
                Real-time agent orchestration dashboard
              </motion.p>

              {/* Decorative gradient divider */}
              <motion.div
                variants={dividerVariants}
                initial="hidden"
                animate="visible"
                className="mx-auto mt-6 h-px w-56 origin-center bg-gradient-to-r from-transparent via-neon-purple/60 to-transparent"
              />
            </header>

            {/* ---------------------------------------------------------------- */}
            {/*  STATS ROW                                                       */}
            {/* ---------------------------------------------------------------- */}
            <motion.section
              variants={statsVariants}
              initial="hidden"
              animate="visible"
              className="mb-10"
            >
              <StatsBar stats={stats} />
            </motion.section>

            {/* ---------------------------------------------------------------- */}
            {/*  MAIN CONTENT — Agent Grid + Activity Sidebar                    */}
            {/* ---------------------------------------------------------------- */}
            <div className="flex flex-1 gap-6 lg:gap-8 items-start">

              {/* --- Agent Card Grid --- */}
              <motion.div
                className="flex-1 min-w-0"
                variants={gridContainerVariants}
                initial="hidden"
                animate="visible"
              >
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                  <AnimatePresence>
                    {agents.map((agent, i) => (
                      <motion.div
                        key={agent.id}
                        variants={cardWrapperVariants}
                        layout
                      >
                        <AgentCard agent={agent} index={i} />
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
              </motion.div>

              {/* --- Activity Feed Sidebar --- */}
              <motion.div
                variants={sidebarVariants}
                initial="hidden"
                animate="visible"
                className="hidden lg:block w-80 xl:w-96 shrink-0 sticky top-8"
              >
                <ActivityFeed agents={agents} />
              </motion.div>
            </div>

            {/* ---------------------------------------------------------------- */}
            {/*  FOOTER                                                          */}
            {/* ---------------------------------------------------------------- */}
            <motion.footer
              variants={footerVariants}
              initial="hidden"
              animate="visible"
              className="mt-16 mb-2 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-gray-500/70 select-none"
            >
              <span className="tracking-wide flex items-center gap-2">
                Powered by{" "}
                <span className="text-gradient font-medium">Agent Teams</span>
                <span className="inline-flex items-center gap-1 ml-2 px-2 py-0.5 rounded-full bg-white/5 border border-white/10">
                  <span className={`inline-block w-1.5 h-1.5 rounded-full ${modeDotClass(mode)}`} />
                  <span className="text-gray-400 font-mono text-[10px]">
                    {modeLabel(mode)}
                  </span>
                </span>
              </span>
              <span className="font-mono tabular-nums tracking-tight">
                {currentTime}
              </span>
            </motion.footer>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ---------------------------------------------------------------- */}
      {/*  GRAVITY CONTROLS — fixed overlay, always visible                 */}
      {/* ---------------------------------------------------------------- */}
      <GravityControls
        gravitationalPull={gravitationalPull}
        gravityRadius={gravityRadius}
        onPullChange={setGravitationalPull}
        onRadiusChange={setGravityRadius}
      />
    </>
  );
}
