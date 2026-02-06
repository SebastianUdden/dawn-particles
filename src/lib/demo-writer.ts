/**
 * Demo script — simulates 5 agents writing status files to `.agent-status/`.
 *
 * Usage:
 *   npx tsx src/lib/demo-writer.ts
 *
 * The script runs indefinitely. Press Ctrl+C to stop.
 */

import { writeAgentStatus, getStatusDir } from "./agent-status-writer";
import { mockAgents } from "./mock-data";
import type { Agent, AgentStatus, ActivityLogEntry } from "../types/agent";

// ---------------------------------------------------------------------------
// Deep-clone the mock agents so we can mutate them freely.
// ---------------------------------------------------------------------------

const agents: Agent[] = JSON.parse(JSON.stringify(mockAgents)) as Agent[];

// Refresh all timestamps relative to *now* so the data looks current.
const now = Date.now();
for (const agent of agents) {
  if (agent.currentTask) {
    agent.currentTask.startedAt = new Date(
      now - Math.floor(Math.random() * 60) * 60_000,
    ).toISOString();
  }
  agent.activityLog = agent.activityLog.map((entry, i) => ({
    ...entry,
    timestamp: new Date(now - (i + 1) * 3 * 60_000).toISOString(),
  }));
}

// ---------------------------------------------------------------------------
// Simulation helpers (mirrors useAgents.ts logic)
// ---------------------------------------------------------------------------

const SIMULATED_LOG_MESSAGES: {
  message: string;
  type: ActivityLogEntry["type"];
  file?: string;
}[] = [
  { message: "Refactored component tree for better memoization", type: "code", file: "src/components/AgentCard.tsx" },
  { message: "Resolved merge conflict in shared utils", type: "warning" },
  { message: "All lint checks passing", type: "success" },
  { message: "Optimized re-render cycle — removed unnecessary effect", type: "code", file: "src/hooks/useAgents.ts" },
  { message: "Deployed staging build #247", type: "info" },
  { message: "Added error boundary around card grid", type: "code", file: "src/components/ErrorBoundary.tsx" },
  { message: "Fixed z-index stacking issue on overlapping cards", type: "success" },
  { message: "Type inference regression caught by tsc --noEmit", type: "error" },
  { message: "WebSocket heartbeat interval tuned to 15s", type: "info" },
  { message: "Snapshot test updated for new card layout", type: "code", file: "e2e/card-layout.spec.ts" },
  { message: "Reduced bundle size by 12 kB via tree-shaking", type: "success" },
  { message: "Caught unhandled promise rejection in fetch layer", type: "warning" },
  { message: "CSS transition easing curves finalized", type: "info" },
  { message: "Memory leak in subscription listener patched", type: "error" },
  { message: "Lazy-loaded dashboard route chunk", type: "success" },
];

const STATUS_TRANSITIONS: Record<AgentStatus, AgentStatus[]> = {
  idle: ["working"],
  working: ["working", "reviewing", "blocked"],
  reviewing: ["working", "completed"],
  blocked: ["working", "idle"],
  completed: ["idle"],
};

function randomItem<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randomBetween(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

let logIdCounter = 5000;

// ---------------------------------------------------------------------------
// Main loop
// ---------------------------------------------------------------------------

let running = true;

async function writeAll(): Promise<void> {
  for (const agent of agents) {
    await writeAgentStatus(agent);
  }
}

async function tick(): Promise<void> {
  const agent = randomItem(agents);
  const roll = Math.random();

  if (roll < 0.45 && agent.currentTask) {
    // 45 % — progress bump
    const oldProgress = agent.currentTask.progress;
    const delta = randomBetween(1, 8);
    agent.currentTask.progress = Math.min(100, oldProgress + delta);

    console.log(
      `Updated ${agent.name}: progress ${oldProgress} -> ${agent.currentTask.progress}`,
    );

    if (agent.currentTask.progress >= 100) {
      agent.status = "completed";
      agent.completedTasks += 1;
      console.log(`  -> ${agent.name} completed task "${agent.currentTask.title}"`);
    }
  } else if (roll < 0.70) {
    // 25 % — new activity log entry
    const template = randomItem(SIMULATED_LOG_MESSAGES);
    const entry: ActivityLogEntry = {
      id: `demo-${++logIdCounter}`,
      timestamp: new Date().toISOString(),
      message: template.message,
      type: template.type,
      ...(template.file ? { file: template.file } : {}),
    };
    agent.activityLog = [entry, ...agent.activityLog].slice(0, 50);

    console.log(
      `Updated ${agent.name}: new activity — "${template.message}" [${template.type}]`,
    );
  } else {
    // 30 % — status transition
    const possibleNext = STATUS_TRANSITIONS[agent.status];
    if (possibleNext.length > 0) {
      const oldStatus = agent.status;
      agent.status = randomItem(possibleNext);
      console.log(
        `Updated ${agent.name}: status ${oldStatus} -> ${agent.status}`,
      );
    }
  }

  // Persist the mutated agent to disk.
  await writeAgentStatus(agent);
}

async function run(): Promise<void> {
  console.log(`Agent status directory: ${getStatusDir()}`);
  console.log("Writing initial status for all agents...");
  await writeAll();
  console.log("Initial write complete. Starting simulation loop.\n");

  while (running) {
    await tick();
    const delay = randomBetween(2000, 3000);
    await new Promise((resolve) => setTimeout(resolve, delay));
  }
}

// ---------------------------------------------------------------------------
// Graceful shutdown
// ---------------------------------------------------------------------------

process.on("SIGINT", () => {
  console.log("\nReceived SIGINT — shutting down gracefully.");
  running = false;
});

process.on("SIGTERM", () => {
  console.log("\nReceived SIGTERM — shutting down gracefully.");
  running = false;
});

// ---------------------------------------------------------------------------
// Entry point
// ---------------------------------------------------------------------------

run().then(() => {
  console.log("Demo writer stopped.");
  process.exit(0);
}).catch((err) => {
  console.error("Fatal error in demo writer:", err);
  process.exit(1);
});
