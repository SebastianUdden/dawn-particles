"use client";

import { useReducer, useCallback, useEffect, useRef, useState } from "react";
import {
  Agent,
  AgentStatus,
  ActivityLogEntry,
  DashboardStats,
} from "@/types/agent";
import { mockAgents } from "@/lib/mock-data";

// ---------------------------------------------------------------------------
// Action types
// ---------------------------------------------------------------------------

type AgentsAction =
  | { type: "UPDATE_PROGRESS"; agentId: string; progress: number }
  | { type: "UPDATE_STATUS"; agentId: string; status: AgentStatus }
  | { type: "ADD_ACTIVITY"; agentId: string; entry: ActivityLogEntry }
  | { type: "COMPLETE_TASK"; agentId: string }
  | { type: "SET_AGENTS"; agents: Agent[] };

// ---------------------------------------------------------------------------
// Reducer
// ---------------------------------------------------------------------------

function agentsReducer(state: Agent[], action: AgentsAction): Agent[] {
  switch (action.type) {
    case "UPDATE_PROGRESS":
      return state.map((agent) => {
        if (agent.id !== action.agentId || !agent.currentTask) return agent;
        return {
          ...agent,
          currentTask: {
            ...agent.currentTask,
            progress: Math.min(100, Math.max(0, action.progress)),
          },
        };
      });

    case "UPDATE_STATUS":
      return state.map((agent) =>
        agent.id === action.agentId
          ? { ...agent, status: action.status }
          : agent,
      );

    case "ADD_ACTIVITY":
      return state.map((agent) =>
        agent.id === action.agentId
          ? {
              ...agent,
              activityLog: [action.entry, ...agent.activityLog].slice(0, 50),
            }
          : agent,
      );

    case "COMPLETE_TASK":
      return state.map((agent) => {
        if (agent.id !== action.agentId) return agent;
        return {
          ...agent,
          status: "completed" as AgentStatus,
          completedTasks: agent.completedTasks + 1,
          currentTask: agent.currentTask
            ? { ...agent.currentTask, progress: 100 }
            : null,
        };
      });

    case "SET_AGENTS":
      return action.agents;

    default:
      return state;
  }
}

// ---------------------------------------------------------------------------
// Simulation helpers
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

let logIdCounter = 1000;

// ---------------------------------------------------------------------------
// API response type
// ---------------------------------------------------------------------------

interface AgentsApiResponse {
  agents: Agent[];
  source: "file" | "none";
  error?: string;
}

// ---------------------------------------------------------------------------
// Hook
// ---------------------------------------------------------------------------

export type AgentMode = "file" | "simulation" | "connecting";

export interface UseAgentsReturn {
  agents: Agent[];
  getAgent: (id: string) => Agent | undefined;
  getActiveAgents: () => Agent[];
  getStats: () => DashboardStats;
  dispatch: React.Dispatch<AgentsAction>;
  mode: AgentMode;
}

