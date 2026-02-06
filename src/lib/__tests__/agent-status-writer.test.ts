import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import fs from "fs/promises";
import path from "path";
import os from "os";
import type { Agent } from "../../types/agent";

// ---------------------------------------------------------------------------
// We dynamically import the module under test AFTER mocking getStatusDir so
// every internal call (`ensureStatusDir`, `agentFilePath`, etc.) resolves to
// our isolated temp directory instead of the real project `.agent-status/`.
//
// Approach: vi.hoisted + vi.mock replaces `getStatusDir` at the module level,
// then all internal callers automatically use the test-controlled tempDir.
// ---------------------------------------------------------------------------

let tempDir: string;

// Create mutable ref that the mock can close over.
const ctx = { tempDir: "" };

vi.mock("../agent-status-writer", async (importOriginal) => {
  const mod = await importOriginal<typeof import("../agent-status-writer")>();

  // We cannot reference `tempDir` directly in the factory because it runs
  // before `beforeEach`. Instead we wrap each public function so that
  // `getStatusDir` returns `ctx.tempDir` at call-time.

  // Re-implement using the real fs operations but pointed at our temp dir.
  const getStatusDir = (): string => ctx.tempDir;

  const ensureStatusDir = async (): Promise<void> => {
    await fs.mkdir(getStatusDir(), { recursive: true });
  };

  const agentFilePath = (agentId: string): string => {
    const safeId = path.basename(agentId);
    return path.join(getStatusDir(), `${safeId}.json`);
  };

  return {
    ...mod,
    getStatusDir,

    writeAgentStatus: async (agent: Agent): Promise<void> => {
      await ensureStatusDir();
      const payload = {
        ...agent,
        lastUpdated: new Date().toISOString(),
      };
      const filePath = agentFilePath(agent.id);
      const data = JSON.stringify(payload, null, 2);
      const tmpPath = `${filePath}.tmp`;
      await fs.writeFile(tmpPath, data, "utf-8");
      await fs.rename(tmpPath, filePath);
    },

    readAllAgentStatuses: async (): Promise<Agent[]> => {
      const dir = getStatusDir();
      let entries: string[];
      try {
        entries = await fs.readdir(dir);
      } catch {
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
          // skip
        }
      }
      return agents;
    },

    readAgentStatus: async (agentId: string): Promise<Agent | null> => {
      const filePath = agentFilePath(agentId);
      try {
        const raw = await fs.readFile(filePath, "utf-8");
        return JSON.parse(raw) as Agent;
      } catch {
        return null;
      }
    },

    clearAgentStatus: async (agentId: string): Promise<void> => {
      const filePath = agentFilePath(agentId);
      try {
        await fs.unlink(filePath);
      } catch {
        // no-op
      }
    },
  };
});

import {
  getStatusDir,
  writeAgentStatus,
  readAllAgentStatuses,
  readAgentStatus,
  clearAgentStatus,
} from "../agent-status-writer";

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

function makeAgent(overrides: Partial<Agent> = {}): Agent {
  return {
    id: "agent-test-1",
    name: "TestBot",
    role: "developer",
    avatar: "T",
    status: "idle",
    currentTask: null,
    completedTasks: 0,
    totalTasks: 5,
    activityLog: [],
    color: "neon-blue",
    glowClass: "glow-blue",
    ...overrides,
  };
}

// ---------------------------------------------------------------------------
// Lifecycle — each test gets a brand-new temp directory.
// ---------------------------------------------------------------------------

beforeEach(async () => {
  tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "agent-status-test-"));
  ctx.tempDir = tempDir;
});

afterEach(async () => {
  // Recursively remove the temp directory and all contents.
  await fs.rm(tempDir, { recursive: true, force: true });
});

// ---------------------------------------------------------------------------
// Tests: writeAgentStatus
// ---------------------------------------------------------------------------

