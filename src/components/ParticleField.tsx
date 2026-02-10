"use client";

import { useEffect, useRef, useCallback } from "react";

// =====================================================================
// Types
// =====================================================================

interface Fish {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  alpha: number;
  baseAlpha: number;
  pulseSpeed: number;
  pulseOffset: number;
  isShark?: boolean;
  schoolImmuneUntil?: number;
  packImmuneUntil?: number;      // sharks: cooldown after leaving a pack
  depth: number;           // 0 = foreground, 1 = far background
  flash: number;           // bioluminescent flash intensity (0–1), decays per frame
  trail: { x: number; y: number }[];
  // Population dynamics
  foodEaten: number;       // sharks: kills tracked for reproduction
  lastAteAt: number;       // sharks: timestamp of last meal (starvation timer)
  dead: boolean;           // flagged for deferred removal
  spawnedAt: number;       // timestamp for fade-in effect
  lastReproductionAt?: number; // cooldown between reproductions
  // Migration
  migratingDir?: number;       // -1 = leftward, 1 = rightward, 0/undefined = none
  migratingUntil?: number;     // timestamp when migration ends
}

interface ConnectionPulse {
  fromIdx: number;
  toIdx: number;
  progress: number;        // 0 → 1 along the line
  color: string;
}

interface Leviathan {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  breathOffset: number;
  body: { x: number; y: number; z: number }[];  // trailing body segments with depth
  z: number;           // current depth (0 = close/large, 1 = far/small)
  zVel: number;        // depth velocity
  lastAteAt: number;   // timestamp of last meal (hunger slowdown)
}

export interface ParticleFieldProps {
  gravitationalPull?: number;
  gravityRadius?: number;
}

// =====================================================================
// Constants
// =====================================================================

const FISH_COUNT = 120;
const CONNECTION_DISTANCE = 80;
const CONNECTION_OPACITY = 0.06;
const MOUSE_THROTTLE_MS = 16;

// Gravity
const GRAVITY_DAMPING = 0.97;
const GRAVITY_MAX_SPEED = 1.8;
const GRAVITY_SWIM_STRENGTH = 0.35;
const GRAVITY_FORCE_SCALE = 0.06;
const SCATTER_DURATION_MS = 1000;
const SCATTER_FORCE_MULTIPLIER = 3.5;

// Sharks
const SHARK_COUNT = 4;
const SHARK_AVOIDANCE_RADIUS = 120;
const SHARK_AVOIDANCE_FORCE = 0.08;

// Boids
const BOID_PERCEPTION = 55;
const BOID_SEPARATION_DIST = 22;
const BOID_COHESION = 0.00052;
const BOID_ALIGNMENT = 0.012;
const BOID_SEPARATION = 0.04;
const BOID_MAX_SCHOOL_SIZE = 12;
const BOID_BASE_DAMPING = 0.998;
const BOID_MAX_SPEED = 0.7;
const BOID_SCATTER_CHANCE = 0.003;

// Migration
const MIGRATION_MIN_SCHOOL = 4;           // min neighbors to trigger migration
const MIGRATION_BASE_CHANCE = 0.00002;    // base per-frame chance
const MIGRATION_CHANCE_PER_NEIGHBOR = 0.000015; // extra chance per neighbor
const MIGRATION_PULL = 0.006;             // horizontal force during migration
const MIGRATION_SPEED_MULT = 0.55;        // migrating fish move slower
const MIGRATION_SPREAD_RADIUS = 70;       // spread migration call to nearby fish

// Shark hunting
const SHARK_PERCEPTION = 300;
const SHARK_STEER_FORCE = 0.015;
const SHARK_CRUISE_SPEED = 0.7;
const SHARK_CHARGE_SPEED = 1.1;

// Shark pack hunting
const SHARK_PACK_RADIUS = 250;          // sharks within this form a pack
const SHARK_PACK_SCATTER_CHANCE = 0.002; // chance per frame a pack member breaks off
const SHARK_PACK_SPREAD = 0.8;          // how much pack members fan out around prey

// Ambient ocean current
const CURRENT_CYCLE = 1800;       // ~30s at 60fps for a full direction shift
const CURRENT_STRENGTH = 0.0012;

// Bioluminescent flash
const FLASH_DECAY = 0.94;
const FLASH_FLEE_INTENSITY = 0.7;
const FLASH_SCATTER_INTENSITY = 1.0;
const FLASH_CHAIN_RADIUS = 45;
const FLASH_CHAIN_INTENSITY = 0.25;
const FLASH_THRESHOLD = 0.05;     // below this, snap to 0

// Trails
const TRAIL_LENGTH = 5;
const TRAIL_SPEED_THRESHOLD = 0.4;

// Depth layers
const DEPTH_SPEED_SCALE = 0.5;    // deepest particles move at 50% speed
const DEPTH_ALPHA_SCALE = 0.4;    // deepest particles are 40% as bright
const DEPTH_RADIUS_SCALE = 0.5;   // deepest particles are 50% size

// Connection pulses
const PULSE_CHANCE = 0.0015;
const PULSE_SPEED = 0.025;
const MAX_PULSES = 8;

// Population dynamics
const FISH_MAX_POPULATION = 300;
const SHARK_MAX_POPULATION = 10;
const FISH_REPRODUCTION_CHANCE = 0.0008;     // per-fish per-frame chance
const FISH_SCHOOL_MIN_NEIGHBORS = 5;         // must have this many neighbors to reproduce
const FISH_REPRODUCTION_COOLDOWN = 3000;     // ms between spawns per fish
const EAT_COLLISION_RADIUS_SHARK = 18;       // shark eats fish within this px
const EAT_COLLISION_RADIUS_LEVIATHAN = 25;   // leviathan eats fish/sharks within HEAD only
const SHARK_FOOD_TO_REPRODUCE = 5;           // kills needed before shark can reproduce (pack)
const SHARK_MITOSIS_FOOD = 8;               // kills needed for solo mitosis
const SHARK_MITOSIS_CHANCE = 0.002;          // per-frame chance once well-fed
const SHARK_STARVE_TIME = 90000;             // ms without eating before shark dies
const SHARK_MIN_SURVIVORS = 4;               // last N sharks are immune to starvation
const SPAWN_FADE_DURATION = 1500;            // ms for new creature fade-in

// Leviathan (world event — apex predator)
const LEVIATHAN_SPAWN_INTERVAL = 1800;       // ~30s at 60fps
const LEVIATHAN_RADIUS = 22;
const LEVIATHAN_SPEED = 0.45;
const LEVIATHAN_WAKE_RADIUS = 250;           // fish draft behind it
const LEVIATHAN_WAKE_PULL = 0.02;
const LEVIATHAN_SCARE_RADIUS = 400;          // sharks flee within this
const LEVIATHAN_SHARK_FLEE_FORCE = 0.06;
const LEVIATHAN_COLOR_CORE = "140, 200, 255";      // icy blue core
const LEVIATHAN_COLOR_AURA = "20, 40, 80";         // deep cold aura

// =====================================================================
// Colors
// =====================================================================

const FISH_COLORS = [
  "0, 212, 255",   // neon-blue
  "123, 47, 247",  // neon-purple
  "255, 45, 149",  // neon-pink
];

const SHARK_COLORS = [
  "255, 255, 255",
  "0, 255, 180",
  "180, 120, 255",
  "255, 200, 80",
];

// =====================================================================
// Factories
// =====================================================================

