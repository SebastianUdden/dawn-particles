import fs from "fs/promises";
import path from "path";
import type { Agent } from "../types/agent";

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const STATUS_DIR_NAME = ".agent-status";

/**
 * Returns the absolute path to the `.agent-status/` directory at the project
 * root. Uses `process.cwd()` which is the project root in both Next.js
 * dev/prod and tsx script contexts.
 */
export function getStatusDir(): string {
  return path.join(process.cwd(), STATUS_DIR_NAME);
}

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

/** Ensure the `.agent-status/` directory exists. */
async function ensureStatusDir(): Promise<void> {
  const dir = getStatusDir();
  await fs.mkdir(dir, { recursive: true });
}

/** Derive the file path for a given agent ID. */
function agentFilePath(agentId: string): string {
  // Sanitize the ID to prevent directory traversal
  const safeId = path.basename(agentId);
  return path.join(getStatusDir(), `${safeId}.json`);
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Write (or overwrite) the status file for a single agent.
 * The file is written atomically — a `lastUpdated` ISO timestamp is injected
 * into the persisted payload so consumers can detect staleness.
 */
export async function writeAgentStatus(agent: Agent): Promise<void> {
  await ensureStatusDir();

  const payload = {
    ...agent,
    lastUpdated: new Date().toISOString(),
  };

  const filePath = agentFilePath(agent.id);
  const data = JSON.stringify(payload, null, 2);

  // Write to a tmp file first, then rename for atomicity.
  const tmpPath = `${filePath}.tmp`;
  await fs.writeFile(tmpPath, data, "utf-8");
  await fs.rename(tmpPath, filePath);
}

/**
 * Read every agent status file in the directory and return them as an array.
 * Corrupted or unreadable files are silently skipped.
 */
export async function readAllAgentStatuses(): Promise<Agent[]> {
  const dir = getStatusDir();

  let entries: string[];
  try {
    entries = await fs.readdir(dir);
  } catch {
    // Directory doesn't exist yet — that's fine, return empty.
    return [];
  }

  const agents: Agent[] = [];

  for (const entry of entries) {
    if (!entry.endsWith(".json")) continue;

    try {
      const raw = await fs.readFile(path.join(dir, entry), "utf-8");
      const parsed = JSON.parse(raw) as Agent;
      agents.push(parsed);
    } catch {
      // Skip corrupted / unreadable files.
    }
  }

  return agents;
}

/**
 * Read the status file for a single agent by ID.
 * Returns `null` if the file doesn't exist or is corrupted.
 */
export async function readAgentStatus(agentId: string): Promise<Agent | null> {
  const filePath = agentFilePath(agentId);

  try {
    const raw = await fs.readFile(filePath, "utf-8");
    return JSON.parse(raw) as Agent;
  } catch {
    return null;
  }
}

/**
 * Delete the status file for a single agent.
 * No-op if the file doesn't exist.
 */
export async function clearAgentStatus(agentId: string): Promise<void> {
  const filePath = agentFilePath(agentId);

  try {
    await fs.unlink(filePath);
  } catch {
    // File didn't exist — nothing to do.
  }
}
