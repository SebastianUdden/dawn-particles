"use client";

import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";

export interface GravityControlsProps {
  gravitationalPull: number;
  gravityRadius: number;
  onPullChange: (value: number) => void;
  onRadiusChange: (value: number) => void;
}

const NEON_PURPLE = "#7b2ff7";
const TRACK_BG = "rgba(255, 255, 255, 0.06)";
const TRACK_BORDER = "rgba(255, 255, 255, 0.04)";

function sliderTrackStyle(fillPercent: number): React.CSSProperties {
  return {
    WebkitAppearance: "none",
    appearance: "none" as const,
    width: "100%",
    height: 4,
    borderRadius: 2,
    background: `linear-gradient(to right, ${NEON_PURPLE} 0%, ${NEON_PURPLE} ${fillPercent}%, ${TRACK_BG} ${fillPercent}%, ${TRACK_BG} 100%)`,
    border: `1px solid ${TRACK_BORDER}`,
    outline: "none",
    cursor: "pointer",
  };
}

/* ---------- component ---------- */

export default function GravityControls({
  gravitationalPull,
  gravityRadius,
  onPullChange,
  onRadiusChange,
}: GravityControlsProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  const pullFill = useMemo(
    () => (gravitationalPull / 1) * 100,
    [gravitationalPull],
  );
  const radiusFill = useMemo(
    () => ((gravityRadius - 50) / (500 - 50)) * 100,
    [gravityRadius],
  );

  const handleReset = () => {
    onPullChange(0);
    onRadiusChange(200);
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 pointer-events-auto">
      <AnimatePresence mode="wait">
        {isExpanded ? (
          <motion.div
            key="panel"
            initial={{ opacity: 0, y: 80, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 40, scale: 0.95 }}
            transition={{
              type: "spring",
              stiffness: 260,
              damping: 24,
              mass: 0.8,
            }}
            className="glass glow-purple rounded-2xl w-72 overflow-hidden"
          >
            {/* ---- Header ---- */}
            <div className="flex items-center justify-between px-4 pt-4 pb-2">
              <div className="flex items-center gap-2">
                <span
                  className="text-sm select-none"
                  style={{
                    color: NEON_PURPLE,
                    textShadow: `0 0 8px rgba(123, 47, 247, 0.6)`,
                  }}
                >
                  ✦
                </span>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-300">
                  Gravitational Pull
                </h3>
              </div>
              <button
                onClick={() => setIsExpanded(false)}
                className="w-6 h-6 flex items-center justify-center rounded-full text-gray-500 hover:text-gray-300 hover:bg-white/5 transition-colors text-xs"
                aria-label="Collapse panel"
              >
                ✕
              </button>
            </div>

            {/* ---- Divider ---- */}
            <div className="mx-4 h-px bg-white/5" />

            {/* ---- Sliders ---- */}
            <div className="px-4 pt-3 pb-2 space-y-4">
              {/* Pull Strength */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] text-gray-400 font-medium">
                    Pull Strength
                  </label>
                  <span className="text-[11px] text-neon-purple font-mono font-semibold tabular-nums">
                    {Math.round(gravitationalPull * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={gravitationalPull}
                  onChange={(e) => onPullChange(parseFloat(e.target.value))}
                  className="gravity-slider"
                  style={sliderTrackStyle(pullFill)}
                />
              </div>

              {/* Gravity Radius */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] text-gray-400 font-medium">
                    Gravity Radius
                  </label>
                  <span className="text-[11px] text-neon-purple font-mono font-semibold tabular-nums">
                    {gravityRadius}px
                  </span>
                </div>
                <input
                  type="range"
                  min={50}
                  max={500}
                  step={10}
                  value={gravityRadius}
                  onChange={(e) => onRadiusChange(parseFloat(e.target.value))}
                  className="gravity-slider"
                  style={sliderTrackStyle(radiusFill)}
                />
              </div>
            </div>

            {/* ---- Reset ---- */}
            <div className="px-4 pb-4 pt-1">
              <button
                onClick={handleReset}
                className="w-full py-1.5 rounded-lg text-[11px] font-medium tracking-wide text-gray-400 hover:text-white border border-white/5 hover:border-neon-purple/30 hover:bg-neon-purple/5 transition-all duration-200"
              >
                Reset
              </button>
            </div>
          </motion.div>
        ) : (
          <motion.button
            key="collapsed"
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.5 }}
            transition={{
              type: "spring",
              stiffness: 400,
              damping: 22,
            }}
            onClick={() => setIsExpanded(true)}
            className="glass glow-purple w-11 h-11 rounded-full flex items-center justify-center hover:scale-110 transition-transform duration-200"
            aria-label="Expand gravity controls"
            style={{
              color: NEON_PURPLE,
              textShadow: "0 0 10px rgba(123, 47, 247, 0.7)",
            }}
          >
            <span className="text-base select-none">✦</span>
          </motion.button>
        )}
      </AnimatePresence>

      {/*
       * Slider thumb styling (pseudo-elements can't be set via inline styles).
       * We use a plain <style> tag scoped by the .gravity-slider class name.
       */}
      <style>{`
        .gravity-slider::-webkit-slider-thumb {
          -webkit-appearance: none;
          appearance: none;
          width: 14px;
          height: 14px;
          border-radius: 50%;
          background: ${NEON_PURPLE};
          border: 2px solid rgba(123, 47, 247, 0.8);
          box-shadow: 0 0 8px rgba(123, 47, 247, 0.5),
                      0 0 20px rgba(123, 47, 247, 0.2);
          cursor: pointer;
          transition: box-shadow 0.2s ease, transform 0.15s ease;
        }

        .gravity-slider::-webkit-slider-thumb:hover {
          box-shadow: 0 0 12px rgba(123, 47, 247, 0.7),
                      0 0 30px rgba(123, 47, 247, 0.3);
          transform: scale(1.15);
        }

        .gravity-slider::-moz-range-thumb {
          width: 14px;
          height: 14px;
          border-radius: 50%;
          background: ${NEON_PURPLE};
          border: 2px solid rgba(123, 47, 247, 0.8);
          box-shadow: 0 0 8px rgba(123, 47, 247, 0.5),
                      0 0 20px rgba(123, 47, 247, 0.2);
          cursor: pointer;
          transition: box-shadow 0.2s ease, transform 0.15s ease;
        }

        .gravity-slider::-moz-range-thumb:hover {
          box-shadow: 0 0 12px rgba(123, 47, 247, 0.7),
                      0 0 30px rgba(123, 47, 247, 0.3);
          transform: scale(1.15);
        }

        .gravity-slider::-moz-range-track {
          height: 4px;
          border-radius: 2px;
          background: rgba(255, 255, 255, 0.06);
          border: 1px solid rgba(255, 255, 255, 0.04);
        }

        .gravity-slider::-moz-range-progress {
          height: 4px;
          border-radius: 2px;
          background: ${NEON_PURPLE};
        }
      `}</style>
    </div>
  );
}