function createFish(width: number, height: number): Fish {
  const colorIdx = Math.floor(Math.random() * FISH_COLORS.length);
  const depth = Math.random();
  const depthFactor = 1 - depth * (1 - DEPTH_SPEED_SCALE);
  const baseAlpha = (0.3 + Math.random() * 0.5) * (1 - depth * (1 - DEPTH_ALPHA_SCALE));
  return {
    x: Math.random() * width,
    y: Math.random() * height,
    vx: (Math.random() - 0.5) * 0.7 * depthFactor,
    vy: (Math.random() - 0.5) * 0.7 * depthFactor,
    radius: (1 + Math.random() * 2) * (1 - depth * (1 - DEPTH_RADIUS_SCALE)),
    color: FISH_COLORS[colorIdx],
    alpha: baseAlpha,
    baseAlpha,
    pulseSpeed: 0.005 + Math.random() * 0.015,
    pulseOffset: Math.random() * Math.PI * 2,
    depth,
    flash: 0,
    trail: [],
    foodEaten: 0,
    lastAteAt: Date.now(),
    dead: false,
    spawnedAt: Date.now(),
  };
}

function spawnFishNear(parent: Fish): Fish {
  const depth = parent.depth + (Math.random() - 0.5) * 0.1;
  const clampedDepth = Math.max(0, Math.min(1, depth));
  const baseAlpha = (0.3 + Math.random() * 0.5) * (1 - clampedDepth * (1 - DEPTH_ALPHA_SCALE));
  const colorIdx = Math.floor(Math.random() * FISH_COLORS.length);
  return {
    x: parent.x + (Math.random() - 0.5) * 20,
    y: parent.y + (Math.random() - 0.5) * 20,
    vx: parent.vx + (Math.random() - 0.5) * 0.3,
    vy: parent.vy + (Math.random() - 0.5) * 0.3,
    radius: (1 + Math.random() * 2) * (1 - clampedDepth * (1 - DEPTH_RADIUS_SCALE)),
    color: FISH_COLORS[colorIdx],
    alpha: 0, // starts invisible, fades in
    baseAlpha,
    pulseSpeed: 0.005 + Math.random() * 0.015,
    pulseOffset: Math.random() * Math.PI * 2,
    depth: clampedDepth,
    flash: 0,
    trail: [],
    foodEaten: 0,
    lastAteAt: Date.now(),
    dead: false,
    spawnedAt: Date.now(),
  };
}

function createShark(width: number, height: number, index: number): Fish {
  const baseAlpha = 0.5 + Math.random() * 0.3;
  const angle = Math.random() * Math.PI * 2;
  const speed = 0.3 + Math.random() * 0.4;
  return {
    x: Math.random() * width,
    y: Math.random() * height,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    radius: 4 + Math.random() * 3,
    color: SHARK_COLORS[index % SHARK_COLORS.length],
    alpha: baseAlpha,
    baseAlpha,
    pulseSpeed: 0.008 + Math.random() * 0.01,
    pulseOffset: Math.random() * Math.PI * 2,
    isShark: true,
    depth: 0,
    flash: 0,
    trail: [],
    foodEaten: 0,
    lastAteAt: Date.now(),
    dead: false,
    spawnedAt: Date.now(),
  };
}

function spawnSharkNear(parent: Fish): Fish {
  const baseAlpha = 0.5 + Math.random() * 0.3;
  const colorIdx = Math.floor(Math.random() * SHARK_COLORS.length);
  return {
    x: parent.x + (Math.random() - 0.5) * 30,
    y: parent.y + (Math.random() - 0.5) * 30,
    vx: parent.vx + (Math.random() - 0.5) * 0.2,
    vy: parent.vy + (Math.random() - 0.5) * 0.2,
    radius: 4 + Math.random() * 3,
    color: SHARK_COLORS[colorIdx],
    alpha: 0, // starts invisible, fades in
    baseAlpha,
    pulseSpeed: 0.008 + Math.random() * 0.01,
    pulseOffset: Math.random() * Math.PI * 2,
    isShark: true,
    depth: 0,
    flash: 0,
    trail: [],
    foodEaten: 0,
    lastAteAt: Date.now(),
    dead: false,
    spawnedAt: Date.now(),
  };
}

// =====================================================================
// Component
// =====================================================================