export function useAgents(): UseAgentsReturn {
  const [agents, dispatch] = useReducer(agentsReducer, mockAgents);
  const agentsRef = useRef(agents);
  agentsRef.current = agents;

  const [mode, setMode] = useState<AgentMode>("connecting");
  const modeRef = useRef(mode);
  modeRef.current = mode;

  // Track whether we ever successfully received file-sourced agents,
  // so we can detect a transition from file -> empty and fall back.
  const hadFileDataRef = useRef(false);

  // ---- Fetch helper ----
  const fetchAgents = useCallback(async (): Promise<AgentsApiResponse | null> => {
    try {
      const res = await fetch("/api/agents", { cache: "no-store" });
      if (!res.ok) return null;
      const data: AgentsApiResponse = await res.json();
      return data;
    } catch {
      return null;
    }
  }, []);

  // ---- Initial mode detection ----
  useEffect(() => {
    let cancelled = false;

    async function detectMode() {
      const data = await fetchAgents();

      if (cancelled) return;

      if (data && data.source === "file" && data.agents.length > 0) {
        hadFileDataRef.current = true;
        dispatch({ type: "SET_AGENTS", agents: data.agents });
        setMode("file");
      } else {
        // Fall back to simulation with mock data already loaded
        setMode("simulation");
      }
    }

    detectMode();

    return () => {
      cancelled = true;
    };
  }, [fetchAgents]);

  // ---- File polling (active only in "file" mode) ----
  useEffect(() => {
    if (mode !== "file") return;

    const intervalId = window.setInterval(async () => {
      const data = await fetchAgents();

      if (!data) return; // Network error — keep last known state

      if (data.source === "file" && data.agents.length > 0) {
        hadFileDataRef.current = true;
        dispatch({ type: "SET_AGENTS", agents: data.agents });
      } else if (hadFileDataRef.current) {
        // Previously had data but now empty — graceful fallback to simulation.
        hadFileDataRef.current = false;
        dispatch({ type: "SET_AGENTS", agents: mockAgents });
        setMode("simulation");
      }
    }, 2000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [mode, fetchAgents]);

  // ---- Simulation tick (active only in "simulation" mode) ----
  useEffect(() => {
    if (mode !== "simulation") return;

    function tick() {
      const current = agentsRef.current;
      const agent = randomItem(current);

      // Decide what kind of mutation to apply (weighted random)
      const roll = Math.random();

      if (roll < 0.45 && agent.currentTask) {
        // 45% — progress bump
        const delta = randomBetween(1, 8);
        const newProgress = Math.min(100, agent.currentTask.progress + delta);
        dispatch({ type: "UPDATE_PROGRESS", agentId: agent.id, progress: newProgress });

        // If progress hit 100, also complete the task
        if (newProgress >= 100) {
          dispatch({ type: "COMPLETE_TASK", agentId: agent.id });
        }
      } else if (roll < 0.70) {
        // 25% — new activity log entry
        const template = randomItem(SIMULATED_LOG_MESSAGES);
        const entry: ActivityLogEntry = {
          id: `sim-${++logIdCounter}`,
          timestamp: new Date().toISOString(),
          message: template.message,
          type: template.type,
          ...(template.file ? { file: template.file } : {}),
        };
        dispatch({ type: "ADD_ACTIVITY", agentId: agent.id, entry });
      } else {
        // 30% — status transition
        const possibleNext = STATUS_TRANSITIONS[agent.status];
        if (possibleNext.length > 0) {
          const next = randomItem(possibleNext);
          dispatch({ type: "UPDATE_STATUS", agentId: agent.id, status: next });
        }
      }

      // Schedule next tick between 2-3 seconds
      const delay = randomBetween(2000, 3000);
      timerId = window.setTimeout(tick, delay);
    }

    let timerId = window.setTimeout(tick, randomBetween(2000, 3000));

    return () => {
      window.clearTimeout(timerId);
    };
  }, [mode]);

  // ---- Accessors ----

  const getAgent = useCallback(
    (id: string): Agent | undefined => {
      return agents.find((a) => a.id === id);
    },
    [agents],
  );

  const getActiveAgents = useCallback((): Agent[] => {
    return agents.filter(
      (a) => a.status === "working" || a.status === "reviewing",
    );
  }, [agents]);

  const getStats = useCallback((): DashboardStats => {
    const active = agents.filter(
      (a) => a.status === "working" || a.status === "reviewing",
    );
    const tasksCompleted = agents.reduce((sum, a) => sum + a.completedTasks, 0);
    const totalTasks = agents.reduce((sum, a) => sum + a.totalTasks, 0);

    // Compute uptime from the earliest task start time across all agents
    const startTimes = agents
      .filter((a) => a.currentTask?.startedAt)
      .map((a) => new Date(a.currentTask!.startedAt).getTime());
    const earliest = startTimes.length > 0 ? Math.min(...startTimes) : Date.now();
    const uptimeMs = Date.now() - earliest;
    const hours = Math.floor(uptimeMs / 3_600_000);
    const minutes = Math.floor((uptimeMs % 3_600_000) / 60_000);
    const uptime = hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;

    return {
      totalAgents: agents.length,
      activeAgents: active.length,
      tasksCompleted,
      totalTasks,
      uptime,
    };
  }, [agents]);

  return { agents, getAgent, getActiveAgents, getStats, dispatch, mode };
}
