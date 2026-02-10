"use client";

import { useState } from "react";
import ParticleField from "@/components/ParticleField";
import GlowOrb from "@/components/GlowOrb";
import GravityControls from "@/components/GravityControls";

// ---------------------------------------------------------------------------
// Visual Life Page – pure immersive mode
// ---------------------------------------------------------------------------

export default function VisualLifePage() {
  const [gravitationalPull, setGravitationalPull] = useState(0.3);
  const [gravityRadius, setGravityRadius] = useState(200);

  return (
    <>
      {/* ================================================================== */}
      {/*  BACKGROUND LAYER — fixed, behind all content                     */}
      {/* ================================================================== */}
      <div className="fixed inset-0 z-0 pointer-events-none" aria-hidden>
        <ParticleField
          gravitationalPull={gravitationalPull}
          gravityRadius={gravityRadius}
        />
        <GlowOrb />
      </div>

      {/* ---------------------------------------------------------------- */}
      {/*  GRAVITY CONTROLS — fixed overlay, always visible                */}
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