export default function ParticleField({
  gravitationalPull = 0,
  gravityRadius = 200,
}: ParticleFieldProps = {}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fishRef = useRef<Fish[]>([]);
  const sharksRef = useRef<Fish[]>([]);
  const pulsesRef = useRef<ConnectionPulse[]>([]);
  const animFrameRef = useRef<number>(0);
  const lastMouseMoveRef = useRef<number>(0);
  const dimensionsRef = useRef({ width: 0, height: 0 });
  const timeRef = useRef<number>(0);
  const canvasMouseRef = useRef({ x: -9999, y: -9999 });
  const scatterUntilRef = useRef<number>(0);
  const leviathanRef = useRef<Leviathan | null>(null);
  const lastLeviathanSpawnRef = useRef<number>(0);

  const handleClick = useCallback(() => {
    scatterUntilRef.current = Date.now() + SCATTER_DURATION_MS;
  }, []);

  const handleMouseMove = useCallback((e: MouseEvent) => {
    const now = Date.now();
    if (now - lastMouseMoveRef.current < MOUSE_THROTTLE_MS) return;
    lastMouseMoveRef.current = now;
    canvasMouseRef.current = { x: e.clientX, y: e.clientY };
  }, []);

  const initParticles = useCallback((width: number, height: number) => {
    fishRef.current = Array.from({ length: FISH_COUNT }, () =>
      createFish(width, height)
    );
    sharksRef.current = Array.from({ length: SHARK_COUNT }, (_, i) =>
      createShark(width, height, i)
    );
    pulsesRef.current = [];
  }, []);

  const gravitationalPullRef = useRef(gravitationalPull);
  const gravityRadiusRef = useRef(gravityRadius);
  gravitationalPullRef.current = gravitationalPull;
  gravityRadiusRef.current = gravityRadius;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const setSize = () => {
      const dpr = window.devicePixelRatio || 1;
      const width = window.innerWidth;
      const height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      dimensionsRef.current = { width, height };

      if (fishRef.current.length === 0) {
        initParticles(width, height);
      }
    };

    setSize();
    window.addEventListener("resize", setSize);
    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("click", handleClick);

    const animate = () => {
      const { width, height } = dimensionsRef.current;
      timeRef.current += 1;
      const t = timeRef.current;

      ctx.clearRect(0, 0, width, height);

      const fish = fishRef.current;
      const sharks = sharksRef.current;
      const pulses = pulsesRef.current;

      // Gravity settings
      const pull = gravitationalPullRef.current;
      const gRadius = gravityRadiusRef.current;
      const gmx = canvasMouseRef.current.x;
      const gmy = canvasMouseRef.current.y;
      const isScattering = Date.now() < scatterUntilRef.current;
      const gravityActive = (pull > 0 || isScattering) && gmx > -9000;

      // Ambient ocean current — direction shifts smoothly over ~30s
      const currentAngle = (t / CURRENT_CYCLE) * Math.PI * 2;
      const currentX = Math.cos(currentAngle) * CURRENT_STRENGTH;
      const currentY = Math.sin(currentAngle * 0.7) * CURRENT_STRENGTH * 0.6;

      // ===========================================================
      // Mega predator — world event
      // ===========================================================
      let leviathanHunting = false;
      let leviathan= leviathanRef.current;

      // Spawn check
      if (!leviathan&& t - lastLeviathanSpawnRef.current >= LEVIATHAN_SPAWN_INTERVAL) {
        lastLeviathanSpawnRef.current = t;
        // Pick a random edge to enter from
        const edge = Math.floor(Math.random() * 4);
        let mx: number, my: number, mvx: number, mvy: number;
        const angleJitter = (Math.random() - 0.5) * 0.6; // slight curve
        if (edge === 0) {        // left
          mx = -60; my = Math.random() * height;
          mvx = LEVIATHAN_SPEED; mvy = angleJitter * LEVIATHAN_SPEED;
        } else if (edge === 1) { // right
          mx = width + 60; my = Math.random() * height;
          mvx = -LEVIATHAN_SPEED; mvy = angleJitter * LEVIATHAN_SPEED;
        } else if (edge === 2) { // top
          mx = Math.random() * width; my = -60;
          mvx = angleJitter * LEVIATHAN_SPEED; mvy = LEVIATHAN_SPEED;
        } else {                 // bottom
          mx = Math.random() * width; my = height + 60;
          mvx = angleJitter * LEVIATHAN_SPEED; mvy = -LEVIATHAN_SPEED;
        }
        leviathan = {
          x: mx, y: my, vx: mvx, vy: mvy,
          radius: LEVIATHAN_RADIUS,
          alpha: 0,
          breathOffset: Math.random() * Math.PI * 2,
          body: [],
          z: 0.5,
          zVel: 0,
          lastAteAt: Date.now(),
        };
        leviathanRef.current = leviathan;
      }

      // Update leviathan
      if (leviathan) {
        // Hunt nearest big light — steer toward it
        let closestShark: Fish | null = null;
        let closestSharkDist = Infinity;
        for (let b = 0; b < sharks.length; b++) {
          const bl = sharks[b];
          if (bl.dead) continue;
          const dx = bl.x - leviathan.x;
          const dy = bl.y - leviathan.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < closestSharkDist) {
            closestSharkDist = dist;
            closestShark = bl;
          }
        }

        if (closestShark && closestSharkDist < 500) {
          leviathanHunting = true;
          // Steer toward prey
          const hdx = closestShark.x - leviathan.x;
          const hdy = closestShark.y - leviathan.y;
          const hDist = Math.sqrt(hdx * hdx + hdy * hdy);
          if (hDist > 0.1) {
            const steer = 0.008;
            leviathan.vx += (hdx / hDist) * steer;
            leviathan.vy += (hdy / hDist) * steer;
            // Burst when close — lunge at prey
            const burstSpeed = closestSharkDist < 150 ? LEVIATHAN_SPEED * 2.5 : LEVIATHAN_SPEED;
            const levSpd = Math.sqrt(leviathan.vx * leviathan.vx + leviathan.vy * leviathan.vy);
            if (levSpd > 0.01) {
              const lerpRate = closestSharkDist < 150 ? 0.08 : 0.03;
              const targetSpd = levSpd + (burstSpeed - levSpd) * lerpRate;
              leviathan.vx = (leviathan.vx / levSpd) * targetSpd;
              leviathan.vy = (leviathan.vy / levSpd) * targetSpd;
            }
          }
        } else {
          // No prey nearby — gentle arc wandering
          const arcRate = Math.sin(t * 0.003 + leviathan.breathOffset) * 0.003;
          const cosA = Math.cos(arcRate);
          const sinA = Math.sin(arcRate);
          const nvx = leviathan.vx * cosA - leviathan.vy * sinA;
          const nvy = leviathan.vx * sinA + leviathan.vy * cosA;
          leviathan.vx = nvx;
          leviathan.vy = nvy;
        }

        // Z-depth drift — slow undulation between near and far
        leviathan.zVel += (Math.sin(t * 0.004 + leviathan.breathOffset * 3) * 0.0008);
        leviathan.zVel *= 0.96; // damping
        leviathan.z += leviathan.zVel;
        leviathan.z = Math.max(0, Math.min(1, leviathan.z));

        // Store body segment every frame (with current depth)
        leviathan.body.push({ x: leviathan.x, y: leviathan.y, z: leviathan.z });
        const LEVIATHAN_BODY_LENGTH = 176; // ~176 frames of trail = long serpentine body
        if (leviathan.body.length > LEVIATHAN_BODY_LENGTH) leviathan.body.shift();

        leviathan.x += leviathan.vx;
        leviathan.y += leviathan.vy;

        // --- Leviathan eating — HEAD ONLY ---
        // Eat fish
        for (let i = 0; i < fish.length; i++) {
          const f = fish[i];
          if (f.dead) continue;
          const edx = f.x - leviathan.x;
          const edy = f.y - leviathan.y;
          const eDist = Math.sqrt(edx * edx + edy * edy);
          if (eDist < EAT_COLLISION_RADIUS_LEVIATHAN) {
            f.dead = true;
            leviathan.lastAteAt = Date.now();
            // Flash nearby fish (chain reaction feel)
            for (let j = 0; j < fish.length; j++) {
              if (j === i || fish[j].dead) continue;
              const cdx = fish[j].x - f.x;
              const cdy = fish[j].y - f.y;
              if (Math.sqrt(cdx * cdx + cdy * cdy) < FLASH_CHAIN_RADIUS * 1.5) {
                fish[j].flash = Math.max(fish[j].flash, 0.6);
              }
            }
          }
        }
        // Eat sharks
        for (let b = 0; b < sharks.length; b++) {
          const s = sharks[b];
          if (s.dead) continue;
          const edx = s.x - leviathan.x;
          const edy = s.y - leviathan.y;
          const eDist = Math.sqrt(edx * edx + edy * edy);
          if (eDist < EAT_COLLISION_RADIUS_LEVIATHAN) {
            s.dead = true;
            leviathan.lastAteAt = Date.now();
          }
        }

        // Fade in/out near edges
        const edgeDist = Math.min(leviathan.x + 60, width - leviathan.x + 60, leviathan.y + 60, height - leviathan.y + 60);
        const targetAlpha = Math.min(edgeDist / 120, 1) * 0.55;
        leviathan.alpha += (targetAlpha - leviathan.alpha) * 0.03;

        // Remove once fully off-screen
        if (leviathan.x < -120 || leviathan.x > width + 120 || leviathan.y < -120 || leviathan.y > height + 120) {
          leviathanRef.current = null;
          leviathan = null;
        }
      }

      // Mega predator direction (for wake calc)
      let leviathanDirX = 0, leviathanDirY = 0;
      if (leviathan) {
        const levSpd = Math.sqrt(leviathan.vx * leviathan.vx + leviathan.vy * leviathan.vy);
        if (levSpd > 0.01) {
          leviathanDirX = leviathan.vx / levSpd;
          leviathanDirY = leviathan.vy / levSpd;
        }
      }

      // ===========================================================
      // Update fish
      // ===========================================================
      for (let i = 0; i < fish.length; i++) {
        const p = fish[i];
        if (p.dead) continue;
        const depthFactor = 1 - p.depth * (1 - DEPTH_SPEED_SCALE);

        // Store trail position
        const speed = Math.sqrt(p.vx * p.vx + p.vy * p.vy);
        if (speed > TRAIL_SPEED_THRESHOLD) {
          p.trail.push({ x: p.x, y: p.y });
          if (p.trail.length > TRAIL_LENGTH) p.trail.shift();
        } else if (p.trail.length > 0) {
          p.trail.shift(); // fade out trail when slow
        }

        // Ambient current (deeper particles feel it more — they're in the "flow")
        p.vx += currentX * (0.5 + p.depth * 0.5);
        p.vy += currentY * (0.5 + p.depth * 0.5);

        // --- Boids ---
        let sepX = 0, sepY = 0;
        let alignX = 0, alignY = 0;
        let cohX = 0, cohY = 0;
        let neighborCount = 0;

        for (let j = 0; j < fish.length; j++) {
          if (i === j) continue;
          const other = fish[j];
          if (other.dead) continue;
          // Only flock with particles at similar depth
          if (Math.abs(p.depth - other.depth) > 0.35) continue;
          const dx = other.x - p.x;
          const dy = other.y - p.y;
          const dist = Math.sqrt(dx * dx + dy * dy);

          if (dist < BOID_PERCEPTION && dist > 0.1) {
            neighborCount++;
            cohX += other.x;
            cohY += other.y;
            alignX += other.vx;
            alignY += other.vy;

            if (dist < BOID_SEPARATION_DIST) {
              const pushStrength = (BOID_SEPARATION_DIST - dist) / BOID_SEPARATION_DIST;
              sepX -= (dx / dist) * pushStrength;
              sepY -= (dy / dist) * pushStrength;
            }
          }
        }

        const isSchoolImmune = (p.schoolImmuneUntil ?? 0) > Date.now();

        if (neighborCount > 0 && !isSchoolImmune) {
          if (neighborCount < BOID_MAX_SCHOOL_SIZE) {
            cohX = cohX / neighborCount - p.x;
            cohY = cohY / neighborCount - p.y;
            p.vx += cohX * BOID_COHESION;
            p.vy += cohY * BOID_COHESION;

            alignX /= neighborCount;
            alignY /= neighborCount;
            p.vx += (alignX - p.vx) * BOID_ALIGNMENT;
            p.vy += (alignY - p.vy) * BOID_ALIGNMENT;
          }
          p.vx += sepX * BOID_SEPARATION;
          p.vy += sepY * BOID_SEPARATION;
        }

        // Spontaneous scatter
        if (neighborCount > 3 && !isSchoolImmune && Math.random() < BOID_SCATTER_CHANCE) {
          const scatterAngle = Math.random() * Math.PI * 2;
          p.vx = Math.cos(scatterAngle) * 1.5;
          p.vy = Math.sin(scatterAngle) * 1.5;
          p.schoolImmuneUntil = Date.now() + 1000;
          p.flash = Math.max(p.flash, 0.4); // small flash on breakout
        }

        // --- Migration trigger ---
        // Migration ends when fish reaches 15% from the target edge
        let isMigrating = !!(p.migratingDir);
        if (isMigrating) {
          const reachedTarget = p.migratingDir === 1
            ? p.x > width * 0.85
            : p.x < width * 0.15;
          if (reachedTarget) {
            p.migratingDir = 0;
            p.migratingUntil = 0;
            isMigrating = false;
          }
        }
        // Only trigger migration outside the 15% edge zones
        const inEdgeZone = p.x < width * 0.15 || p.x > width * 0.85;
        if (
          !isMigrating &&
          !inEdgeZone &&
          neighborCount >= MIGRATION_MIN_SCHOOL &&
          Math.random() < MIGRATION_BASE_CHANCE + neighborCount * MIGRATION_CHANCE_PER_NEIGHBOR
        ) {
          // Pick direction: migrate toward the far edge
          const dir = p.x < width / 2 ? 1 : -1;
          p.migratingDir = dir;
          // Spread migration call to nearby fish
          for (let j = 0; j < fish.length; j++) {
            if (i === j || fish[j].dead) continue;
            const mdx = fish[j].x - p.x;
            const mdy = fish[j].y - p.y;
            if (Math.sqrt(mdx * mdx + mdy * mdy) < MIGRATION_SPREAD_RADIUS) {
              if (!fish[j].migratingDir) {
                fish[j].migratingDir = dir;
              }
            }
          }
        }

        // --- Apply migration pull ---
        if (isMigrating && p.migratingDir) {
          p.vx += p.migratingDir * MIGRATION_PULL;
          // Slight vertical drift for natural look
          p.vy += Math.sin(t * 0.005 + p.pulseOffset) * MIGRATION_PULL * 0.15;
        }

        p.vx *= BOID_BASE_DAMPING;
        p.vy *= BOID_BASE_DAMPING;

        // --- Mouse gravity / scatter ---
        if (gravityActive) {
          const dx = gmx - p.x;
          const dy = gmy - p.y;
          const dist = Math.sqrt(dx * dx + dy * dy);

          if (dist < gRadius && dist > 0.1) {
            const nx = dx / dist;
            const ny = dy / dist;
            const proximity = 1 - dist / gRadius;
            const direction = isScattering ? -SCATTER_FORCE_MULTIPLIER : 1;
            const effectivePull = isScattering ? Math.max(pull, 0.5) : pull;
            const forceMag = effectivePull * proximity * GRAVITY_FORCE_SCALE * direction;

            const ax = nx * forceMag;
            const ay = ny * forceMag;
            const swimDir = (i % 2 === 0) ? 1 : -1;
            const wobble = Math.sin(t * 0.02 + p.pulseOffset) * 0.3;
            const swimMag = pull * proximity * GRAVITY_FORCE_SCALE * GRAVITY_SWIM_STRENGTH;
            const sx = (-ny * swimDir + wobble * nx) * swimMag;
            const sy = (nx * swimDir + wobble * ny) * swimMag;

            p.vx += ax + sx;
            p.vy += ay + sy;
            p.vx *= GRAVITY_DAMPING;
            p.vy *= GRAVITY_DAMPING;

            // Flash on scatter
            if (isScattering && proximity > 0.3) {
              p.flash = Math.max(p.flash, FLASH_SCATTER_INTENSITY * proximity);
            }
          }
        }

        // --- Flee from sharks ---
        for (let b = 0; b < sharks.length; b++) {
          const big = sharks[b];
          if (big.dead) continue;
          const bdx = p.x - big.x;
          const bdy = p.y - big.y;
          const bDist = Math.sqrt(bdx * bdx + bdy * bdy);
          if (bDist < SHARK_AVOIDANCE_RADIUS && bDist > 0.1) {
            const bNx = bdx / bDist;
            const bNy = bdy / bDist;
            const proximity = 1 - bDist / SHARK_AVOIDANCE_RADIUS;
            const flee = proximity * proximity * SHARK_AVOIDANCE_FORCE;
            p.vx += bNx * flee;
            p.vy += bNy * flee;

            // Bioluminescent flash when startled by predator
            if (proximity > 0.4) {
              p.flash = Math.max(p.flash, FLASH_FLEE_INTENSITY * proximity);
            }
          }
        }

        // --- Draft behind leviathan (hide in its wake) ---
        if (leviathan) {
          const mdx = p.x - leviathan.x;
          const mdy = p.y - leviathan.y;
          const mDist = Math.sqrt(mdx * mdx + mdy * mdy);
          if (mDist < LEVIATHAN_WAKE_RADIUS && mDist > 0.1) {
            // Wake point is behind the leviathan
            const wakeX = leviathan.x - leviathanDirX * leviathan.radius * 5;
            const wakeY = leviathan.y - leviathanDirY * leviathan.radius * 5;
            const wdx = wakeX - p.x;
            const wdy = wakeY - p.y;
            const wDist = Math.sqrt(wdx * wdx + wdy * wdy);
            if (wDist > 1) {
              const proximity = 1 - mDist / LEVIATHAN_WAKE_RADIUS;
              p.vx += (wdx / wDist) * LEVIATHAN_WAKE_PULL * proximity;
              p.vy += (wdy / wDist) * LEVIATHAN_WAKE_PULL * proximity;
            }
            // Also flee from the leviathan's body (don't swim INTO it)
            if (mDist < leviathan.radius * 4) {
              const repel = ((leviathan.radius * 4 - mDist) / (leviathan.radius * 4)) * 0.1;
              p.vx += (mdx / mDist) * repel;
              p.vy += (mdy / mDist) * repel;
            }
          }
        }

        // --- Flash chain reaction: nearby particles catch the glow ---
        if (p.flash > 0.3) {
          for (let j = 0; j < fish.length; j++) {
            if (i === j) continue;
            const other = fish[j];
            if (other.dead) continue;
            const cdx = other.x - p.x;
            const cdy = other.y - p.y;
            const cDist = Math.sqrt(cdx * cdx + cdy * cdy);
            if (cDist < FLASH_CHAIN_RADIUS && other.flash < p.flash * FLASH_CHAIN_INTENSITY) {
              other.flash = Math.max(other.flash, p.flash * FLASH_CHAIN_INTENSITY);
            }
          }
        }

        // Decay flash
        if (p.flash > FLASH_THRESHOLD) {
          p.flash *= FLASH_DECAY;
        } else {
          p.flash = 0;
        }

        // Cap velocity (depth-adjusted, slower when migrating)
        const currentSpeed = Math.sqrt(p.vx * p.vx + p.vy * p.vy);
        const isFleeing = isScattering || sharks.some(bl => {
          if (bl.dead) return false;
          const fdx = p.x - bl.x;
          const fdy = p.y - bl.y;
          return Math.sqrt(fdx * fdx + fdy * fdy) < SHARK_AVOIDANCE_RADIUS;
        });
        const migrationSlowdown = isMigrating ? MIGRATION_SPEED_MULT : 1;
        const maxSpeed = (isFleeing ? GRAVITY_MAX_SPEED : BOID_MAX_SPEED) * depthFactor * migrationSlowdown;
        if (currentSpeed > maxSpeed) {
          p.vx = (p.vx / currentSpeed) * maxSpeed;
          p.vy = (p.vy / currentSpeed) * maxSpeed;
        }

        p.x += p.vx;
        p.y += p.vy;

        // Soft pulse
        p.alpha =
          p.baseAlpha +
          Math.sin(t * p.pulseSpeed + p.pulseOffset) * 0.15;

        // Wrap edges
        if (p.x < -20) p.x = width + 20;
        if (p.x > width + 20) p.x = -20;
        if (p.y < -20) p.y = height + 20;
        if (p.y > height + 20) p.y = -20;
      }

      // ===========================================================
      // Draw connections + spawn pulses
      // ===========================================================
      ctx.lineWidth = 0.5;
      for (let i = 0; i < fish.length; i++) {
        for (let j = i + 1; j < fish.length; j++) {
          const a = fish[i];
          const b = fish[j];
          if (a.dead || b.dead) continue;
          // Only connect particles at similar depth
          if (Math.abs(a.depth - b.depth) > 0.3) continue;
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const dist = Math.sqrt(dx * dx + dy * dy);

          if (dist < CONNECTION_DISTANCE) {
            const depthDim = 1 - Math.max(a.depth, b.depth) * 0.6;
            const opacity = (1 - dist / CONNECTION_DISTANCE) * CONNECTION_OPACITY * depthDim;
            ctx.strokeStyle = `rgba(${a.color}, ${opacity})`;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();

            // Occasionally spawn a pulse along this connection
            if (pulses.length < MAX_PULSES && Math.random() < PULSE_CHANCE) {
              pulses.push({
                fromIdx: i,
                toIdx: j,
                progress: 0,
                color: a.color,
              });
            }
          }
        }
      }

      // ===========================================================
      // Update and draw connection pulses
      // ===========================================================
      for (let i = pulses.length - 1; i >= 0; i--) {
        const pulse = pulses[i];
        pulse.progress += PULSE_SPEED;

        if (pulse.progress >= 1) {
          pulses.splice(i, 1);
          continue;
        }

        const from = fish[pulse.fromIdx];
        const to = fish[pulse.toIdx];
        if (!from || !to) { pulses.splice(i, 1); continue; }

        const px = from.x + (to.x - from.x) * pulse.progress;
        const py = from.y + (to.y - from.y) * pulse.progress;
        const pulseAlpha = Math.sin(pulse.progress * Math.PI) * 0.1;

        const pulseGrad = ctx.createRadialGradient(px, py, 0, px, py, 8);
        pulseGrad.addColorStop(0, `rgba(${pulse.color}, ${pulseAlpha})`);
        pulseGrad.addColorStop(0.4, `rgba(${pulse.color}, ${pulseAlpha * 0.3})`);
        pulseGrad.addColorStop(1, `rgba(${pulse.color}, 0)`);
        ctx.fillStyle = pulseGrad;
        ctx.beginPath();
        ctx.arc(px, py, 8, 0, Math.PI * 2);
        ctx.fill();
      }

      // ===========================================================
      // Draw small particle trails + particles (sorted by depth — back to front)
      // ===========================================================
      // Sort indices by depth (deepest first = drawn first = behind)
      const sortedIndices = Array.from({ length: fish.length }, (_, i) => i)
        .sort((a, b) => fish[b].depth - fish[a].depth);

      for (const idx of sortedIndices) {
        const p = fish[idx];
        if (p.dead) continue;

        // Spawn fade-in
        const spawnAge = Date.now() - p.spawnedAt;
        const spawnFade = spawnAge < SPAWN_FADE_DURATION ? spawnAge / SPAWN_FADE_DURATION : 1;

        const effectiveAlpha = Math.min(p.alpha + p.flash, 1) * spawnFade;
        const effectiveRadius = p.radius * (1 + p.flash * 0.5); // flash makes them slightly bigger

        // Draw trail
        if (p.trail.length > 1) {
          for (let ti = 0; ti < p.trail.length; ti++) {
            const trailAlpha = (ti / p.trail.length) * effectiveAlpha * 0.3;
            const trailRadius = p.radius * (ti / p.trail.length) * 0.7;
            if (trailAlpha < 0.01) continue;
            ctx.fillStyle = `rgba(${p.color}, ${trailAlpha})`;
            ctx.beginPath();
            ctx.arc(p.trail[ti].x, p.trail[ti].y, trailRadius, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // Outer glow (larger when flashing)
        const glowRadius = effectiveRadius * (4 + p.flash * 4);
        const gradient = ctx.createRadialGradient(
          p.x, p.y, 0,
          p.x, p.y, glowRadius
        );
        gradient.addColorStop(0, `rgba(${p.color}, ${effectiveAlpha * 0.6})`);
        gradient.addColorStop(0.4, `rgba(${p.color}, ${effectiveAlpha * 0.15})`);
        gradient.addColorStop(1, `rgba(${p.color}, 0)`);
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(p.x, p.y, glowRadius, 0, Math.PI * 2);
        ctx.fill();

        // Bright core
        ctx.fillStyle = `rgba(${p.color}, ${effectiveAlpha})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, effectiveRadius, 0, Math.PI * 2);
        ctx.fill();
      }

      // ===========================================================
      // Update and draw sharks (hunter behavior)
      // ===========================================================
      const newSharks: Fish[] = []; // buffer for shark reproduction

      for (let b = 0; b < sharks.length; b++) {
        const bl = sharks[b];
        if (bl.dead) continue;

        // Shark starvation — die if haven't eaten in too long (protect last N)
        const aliveSharks = sharks.filter(s => !s.dead).length;
        if (Date.now() - bl.lastAteAt > SHARK_STARVE_TIME && aliveSharks > SHARK_MIN_SURVIVORS) {
          bl.dead = true;
          continue;
        }

        // --- Shark eats fish on contact ---
        for (let i = 0; i < fish.length; i++) {
          const f = fish[i];
          if (f.dead) continue;
          const edx = f.x - bl.x;
          const edy = f.y - bl.y;
          const eDist = Math.sqrt(edx * edx + edy * edy);
          if (eDist < EAT_COLLISION_RADIUS_SHARK) {
            f.dead = true;
            bl.foodEaten++;
            bl.lastAteAt = Date.now();
            // Flash nearby fish
            for (let j = 0; j < fish.length; j++) {
              if (j === i || fish[j].dead) continue;
              const cdx = fish[j].x - f.x;
              const cdy = fish[j].y - f.y;
              if (Math.sqrt(cdx * cdx + cdy * cdy) < FLASH_CHAIN_RADIUS) {
                fish[j].flash = Math.max(fish[j].flash, 0.5);
              }
            }
          }
        }

        // Ambient current (big lights feel it gently)
        bl.vx += currentX * 0.3;
        bl.vy += currentY * 0.3;

        // --- Detect pack members ---
        const isPackImmune = (bl.packImmuneUntil ?? 0) > Date.now();
        let packMembers: number[] = [];
        if (!isPackImmune) {
          for (let b2 = 0; b2 < sharks.length; b2++) {
            if (b2 === b) continue;
            const other = sharks[b2];
            if (other.dead) continue;
            if ((other.packImmuneUntil ?? 0) > Date.now()) continue;
            const rdx = bl.x - other.x;
            const rdy = bl.y - other.y;
            const rDist = Math.sqrt(rdx * rdx + rdy * rdy);
            if (rDist < SHARK_PACK_RADIUS) {
              packMembers.push(b2);
            }
          }
        }
        const inPack = packMembers.length > 0;
        const packSize = packMembers.length + 1; // include self

        // Spontaneous pack breakup
        if (inPack && Math.random() < SHARK_PACK_SCATTER_CHANCE) {
          bl.packImmuneUntil = Date.now() + 3000; // 3s solo cooldown
          packMembers = [];
        }

        // Repel other sharks — only when NOT in a pack (solo spacing)
        if (!inPack) {
          for (let b2 = 0; b2 < sharks.length; b2++) {
            if (b2 === b) continue;
            const other = sharks[b2];
            const rdx = bl.x - other.x;
            const rdy = bl.y - other.y;
            const rDist = Math.sqrt(rdx * rdx + rdy * rdy);
            if (rDist < 300 && rDist > 0.1) {
              const repel = ((300 - rDist) / 300) * 0.012;
              bl.vx += (rdx / rDist) * repel;
              bl.vy += (rdy / rDist) * repel;
            }
          }
        }

        // Flee from leviathan — scare radius doubles per pack member
        if (leviathan) {
          const effectiveScareRadius = LEVIATHAN_SCARE_RADIUS * Math.pow(2, packSize - 1);
          const mfdx = bl.x - leviathan.x;
          const mfdy = bl.y - leviathan.y;
          const mfDist = Math.sqrt(mfdx * mfdx + mfdy * mfdy);
          if (mfDist < effectiveScareRadius) {
            const proximity = 1 - mfDist / effectiveScareRadius;
            const distLeft = bl.x;
            const distRight = width - bl.x;
            const distTop = bl.y;
            const distBottom = height - bl.y;
            const minEdge = Math.min(distLeft, distRight, distTop, distBottom);
            let edgeX = 0, edgeY = 0;
            if (minEdge === distLeft) edgeX = -1;
            else if (minEdge === distRight) edgeX = 1;
            else if (minEdge === distTop) edgeY = -1;
            else edgeY = 1;
            const fleeStr = proximity * proximity * LEVIATHAN_SHARK_FLEE_FORCE;
            bl.vx += edgeX * fleeStr;
            bl.vy += edgeY * fleeStr;
          }
        }

        // Trail
        const blSpeed = Math.sqrt(bl.vx * bl.vx + bl.vy * bl.vy);
        if (blSpeed > 0.2) {
          bl.trail.push({ x: bl.x, y: bl.y });
          if (bl.trail.length > TRAIL_LENGTH + 2) bl.trail.shift();
        } else if (bl.trail.length > 0) {
          bl.trail.shift();
        }

        // --- Hunt: find nearest prey cluster ---
        let preyX = 0, preyY = 0;
        let preyCount = 0;
        let closestPreyDist = Infinity;

        for (let i = 0; i < fish.length; i++) {
          const prey = fish[i];
          if (prey.dead) continue;
          const dx = prey.x - bl.x;
          const dy = prey.y - bl.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < SHARK_PERCEPTION) {
            preyX += prey.x;
            preyY += prey.y;
            preyCount++;
            if (dist < closestPreyDist) closestPreyDist = dist;
          }
        }

        if (preyCount > 0) {
          preyX /= preyCount;
          preyY /= preyCount;

          if (inPack) {
            // --- Pack hunting: corral prey by fanning out around cluster ---
            // Each pack member targets a different angle around the prey centroid
            const packIdx = packMembers.filter(m => m < b).length; // this shark's rank in the pack
            const angleSpacing = (Math.PI * 2) / packSize;
            const baseAngle = Math.atan2(bl.y - preyY, bl.x - preyX);
            const targetAngle = baseAngle + (packIdx - packSize / 2) * angleSpacing * SHARK_PACK_SPREAD;
            const corralDist = 80; // tighten the noose
            const targetX = preyX + Math.cos(targetAngle) * corralDist;
            const targetY = preyY + Math.sin(targetAngle) * corralDist;
            const tdx = targetX - bl.x;
            const tdy = targetY - bl.y;
            const tDist = Math.sqrt(tdx * tdx + tdy * tdy);
            if (tDist > 0.1) {
              const steerMul = 1.5; // pack hunts more aggressively
              bl.vx += (tdx / tDist) * SHARK_STEER_FORCE * steerMul;
              bl.vy += (tdy / tDist) * SHARK_STEER_FORCE * steerMul;
            }

            // Shark reproduction: pack hunting + well-fed
            const totalSharks = sharks.filter(s => !s.dead).length + newSharks.length;
            if (bl.foodEaten >= SHARK_FOOD_TO_REPRODUCE && totalSharks < SHARK_MAX_POPULATION) {
              newSharks.push(spawnSharkNear(bl));
              bl.foodEaten = 0;
            }
          } else {
            // --- Solo hunting: charge at prey centroid ---
            const hdx = preyX - bl.x;
            const hdy = preyY - bl.y;
            const hDist = Math.sqrt(hdx * hdx + hdy * hdy);
            if (hDist > 0.1) {
              const hnx = hdx / hDist;
              const hny = hdy / hDist;
              const clumpBonus = Math.min(preyCount / 10, 1.5);
              bl.vx += hnx * SHARK_STEER_FORCE * clumpBonus;
              bl.vy += hny * SHARK_STEER_FORCE * clumpBonus;
            }
          }
        } else {
          const wanderAngle = Math.sin(t * 0.008 + bl.pulseOffset) * 0.02;
          const cosW = Math.cos(wanderAngle);
          const sinW = Math.sin(wanderAngle);
          const wvx = bl.vx * cosW - bl.vy * sinW;
          const wvy = bl.vx * sinW + bl.vy * cosW;
          bl.vx = wvx;
          bl.vy = wvy;
        }

        // Mouse gravity / scatter
        if (gravityActive) {
          const bdx = gmx - bl.x;
          const bdy = gmy - bl.y;
          const bDist = Math.sqrt(bdx * bdx + bdy * bdy);

          if (bDist < gRadius && bDist > 0.1) {
            const bnx = bdx / bDist;
            const bny = bdy / bDist;
            const bProximity = 1 - bDist / gRadius;
            const bDirection = isScattering ? -SCATTER_FORCE_MULTIPLIER : 1;
            const bEffectivePull = isScattering ? Math.max(pull, 0.5) : pull;
            const bForceMag = bEffectivePull * bProximity * GRAVITY_FORCE_SCALE * 0.5 * bDirection;

            bl.vx += bnx * bForceMag;
            bl.vy += bny * bForceMag;
          }
        }

        // Maintain speed
        const currentBlSpeed = Math.sqrt(bl.vx * bl.vx + bl.vy * bl.vy);
        const isNearPrey = closestPreyDist < SHARK_AVOIDANCE_RADIUS * 1.5;
        // Well-fed sharks slow down (up to 40% slower at SHARK_MITOSIS_FOOD)
        const fullnessFactor = 1 - Math.min(bl.foodEaten / SHARK_MITOSIS_FOOD, 1) * 0.4;
        const targetSpeed = (isNearPrey ? SHARK_CHARGE_SPEED : SHARK_CRUISE_SPEED) * fullnessFactor;
        if (currentBlSpeed > 0.01) {
          const speedLerp = isNearPrey ? 0.05 : 0.02;
          const lerpedSpeed = currentBlSpeed + (targetSpeed - currentBlSpeed) * speedLerp;
          bl.vx = (bl.vx / currentBlSpeed) * lerpedSpeed;
          bl.vy = (bl.vy / currentBlSpeed) * lerpedSpeed;
        }

        // Solo mitosis — well-fed shark splits independently of pack
        if (bl.foodEaten >= SHARK_MITOSIS_FOOD && Math.random() < SHARK_MITOSIS_CHANCE) {
          const totalSharksNow = sharks.filter(s => !s.dead).length + newSharks.length;
          if (totalSharksNow < SHARK_MAX_POPULATION) {
            newSharks.push(spawnSharkNear(bl));
            bl.foodEaten = 0;
          }
        }

        bl.x += bl.vx;
        bl.y += bl.vy;

        bl.alpha = bl.baseAlpha + Math.sin(t * bl.pulseSpeed + bl.pulseOffset) * 0.2;

        // Wrap edges
        if (bl.x < -40) bl.x = width + 40;
        if (bl.x > width + 40) bl.x = -40;
        if (bl.y < -40) bl.y = height + 40;
        if (bl.y > height + 40) bl.y = -40;

        // --- Draw big light ---
        // Spawn fade-in for sharks
        const sharkSpawnAge = Date.now() - bl.spawnedAt;
        const sharkSpawnFade = sharkSpawnAge < SPAWN_FADE_DURATION ? sharkSpawnAge / SPAWN_FADE_DURATION : 1;
        const blAlpha = bl.alpha * sharkSpawnFade;

        // Organic breathing — two overlapping sine waves
        const breathe1 = Math.sin(t * bl.pulseSpeed * 1.3 + bl.pulseOffset) * 0.15;
        const breathe2 = Math.sin(t * bl.pulseSpeed * 0.7 + bl.pulseOffset * 2.3) * 0.1;
        const breathScale = 1 + breathe1 + breathe2;

        // Shift brightest point toward direction of movement
        const blSpd = Math.sqrt(bl.vx * bl.vx + bl.vy * bl.vy);
        const moveNx = blSpd > 0.05 ? bl.vx / blSpd : 0;
        const moveNy = blSpd > 0.05 ? bl.vy / blSpd : 0;
        const gcx = bl.x + moveNx * bl.radius * 0.8;
        const gcy = bl.y + moveNy * bl.radius * 0.8;

        // Trail (faded wisps behind)
        if (bl.trail.length > 1) {
          for (let ti = 0; ti < bl.trail.length; ti++) {
            const trailAlpha = (ti / bl.trail.length) * blAlpha * 0.15;
            const trailRadius = bl.radius * (ti / bl.trail.length) * 0.5;
            if (trailAlpha < 0.01) continue;
            ctx.fillStyle = `rgba(${bl.color}, ${trailAlpha})`;
            ctx.beginPath();
            ctx.arc(bl.trail[ti].x, bl.trail[ti].y, trailRadius, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // Wide ambient halo
        const outerR = bl.radius * 8 * breathScale;
        const bGlow = ctx.createRadialGradient(bl.x, bl.y, 0, bl.x, bl.y, outerR);
        bGlow.addColorStop(0, `rgba(${bl.color}, ${blAlpha * 0.2})`);
        bGlow.addColorStop(0.2, `rgba(${bl.color}, ${blAlpha * 0.07})`);
        bGlow.addColorStop(0.5, `rgba(${bl.color}, ${blAlpha * 0.02})`);
        bGlow.addColorStop(1, `rgba(${bl.color}, 0)`);
        ctx.fillStyle = bGlow;
        ctx.beginPath();
        ctx.arc(bl.x, bl.y, outerR, 0, Math.PI * 2);
        ctx.fill();

        // Inner body glow — offset toward direction of travel
        const innerR = bl.radius * 3.5 * breathScale;
        const bInner = ctx.createRadialGradient(gcx, gcy, 0, bl.x, bl.y, innerR);
        bInner.addColorStop(0, `rgba(${bl.color}, ${blAlpha * 0.4})`);
        bInner.addColorStop(0.25, `rgba(${bl.color}, ${blAlpha * 0.18})`);
        bInner.addColorStop(0.6, `rgba(${bl.color}, ${blAlpha * 0.04})`);
        bInner.addColorStop(1, `rgba(${bl.color}, 0)`);
        ctx.fillStyle = bInner;
        ctx.beginPath();
        ctx.arc(bl.x, bl.y, innerR, 0, Math.PI * 2);
        ctx.fill();

        // Soft core — no hard edge, gentle gradient centered on movement direction
        const coreR = bl.radius * 1.4 * breathScale;
        const bCore = ctx.createRadialGradient(gcx, gcy, 0, gcx, gcy, coreR);
        bCore.addColorStop(0, `rgba(${bl.color}, ${blAlpha * 0.45})`);
        bCore.addColorStop(0.4, `rgba(${bl.color}, ${blAlpha * 0.2})`);
        bCore.addColorStop(1, `rgba(${bl.color}, 0)`);
        ctx.fillStyle = bCore;
        ctx.beginPath();
        ctx.arc(gcx, gcy, coreR, 0, Math.PI * 2);
        ctx.fill();
      }

      // ===========================================================
      // Add newly spawned sharks
      // ===========================================================
      if (newSharks.length > 0) {
        sharksRef.current = sharks.concat(newSharks);
      }

      // ===========================================================
      // Fish reproduction (schooling)
      // ===========================================================
      const newFish: Fish[] = [];
      const now = Date.now();
      const fishCount = fish.filter(f => !f.dead).length;

      for (let i = 0; i < fish.length; i++) {
        const p = fish[i];
        if (p.dead) continue;

        // Count nearby neighbors for schooling reproduction
        let schoolNeighbors = 0;
        for (let j = 0; j < fish.length; j++) {
          if (i === j || fish[j].dead) continue;
          const dx = fish[j].x - p.x;
          const dy = fish[j].y - p.y;
          if (Math.sqrt(dx * dx + dy * dy) < BOID_PERCEPTION) {
            schoolNeighbors++;
            if (schoolNeighbors >= FISH_SCHOOL_MIN_NEIGHBORS) break; // early exit
          }
        }

        if (
          schoolNeighbors >= FISH_SCHOOL_MIN_NEIGHBORS &&
          Math.random() < FISH_REPRODUCTION_CHANCE * (p.migratingDir ? 1.5 : 1) &&
          (p.lastReproductionAt === undefined || now - p.lastReproductionAt > FISH_REPRODUCTION_COOLDOWN) &&
          fishCount + newFish.length < FISH_MAX_POPULATION
        ) {
          newFish.push(spawnFishNear(p));
          p.lastReproductionAt = now;
        }
      }

      if (newFish.length > 0) {
        fishRef.current = fish.concat(newFish);
      }

      // ===========================================================
      // Dead creature removal (reverse iterate for safe splice)
      // ===========================================================
      for (let i = fishRef.current.length - 1; i >= 0; i--) {
        if (fishRef.current[i].dead) fishRef.current.splice(i, 1);
      }
      for (let i = sharksRef.current.length - 1; i >= 0; i--) {
        if (sharksRef.current[i].dead) sharksRef.current.splice(i, 1);
      }

      // ===========================================================
      // Draw leviathan
      // ===========================================================
      if (leviathan && leviathan.alpha > 0.005) {
        const ma = leviathan.alpha;
        const mb1 = Math.sin(t * 0.012 + leviathan.breathOffset) * 0.12;
        const mb2 = Math.sin(t * 0.007 + leviathan.breathOffset * 1.7) * 0.08;
        const mBreath = 1 + mb1 + mb2;
        const flicker = 1 - Math.abs(Math.sin(t * 0.09 + leviathan.breathOffset)) * 0.15;

        // Z-scale: 0 = close (1.28x), 1 = far (0.4x)
        const headZScale = 1.28 - leviathan.z * 0.88;

        // --- Trailing body (drawn first, behind the head) ---
        for (let si = 0; si < leviathan.body.length; si++) {
          const seg = leviathan.body[si];
          const segProgress = si / leviathan.body.length; // 0 = oldest/tail, 1 = newest/near head
          const segZScale = 1.28 - seg.z * 0.88;
          const segRadius = leviathan.radius * (0.3 + segProgress * 0.7) * mBreath * segZScale;

          // Pulse wave traveling along the body (tail to head)
          const pulseRate = leviathanHunting ? 0.08 : 0.025;
          const pulseWave = Math.sin(segProgress * Math.PI * 2 - t * pulseRate) * 0.5 + 0.5;
          const segAlpha = ma * segProgress * 0.08;
          if (segAlpha < 0.003) continue;

          // Subtle aura per segment
          const segGlowR = segRadius * 1.5;
          const segGlow = ctx.createRadialGradient(seg.x, seg.y, 0, seg.x, seg.y, segGlowR);
          segGlow.addColorStop(0, `rgba(${LEVIATHAN_COLOR_AURA}, ${segAlpha * (0.4 + pulseWave * 0.6)})`);
          segGlow.addColorStop(0.5, `rgba(${LEVIATHAN_COLOR_AURA}, ${segAlpha * 0.1})`);
          segGlow.addColorStop(1, `rgba(${LEVIATHAN_COLOR_AURA}, 0)`);
          ctx.fillStyle = segGlow;
          ctx.beginPath();
          ctx.arc(seg.x, seg.y, segGlowR, 0, Math.PI * 2);
          ctx.fill();

          // Core ember — pulses brighter as the wave passes
          const segCoreR = segRadius * 1.0;
          const coreIntensity = 0.3 + pulseWave * 0.7;
          const segCore = ctx.createRadialGradient(seg.x, seg.y, 0, seg.x, seg.y, segCoreR);
          segCore.addColorStop(0, `rgba(${LEVIATHAN_COLOR_CORE}, ${segAlpha * coreIntensity * flicker})`);
          segCore.addColorStop(0.5, `rgba(${LEVIATHAN_COLOR_AURA}, ${segAlpha * 0.08})`);
          segCore.addColorStop(1, `rgba(${LEVIATHAN_COLOR_AURA}, 0)`);
          ctx.fillStyle = segCore;
          ctx.beginPath();
          ctx.arc(seg.x, seg.y, segCoreR, 0, Math.PI * 2);
          ctx.fill();
        }

        // --- Head ---
        const headR = leviathan.radius * headZScale;
        const mGcx = leviathan.x + leviathanDirX * headR * 0.7;
        const mGcy = leviathan.y + leviathanDirY * headR * 0.7;

        // Dark threatening aura
        const mDarkR = headR * 6 * mBreath;
        const mDark = ctx.createRadialGradient(leviathan.x, leviathan.y, 0, leviathan.x, leviathan.y, mDarkR);
        mDark.addColorStop(0, `rgba(${LEVIATHAN_COLOR_AURA}, ${ma * 0.2})`);
        mDark.addColorStop(0.12, `rgba(${LEVIATHAN_COLOR_AURA}, ${ma * 0.1})`);
        mDark.addColorStop(0.35, `rgba(${LEVIATHAN_COLOR_AURA}, ${ma * 0.03})`);
        mDark.addColorStop(1, `rgba(${LEVIATHAN_COLOR_AURA}, 0)`);
        ctx.fillStyle = mDark;
        ctx.beginPath();
        ctx.arc(leviathan.x, leviathan.y, mDarkR, 0, Math.PI * 2);
        ctx.fill();

        // Mid glow
        const mMidR = headR * 2.5 * mBreath;
        const mMid = ctx.createRadialGradient(mGcx, mGcy, 0, leviathan.x, leviathan.y, mMidR);
        mMid.addColorStop(0, `rgba(100, 160, 220, ${ma * 0.3 * flicker})`);
        mMid.addColorStop(0.25, `rgba(${LEVIATHAN_COLOR_AURA}, ${ma * 0.12})`);
        mMid.addColorStop(0.6, `rgba(${LEVIATHAN_COLOR_AURA}, ${ma * 0.03})`);
        mMid.addColorStop(1, `rgba(${LEVIATHAN_COLOR_AURA}, 0)`);
        ctx.fillStyle = mMid;
        ctx.beginPath();
        ctx.arc(leviathan.x, leviathan.y, mMidR, 0, Math.PI * 2);
        ctx.fill();

        // Hot core
        const mCoreR = headR * 1.2 * mBreath;
        const mCore = ctx.createRadialGradient(mGcx, mGcy, 0, mGcx, mGcy, mCoreR);
        mCore.addColorStop(0, `rgba(${LEVIATHAN_COLOR_CORE}, ${ma * 0.5 * flicker})`);
        mCore.addColorStop(0.3, `rgba(${LEVIATHAN_COLOR_CORE}, ${ma * 0.2 * flicker})`);
        mCore.addColorStop(0.7, `rgba(60, 100, 160, ${ma * 0.06})`);
        mCore.addColorStop(1, `rgba(${LEVIATHAN_COLOR_AURA}, 0)`);
        ctx.fillStyle = mCore;
        ctx.beginPath();
        ctx.arc(mGcx, mGcy, mCoreR, 0, Math.PI * 2);
        ctx.fill();
      }

      animFrameRef.current = requestAnimationFrame(animate);
    };

    animFrameRef.current = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animFrameRef.current);
      window.removeEventListener("resize", setSize);
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("click", handleClick);
    };
  }, [handleMouseMove, handleClick, initParticles]);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0"
      style={{ zIndex: 0 }}
      aria-hidden="true"
    />
  );
}
