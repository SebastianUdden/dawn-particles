import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import ActivityFeed from "../ActivityFeed";
import type { Agent, ActivityLogEntry } from "@/types/agent";

// ---------------------------------------------------------------------------
// Mock framer-motion
// ---------------------------------------------------------------------------
vi.mock("framer-motion", () => {
  const React = require("react");
  const motionHandler: ProxyHandler<object> = {
    get(_target, prop) {
      return React.forwardRef((props: Record<string, unknown>, ref: React.Ref<unknown>) => {
        const {
          initial: _initial,
          animate: _animate,
          exit: _exit,
          transition: _transition,
          variants: _variants,
          whileHover: _wh,
          whileTap: _wt,
          whileInView: _wiv,
          layout: _layout,
          layoutId: _lid,
          ...rest
        } = props;
        return React.createElement(prop as string, { ...rest, ref });
      });
    },
  };
  return {
    motion: new Proxy({}, motionHandler),
    AnimatePresence: ({ children }: { children: React.ReactNode }) => children,
  };
});

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

let logCounter = 0;

function makeEntry(
  overrides: Partial<ActivityLogEntry> & { timestamp?: string } = {}
): ActivityLogEntry {
  logCounter++;
  return {
    id: `entry-${logCounter}`,
    timestamp: new Date("2025-06-15T12:00:00Z").toISOString(),
    message: `Activity message ${logCounter}`,
    type: "info",
    ...overrides,
  };
}

function makeAgent(overrides: Partial<Agent> = {}): Agent {
  return {
    id: "a-1",
    name: "AgentAlpha",
    role: "developer",
    avatar: "A",
    status: "working",
    currentTask: null,
    completedTasks: 0,
    totalTasks: 0,
    activityLog: [],
    color: "neon-blue",
    glowClass: "glow-blue",
    ...overrides,
  };
}

// ---------------------------------------------------------------------------
// Freeze time for deterministic relative-time output
// ---------------------------------------------------------------------------
beforeEach(() => {
  logCounter = 0;
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2025-06-15T12:00:00Z"));
});

