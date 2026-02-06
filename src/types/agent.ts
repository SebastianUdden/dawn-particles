export type AgentRole = "developer" | "visual-developer" | "ux-designer" | "qa-engineer";

export type AgentStatus = "idle" | "working" | "reviewing" | "blocked" | "completed";

export interface AgentTask {
  id: string;
  title: string;
  description: string;
  progress: number; // 0-100
  startedAt: string;
  estimatedCompletion?: string;
}

export interface ActivityLogEntry {
  id: string;
  timestamp: string;
  message: string;
  type: "info" | "success" | "warning" | "error" | "code";
  file?: string;
}

export interface Agent {
  id: string;
  name: string;
  role: AgentRole;
  avatar: string;
  status: AgentStatus;
  currentTask: AgentTask | null;
  completedTasks: number;
  totalTasks: number;
  activityLog: ActivityLogEntry[];
  color: string;
  glowClass: string;
}

export interface DashboardStats {
  totalAgents: number;
  activeAgents: number;
  tasksCompleted: number;
  totalTasks: number;
  uptime: string;
}