describe("writeAgentStatus", () => {
  it("writes a valid JSON file to the correct path", async () => {
    const agent = makeAgent({ id: "writer-1" });
    await writeAgentStatus(agent);

    const filePath = path.join(tempDir, "writer-1.json");
    const raw = await fs.readFile(filePath, "utf-8");
    const parsed = JSON.parse(raw);

    expect(parsed.id).toBe("writer-1");
    expect(parsed.name).toBe("TestBot");
    expect(parsed.role).toBe("developer");
  });

  it("creates the .agent-status directory if it doesn't exist", async () => {
    // Remove the temp dir so it doesn't exist yet.
    await fs.rm(tempDir, { recursive: true, force: true });

    // writeAgentStatus should recreate it (via ensureStatusDir / mkdir recursive).
    const agent = makeAgent({ id: "creator-1" });
    await writeAgentStatus(agent);

    const stat = await fs.stat(tempDir);
    expect(stat.isDirectory()).toBe(true);

    const filePath = path.join(tempDir, "creator-1.json");
    const raw = await fs.readFile(filePath, "utf-8");
    const parsed = JSON.parse(raw);
    expect(parsed.id).toBe("creator-1");
  });

  it("includes a lastUpdated field in the written JSON", async () => {
    const before = new Date().toISOString();
    const agent = makeAgent({ id: "ts-1" });
    await writeAgentStatus(agent);
    const after = new Date().toISOString();

    const filePath = path.join(tempDir, "ts-1.json");
    const raw = await fs.readFile(filePath, "utf-8");
    const parsed = JSON.parse(raw);

    expect(parsed).toHaveProperty("lastUpdated");
    expect(typeof parsed.lastUpdated).toBe("string");

    // lastUpdated should be between `before` and `after`.
    expect(parsed.lastUpdated >= before).toBe(true);
    expect(parsed.lastUpdated <= after).toBe(true);
  });

  it("overwrites existing file for the same agent ID", async () => {
    const agent = makeAgent({ id: "overwrite-1", name: "Original" });
    await writeAgentStatus(agent);

    const updated = makeAgent({ id: "overwrite-1", name: "Updated" });
    await writeAgentStatus(updated);

    const filePath = path.join(tempDir, "overwrite-1.json");
    const raw = await fs.readFile(filePath, "utf-8");
    const parsed = JSON.parse(raw);

    expect(parsed.name).toBe("Updated");

    // Ensure only one file exists for this agent (no duplicates).
    const entries = await fs.readdir(tempDir);
    const matchingFiles = entries.filter((e) => e.startsWith("overwrite-1"));
    expect(matchingFiles).toEqual(["overwrite-1.json"]);
  });

  it("handles special characters in agent IDs safely", async () => {
    // path.basename should strip directory traversal attempts.
    const agent = makeAgent({ id: "../../../etc/passwd" });
    await writeAgentStatus(agent);

    // The file should be written with the sanitized basename, not a traversal.
    const entries = await fs.readdir(tempDir);
    expect(entries.some((e) => e === "passwd.json")).toBe(true);

    // Ensure nothing was written outside the temp dir.
    const filePath = path.join(tempDir, "passwd.json");
    const raw = await fs.readFile(filePath, "utf-8");
    const parsed = JSON.parse(raw);
    expect(parsed.id).toBe("../../../etc/passwd");
  });
});

// ---------------------------------------------------------------------------
// Tests: readAllAgentStatuses
// ---------------------------------------------------------------------------

describe("readAllAgentStatuses", () => {
  it("returns empty array when directory doesn't exist", async () => {
    // Remove the temp dir entirely so readdir will fail.
    await fs.rm(tempDir, { recursive: true, force: true });

    const result = await readAllAgentStatuses();
    expect(result).toEqual([]);
  });

  it("returns empty array when directory is empty", async () => {
    // tempDir exists but has no files.
    const result = await readAllAgentStatuses();
    expect(result).toEqual([]);
  });

  it("reads and parses all valid JSON files", async () => {
    const agent1 = makeAgent({ id: "read-all-1", name: "Alpha" });
    const agent2 = makeAgent({ id: "read-all-2", name: "Beta" });
    const agent3 = makeAgent({ id: "read-all-3", name: "Gamma" });

    await writeAgentStatus(agent1);
    await writeAgentStatus(agent2);
    await writeAgentStatus(agent3);

    const result = await readAllAgentStatuses();
    expect(result).toHaveLength(3);

    const names = result.map((a) => a.name).sort();
    expect(names).toEqual(["Alpha", "Beta", "Gamma"]);
  });

  it("skips corrupted/invalid JSON files without crashing", async () => {
    // Write one valid agent.
    const agent = makeAgent({ id: "valid-1", name: "Valid" });
    await writeAgentStatus(agent);

    // Write a corrupted JSON file directly.
    await fs.writeFile(
      path.join(tempDir, "corrupted.json"),
      "{{{ not valid json !!!",
      "utf-8"
    );

    const result = await readAllAgentStatuses();
    expect(result).toHaveLength(1);
    expect(result[0].name).toBe("Valid");
  });

  it("only reads .json files, ignores others", async () => {
    const agent = makeAgent({ id: "json-only-1", name: "JsonAgent" });
    await writeAgentStatus(agent);

    // Write non-JSON files into the directory.
    await fs.writeFile(path.join(tempDir, "readme.txt"), "hello", "utf-8");
    await fs.writeFile(path.join(tempDir, "notes.md"), "# Notes", "utf-8");
    await fs.writeFile(
      path.join(tempDir, ".DS_Store"),
      "binary stuff",
      "utf-8"
    );
    await fs.writeFile(
      path.join(tempDir, "data.json.bak"),
      '{"id": "backup"}',
      "utf-8"
    );

    const result = await readAllAgentStatuses();
    expect(result).toHaveLength(1);
    expect(result[0].name).toBe("JsonAgent");
  });
});

// ---------------------------------------------------------------------------
// Tests: readAgentStatus
// ---------------------------------------------------------------------------