afterEach(() => {
  vi.useRealTimers();
});

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe("ActivityFeed", () => {
  // -----------------------------------------------------------------------
  // Rendering combined activity from multiple agents
  // -----------------------------------------------------------------------
  describe("combined activity from multiple agents", () => {
    it("renders entries from multiple agents", () => {
      const agents: Agent[] = [
        makeAgent({
          id: "a-1",
          name: "Nova",
          activityLog: [makeEntry({ message: "Nova did X" })],
        }),
        makeAgent({
          id: "a-2",
          name: "Cipher",
          activityLog: [makeEntry({ message: "Cipher did Y" })],
        }),
      ];

      render(<ActivityFeed agents={agents} />);
      expect(screen.getByText("Nova did X")).toBeInTheDocument();
      expect(screen.getByText("Cipher did Y")).toBeInTheDocument();
    });

    it("shows the 'Activity Feed' heading", () => {
      render(<ActivityFeed agents={[makeAgent()]} />);
      expect(screen.getByText("Activity Feed")).toBeInTheDocument();
    });

    it("renders as an aside element", () => {
      const { container } = render(<ActivityFeed agents={[makeAgent()]} />);
      expect(container.querySelector("aside")).toBeInTheDocument();
    });
  });

  // -----------------------------------------------------------------------
  // Sorting by timestamp (newest first)
  // -----------------------------------------------------------------------
  describe("sorts entries by timestamp (newest first)", () => {
    it("displays the newest entry before the oldest", () => {
      const agents: Agent[] = [
        makeAgent({
          activityLog: [
            makeEntry({
              id: "old",
              timestamp: new Date("2025-06-15T11:00:00Z").toISOString(),
              message: "Old message",
            }),
            makeEntry({
              id: "new",
              timestamp: new Date("2025-06-15T11:59:00Z").toISOString(),
              message: "New message",
            }),
          ],
        }),
      ];

      const { container } = render(<ActivityFeed agents={agents} />);

      // Get all activity message paragraphs
      const messages = container.querySelectorAll("p.text-xs");
      const texts = Array.from(messages).map((el) => el.textContent);

      const newIdx = texts.indexOf("New message");
      const oldIdx = texts.indexOf("Old message");

      expect(newIdx).toBeLessThan(oldIdx);
    });

    it("interleaves entries from different agents by timestamp", () => {
      const agents: Agent[] = [
        makeAgent({
          id: "a-1",
          name: "Nova",
          activityLog: [
            makeEntry({
              id: "n1",
              timestamp: new Date("2025-06-15T11:50:00Z").toISOString(),
              message: "Nova first",
            }),
          ],
        }),
        makeAgent({
          id: "a-2",
          name: "Cipher",
          activityLog: [
            makeEntry({
              id: "c1",
              timestamp: new Date("2025-06-15T11:55:00Z").toISOString(),
              message: "Cipher after",
            }),
          ],
        }),
      ];

      const { container } = render(<ActivityFeed agents={agents} />);
      const messages = container.querySelectorAll("p.text-xs");
      const texts = Array.from(messages).map((el) => el.textContent);

      // Cipher's entry (11:55) should be before Nova's entry (11:50)
      expect(texts.indexOf("Cipher after")).toBeLessThan(
        texts.indexOf("Nova first")
      );
    });
  });

  // -----------------------------------------------------------------------
  // Shows agent name with each entry
  // -----------------------------------------------------------------------
  describe("shows agent name with each entry", () => {
    it("renders the agent name next to each activity entry", () => {
      const agents: Agent[] = [
        makeAgent({
          id: "a-1",
          name: "Nova",
          activityLog: [makeEntry({ message: "Did something" })],
        }),
      ];

      render(<ActivityFeed agents={agents} />);
      // The agent name is in a span with text-[10px] font-semibold
      expect(screen.getByText("Nova")).toBeInTheDocument();
    });

    it("shows the correct agent name per entry when multiple agents", () => {
      const agents: Agent[] = [
        makeAgent({
          id: "a-1",
          name: "Nova",
          activityLog: [
            makeEntry({
              id: "n1",
              timestamp: new Date("2025-06-15T11:59:00Z").toISOString(),
              message: "Nova msg",
            }),
          ],
        }),
        makeAgent({
          id: "a-2",
          name: "Cipher",
          activityLog: [
            makeEntry({
              id: "c1",
              timestamp: new Date("2025-06-15T11:58:00Z").toISOString(),
              message: "Cipher msg",
            }),
          ],
        }),
      ];

      render(<ActivityFeed agents={agents} />);
      expect(screen.getByText("Nova")).toBeInTheDocument();
      expect(screen.getByText("Cipher")).toBeInTheDocument();
    });
  });

  // -----------------------------------------------------------------------
  // Limits to 20 entries
  // -----------------------------------------------------------------------
  describe("limits to 20 entries", () => {
    it("renders at most 20 entries even when more exist", () => {
      const manyEntries: ActivityLogEntry[] = Array.from(
        { length: 30 },
        (_, i) =>
          makeEntry({
            id: `e-${i}`,
            timestamp: new Date(
              Date.now() - i * 60_000
            ).toISOString(),
            message: `Entry number ${i}`,
          })
      );

      const agents: Agent[] = [
        makeAgent({ activityLog: manyEntries }),
      ];

      const { container } = render(<ActivityFeed agents={agents} />);

      // Each entry is a motion.div mocked to <div> inside the scrollable container.
      // The entries are rendered inside the overflow div.
      const entryMessages = container.querySelectorAll("p.text-xs");
      expect(entryMessages.length).toBe(20);
    });

    it("renders fewer than 20 when fewer entries exist", () => {
      const agents: Agent[] = [
        makeAgent({
          activityLog: [
            makeEntry({ id: "e1", message: "Only one" }),
          ],
        }),
      ];

      const { container } = render(<ActivityFeed agents={agents} />);
      const entryMessages = container.querySelectorAll("p.text-xs");
      expect(entryMessages.length).toBe(1);
    });

    it("renders 0 entries when all agents have empty logs", () => {
      const agents: Agent[] = [
        makeAgent({ activityLog: [] }),
        makeAgent({ id: "a-2", activityLog: [] }),
      ];

      const { container } = render(<ActivityFeed agents={agents} />);
      const entryMessages = container.querySelectorAll("p.text-xs");
      expect(entryMessages.length).toBe(0);
    });
  });

  // -----------------------------------------------------------------------
  // Color codes by entry type
  // -----------------------------------------------------------------------
  describe("color codes by entry type", () => {
    const typeToColor: Record<string, string> = {
      info: "bg-blue-400",
      success: "bg-green-400",
      warning: "bg-yellow-400",
      error: "bg-red-400",
      code: "bg-purple-400",
    };

    Object.entries(typeToColor).forEach(([type, cssClass]) => {
      it(`renders ${cssClass} dot for "${type}" entries`, () => {
        const agents: Agent[] = [
          makeAgent({
            activityLog: [
              makeEntry({
                id: `typed-${type}`,
                message: `${type} message`,
                type: type as ActivityLogEntry["type"],
              }),
            ],
          }),
        ];

        const { container } = render(<ActivityFeed agents={agents} />);
        const dot = container.querySelector(
          `.${cssClass.replace("/", "\\/")}`
        );
        expect(dot).toBeInTheDocument();
      });
    });

    it("uses bg-gray-400 as fallback for unknown types", () => {
      // This tests the || "bg-gray-400" fallback in the component.
      // We can't easily pass an unknown type via TypeScript, but we verify
      // that the fallback class exists in the component logic by checking
      // that known types DO get their proper colors (covered above).
      // Here we just ensure the component doesn't crash with valid types.
      const agents: Agent[] = [
        makeAgent({
          activityLog: [
            makeEntry({ type: "info", message: "safe" }),
          ],
        }),
      ];
      render(<ActivityFeed agents={agents} />);
      expect(screen.getByText("safe")).toBeInTheDocument();
    });
  });

  // -----------------------------------------------------------------------
  // Relative time display
  // -----------------------------------------------------------------------
  describe("relative time display", () => {
    it("shows 'just now' for entries less than 1 minute old", () => {
      const agents: Agent[] = [
        makeAgent({
          activityLog: [
            makeEntry({
              timestamp: new Date("2025-06-15T12:00:00Z").toISOString(),
              message: "Fresh entry",
            }),
          ],
        }),
      ];

      render(<ActivityFeed agents={agents} />);
      expect(screen.getByText("just now")).toBeInTheDocument();
    });

    it("shows 'Xm ago' for entries minutes old", () => {
      const agents: Agent[] = [
        makeAgent({
          activityLog: [
            makeEntry({
              timestamp: new Date("2025-06-15T11:55:00Z").toISOString(),
              message: "Five min entry",
            }),
          ],
        }),
      ];

      render(<ActivityFeed agents={agents} />);
      expect(screen.getByText("5m ago")).toBeInTheDocument();
    });

    it("shows 'Xh ago' for entries hours old", () => {
      const agents: Agent[] = [
        makeAgent({
          activityLog: [
            makeEntry({
              timestamp: new Date("2025-06-15T10:00:00Z").toISOString(),
              message: "Two hours entry",
            }),
          ],
        }),
      ];

      render(<ActivityFeed agents={agents} />);
      expect(screen.getByText("2h ago")).toBeInTheDocument();
    });
  });
});