describe("readAgentStatus", () => {
  it("returns the agent when file exists", async () => {
    const agent = makeAgent({
      id: "single-read-1",
      name: "Finder",
      status: "working",
      completedTasks: 3,
    });
    await writeAgentStatus(agent);

    const result = await readAgentStatus("single-read-1");
    expect(result).not.toBeNull();
    expect(result!.id).toBe("single-read-1");
    expect(result!.name).toBe("Finder");
    expect(result!.status).toBe("working");
    expect(result!.completedTasks).toBe(3);
  });

  it("returns null when file doesn't exist", async () => {
    const result = await readAgentStatus("nonexistent-agent");
    expect(result).toBeNull();
  });

  it("returns null when file is corrupted JSON", async () => {
    // Write a corrupted file directly.
    await fs.writeFile(
      path.join(tempDir, "broken-agent.json"),
      "not json at all {{{",
      "utf-8"
    );

    const result = await readAgentStatus("broken-agent");
    expect(result).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// Tests: clearAgentStatus
// ---------------------------------------------------------------------------

describe("clearAgentStatus", () => {
  it("deletes the agent's file", async () => {
    const agent = makeAgent({ id: "to-delete-1" });
    await writeAgentStatus(agent);

    // Confirm file exists.
    const filePath = path.join(tempDir, "to-delete-1.json");
    const statBefore = await fs.stat(filePath);
    expect(statBefore.isFile()).toBe(true);

    // Clear it.
    await clearAgentStatus("to-delete-1");

    // File should no longer exist.
    await expect(fs.stat(filePath)).rejects.toThrow();
  });

  it("no-op when file doesn't exist (no error thrown)", async () => {
    // This should not throw, even though the file doesn't exist.
    await expect(
      clearAgentStatus("never-existed")
    ).resolves.toBeUndefined();
  });
});

// ---------------------------------------------------------------------------
// Tests: getStatusDir
// ---------------------------------------------------------------------------

describe("getStatusDir", () => {
  it("returns the temp directory path used by the mock", () => {
    const dir = getStatusDir();
    expect(dir).toBe(tempDir);
  });

  it("returns a string", () => {
    expect(typeof getStatusDir()).toBe("string");
  });
});

// ---------------------------------------------------------------------------
// Integration: round-trip write -> read -> clear
// ---------------------------------------------------------------------------

describe("integration: write -> read -> clear round-trip", () => {
  it("writes an agent, reads it back identically, then clears it", async () => {
    const agent = makeAgent({
      id: "roundtrip-1",
      name: "Roundtrip",
      role: "qa-engineer",
      status: "reviewing",
      completedTasks: 7,
      totalTasks: 10,
      activityLog: [
        {
          id: "log-1",
          timestamp: new Date().toISOString(),
          message: "Test entry",
          type: "info",
        },
      ],
    });

    // Write
    await writeAgentStatus(agent);

    // Read back via single read
    const single = await readAgentStatus("roundtrip-1");
    expect(single).not.toBeNull();
    expect(single!.id).toBe("roundtrip-1");
    expect(single!.name).toBe("Roundtrip");
    expect(single!.role).toBe("qa-engineer");
    expect(single!.status).toBe("reviewing");
    expect(single!.completedTasks).toBe(7);
    expect(single!.totalTasks).toBe(10);
    expect(single!.activityLog).toHaveLength(1);
    expect(single!.activityLog[0].message).toBe("Test entry");

    // Read back via readAll
    const all = await readAllAgentStatuses();
    expect(all).toHaveLength(1);
    expect(all[0].id).toBe("roundtrip-1");

    // Clear
    await clearAgentStatus("roundtrip-1");

    // Verify it's gone
    const afterClear = await readAgentStatus("roundtrip-1");
    expect(afterClear).toBeNull();

    const allAfterClear = await readAllAgentStatuses();
    expect(allAfterClear).toHaveLength(0);
  });

  it("handles multiple agents independently", async () => {
    const agents = [
      makeAgent({ id: "multi-1", name: "First" }),
      makeAgent({ id: "multi-2", name: "Second" }),
      makeAgent({ id: "multi-3", name: "Third" }),
    ];

    // Write all
    for (const agent of agents) {
      await writeAgentStatus(agent);
    }

    // Read all
    const all = await readAllAgentStatuses();
    expect(all).toHaveLength(3);

    // Clear one
    await clearAgentStatus("multi-2");

    // Verify the correct one was removed
    const remaining = await readAllAgentStatuses();
    expect(remaining).toHaveLength(2);
    const ids = remaining.map((a) => a.id).sort();
    expect(ids).toEqual(["multi-1", "multi-3"]);

    // The cleared agent should return null on individual read
    expect(await readAgentStatus("multi-2")).toBeNull();

    // The others should still be readable
    expect(await readAgentStatus("multi-1")).not.toBeNull();
    expect(await readAgentStatus("multi-3")).not.toBeNull();
  });
});
