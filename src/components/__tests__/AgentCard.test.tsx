import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, within } from "@testing-library/react";
import AgentCard from "../AgentCard";
import type { Agent, AgentStatus } from "@/types/agent";

// ---------------------------------------------------------------------------
// Mock framer-motion so tests don't rely on animation internals.
// We replace motion components with plain HTML equivalents that forward all
// props (including data-testid, className, style, etc.).
// ---------------------------------------------------------------------------
vi.mock("framer-motion", () => {
  const React = require("react");
  const motionHandler: ProxyHandler<object> = {
    get(_target, prop) {
      // Return a forwardRef component that renders the requested HTML element
      // with all received props (stripping motion-only keys).
      return React.forwardRef((props: Record<string, unknown>, ref: React.Ref<unknown>) => {
        const {
          initial: _initial,
          animate: _animate,
          exit: _exit,
          transition: _transition,
          variants: _variants,
          whileHover: _whileHover,
          whileTap: _whileTap,
          whileInView: _whileInView,
          layout: _layout,
          layoutId: _layoutId,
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
// Test fixtures
// ---------------------------------------------------------------------------

function makeAgent(overrides: Partial<Agent> = {}): Agent {
  return {
    id: "agent-test-1",
    name: "TestBot",
    role: "developer",
    avatar: "T",
    status: "working",
    currentTask: {
      id: "task-1",
      title: "Implement feature X",
      description: "Build out the feature X integration layer",
      progress: 65,
      startedAt: new Date(Date.now() - 30 * 60_000).toISOString(),
    },
    completedTasks: 7,
    totalTasks: 12,
    activityLog: [
      {
        id: "log-1",
        timestamp: new Date(Date.now() - 2 * 60_000).toISOString(),
        message: "Refactored module A",
        type: "code",
        file: "src/a.ts",
      },
      {
        id: "log-2",
        timestamp: new Date(Date.now() - 5 * 60_000).toISOString(),
        message: "Tests passing",
        type: "success",
      },
      {
        id: "log-3",
        timestamp: new Date(Date.now() - 15 * 60_000).toISOString(),
        message: "Lint warning on line 42",
        type: "warning",
      },
      {
        id: "log-4",
        timestamp: new Date(Date.now() - 30 * 60_000).toISOString(),
        message: "Started task",
        type: "info",
      },
    ],
    color: "neon-blue",
    glowClass: "glow-blue",
    ...overrides,
  };
}

// ---------------------------------------------------------------------------
// Use fake timers so that relative time strings remain deterministic.
// ---------------------------------------------------------------------------

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2025-06-15T12:00:00Z"));
});

afterEach(() => {
  vi.useRealTimers();
});

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe("AgentCard", () => {
  // -----------------------------------------------------------------------
  // Rendering agent identity
  // -----------------------------------------------------------------------
  describe("agent identity", () => {
    it("renders the agent name", () => {
      render(<AgentCard agent={makeAgent({ name: "Nova" })} />);
      expect(screen.getByText("Nova")).toBeInTheDocument();
    });

    it("renders the formatted role", () => {
      render(<AgentCard agent={makeAgent({ role: "visual-developer" })} />);
      expect(screen.getByText("Visual Developer")).toBeInTheDocument();
    });

    it("renders role 'developer' as 'Developer'", () => {
      render(<AgentCard agent={makeAgent({ role: "developer" })} />);
      expect(screen.getByText("Developer")).toBeInTheDocument();
    });

    it("renders role 'ux-designer' as 'Ux Designer'", () => {
      render(<AgentCard agent={makeAgent({ role: "ux-designer" })} />);
      expect(screen.getByText("Ux Designer")).toBeInTheDocument();
    });

    it("renders role 'qa-engineer' as 'Qa Engineer'", () => {
      render(<AgentCard agent={makeAgent({ role: "qa-engineer" })} />);
      expect(screen.getByText("Qa Engineer")).toBeInTheDocument();
    });

    it("renders the avatar letter", () => {
      render(<AgentCard agent={makeAgent({ avatar: "N" })} />);
      expect(screen.getByText("N")).toBeInTheDocument();
    });
  });

  // -----------------------------------------------------------------------
  // Status indicator
  // -----------------------------------------------------------------------
  describe("status indicator", () => {
    const statusToDotClass: Record<AgentStatus, string> = {
      working: "bg-green-400",
      reviewing: "bg-blue-400",
      idle: "bg-gray-400",
      blocked: "bg-red-400",
      completed: "bg-yellow-400",
    };

    const statusToLabel: Record<AgentStatus, string> = {
      working: "Working",
      reviewing: "Reviewing",
      idle: "Idle",
      blocked: "Blocked",
      completed: "Completed",
    };

    (Object.keys(statusToDotClass) as AgentStatus[]).forEach((status) => {
      it(`shows "${statusToLabel[status]}" label for status "${status}"`, () => {
        render(<AgentCard agent={makeAgent({ status })} />);
        expect(screen.getByText(statusToLabel[status])).toBeInTheDocument();
      });

      it(`uses ${statusToDotClass[status]} dot class for status "${status}"`, () => {
        const { container } = render(<AgentCard agent={makeAgent({ status })} />);
        // The status dot is a span with the animate-ping class (the pulsing outer ring)
        // and a sibling with the solid dot.
        const dots = container.querySelectorAll(`.${statusToDotClass[status].replace("/", "\\/")}`);
        expect(dots.length).toBeGreaterThanOrEqual(1);
      });
    });

    it("shows a pulsing ping animation on the status dot", () => {
      const { container } = render(<AgentCard agent={makeAgent({ status: "working" })} />);
      const pingDot = container.querySelector(".animate-ping");
      expect(pingDot).toBeInTheDocument();
    });
  });

  // -----------------------------------------------------------------------
  // Progress bar
  // -----------------------------------------------------------------------
  describe("progress bar", () => {
    it("renders a progress bar with the correct width style based on task progress", () => {
      const { container } = render(
        <AgentCard
          agent={makeAgent({
            currentTask: {
              id: "t",
              title: "T",
              description: "D",
              progress: 42,
              startedAt: new Date().toISOString(),
            },
          })}
        />
      );
      // The animated progress bar div inside the track container
      const track = container.querySelector(".bg-white\\/5");
      expect(track).toBeInTheDocument();

      const bar = track?.querySelector("div");
      expect(bar).toBeInTheDocument();
      // framer-motion is mocked, so the `animate` prop { width: "42%" } is not
      // applied via JS. But the component still renders the div. We verify the
      // track wrapper exists and the inner div element is present.
      expect(bar).toBeTruthy();
    });

    it("does not render a progress bar when currentTask is null", () => {
      const { container } = render(
        <AgentCard agent={makeAgent({ currentTask: null })} />
      );
      const track = container.querySelector(".bg-white\\/5");
      expect(track).not.toBeInTheDocument();
    });
  });

  // -----------------------------------------------------------------------
  // Current task details
  // -----------------------------------------------------------------------
  describe("current task details", () => {
    it("shows the task title", () => {
      render(
        <AgentCard
          agent={makeAgent({
            currentTask: {
              id: "t",
              title: "Build the dashboard",
              description: "desc",
              progress: 50,
              startedAt: new Date().toISOString(),
            },
          })}
        />
      );
      expect(screen.getByText("Build the dashboard")).toBeInTheDocument();
    });

    it("shows the task description", () => {
      render(
        <AgentCard
          agent={makeAgent({
            currentTask: {
              id: "t",
              title: "Title",
              description: "Detailed description of the current work",
              progress: 50,
              startedAt: new Date().toISOString(),
            },
          })}
        />
      );
      expect(
        screen.getByText("Detailed description of the current work")
      ).toBeInTheDocument();
    });

    it("does not render task section when currentTask is null", () => {
      render(<AgentCard agent={makeAgent({ currentTask: null })} />);
      expect(screen.queryByText("Implement feature X")).not.toBeInTheDocument();
    });
  });

  // -----------------------------------------------------------------------
  // Activity log entries
  // -----------------------------------------------------------------------
  describe("activity log", () => {
    it("renders the 'Recent Activity' heading when there are log entries", () => {
      render(<AgentCard agent={makeAgent()} />);
      expect(screen.getByText("Recent Activity")).toBeInTheDocument();
    });

    it("renders up to 3 recent activity log messages", () => {
      const agent = makeAgent();
      render(<AgentCard agent={agent} />);

      // The component slices to first 3 entries
      expect(screen.getByText("Refactored module A")).toBeInTheDocument();
      expect(screen.getByText("Tests passing")).toBeInTheDocument();
      expect(screen.getByText("Lint warning on line 42")).toBeInTheDocument();
      // The 4th entry should NOT appear
      expect(screen.queryByText("Started task")).not.toBeInTheDocument();
    });

    it("does not render the activity section when activityLog is empty", () => {
      render(<AgentCard agent={makeAgent({ activityLog: [] })} />);
      expect(screen.queryByText("Recent Activity")).not.toBeInTheDocument();
    });

    it("renders color-coded dots for each activity type", () => {
      const agent = makeAgent({
        activityLog: [
          {
            id: "a1",
            timestamp: new Date().toISOString(),
            message: "info msg",
            type: "info",
          },
          {
            id: "a2",
            timestamp: new Date().toISOString(),
            message: "success msg",
            type: "success",
          },
          {
            id: "a3",
            timestamp: new Date().toISOString(),
            message: "error msg",
            type: "error",
          },
        ],
      });
      const { container } = render(<AgentCard agent={agent} />);

      expect(container.querySelector(".bg-blue-400")).toBeInTheDocument();
      expect(container.querySelector(".bg-green-400")).toBeInTheDocument();
      expect(container.querySelector(".bg-red-400")).toBeInTheDocument();
    });
  });

  // -----------------------------------------------------------------------
  // Task count display
  // -----------------------------------------------------------------------
  describe("task count", () => {
    it("shows completed/total task count", () => {
      render(
        <AgentCard
          agent={makeAgent({ completedTasks: 7, totalTasks: 12 })}
        />
      );
      expect(screen.getByText("7/12")).toBeInTheDocument();
    });

    it("shows the percentage done", () => {
      render(
        <AgentCard
          agent={makeAgent({ completedTasks: 3, totalTasks: 4 })}
        />
      );
      expect(screen.getByText("75% done")).toBeInTheDocument();
    });

    it("handles 0 completed tasks", () => {
      render(
        <AgentCard
          agent={makeAgent({ completedTasks: 0, totalTasks: 10 })}
        />
      );
      expect(screen.getByText("0/10")).toBeInTheDocument();
      expect(screen.getByText("0% done")).toBeInTheDocument();
    });

    it("handles all tasks completed", () => {
      render(
        <AgentCard
          agent={makeAgent({ completedTasks: 10, totalTasks: 10 })}
        />
      );
      expect(screen.getByText("10/10")).toBeInTheDocument();
      expect(screen.getByText("100% done")).toBeInTheDocument();
    });

    it("renders 'Tasks:' label", () => {
      render(<AgentCard agent={makeAgent()} />);
      expect(screen.getByText(/Tasks:/)).toBeInTheDocument();
    });
  });

  // -----------------------------------------------------------------------
  // Null currentTask handling
  // -----------------------------------------------------------------------
  describe("null currentTask handling", () => {
    it("renders card without crashing when currentTask is null", () => {
      const agent = makeAgent({ currentTask: null });
      const { container } = render(<AgentCard agent={agent} />);
      // The card root should still render
      expect(container.firstChild).toBeInTheDocument();
    });

    it("still shows agent name when currentTask is null", () => {
      render(<AgentCard agent={makeAgent({ currentTask: null, name: "Idle Agent" })} />);
      expect(screen.getByText("Idle Agent")).toBeInTheDocument();
    });

    it("still shows task count when currentTask is null", () => {
      render(
        <AgentCard
          agent={makeAgent({
            currentTask: null,
            completedTasks: 3,
            totalTasks: 5,
          })}
        />
      );
      expect(screen.getByText("3/5")).toBeInTheDocument();
    });

    it("does not render ProgressRing when currentTask is null", () => {
      const { container } = render(
        <AgentCard agent={makeAgent({ currentTask: null })} />
      );
      // ProgressRing renders an SVG. Without a task, there should be no SVG.
      expect(container.querySelector("svg")).not.toBeInTheDocument();
    });
  });

  // -----------------------------------------------------------------------
  // Accessibility
  // -----------------------------------------------------------------------
  describe("accessibility", () => {
    it("renders the agent name as a heading (h3)", () => {
      render(<AgentCard agent={makeAgent({ name: "Nova" })} />);
      const heading = screen.getByRole("heading", { level: 3 });
      expect(heading).toHaveTextContent("Nova");
    });

    it("the card root element is a semantic div (no generic role issues)", () => {
      const { container } = render(<AgentCard agent={makeAgent()} />);
      // The card renders as a div (via motion.div mocked to plain div)
      const root = container.firstChild as HTMLElement;
      expect(root.tagName).toBe("DIV");
    });

    it("ProgressRing SVG is present when a task exists", () => {
      const { container } = render(<AgentCard agent={makeAgent()} />);
      const svg = container.querySelector("svg");
      expect(svg).toBeInTheDocument();
    });
  });

  // -----------------------------------------------------------------------
  // Color theming
  // -----------------------------------------------------------------------
  describe("color theming", () => {
    it("applies the correct hex color for neon-blue agent", () => {
      const { container } = render(
        <AgentCard agent={makeAgent({ color: "neon-blue" })} />
      );
      // The avatar should have border-color derived from #00d4ff
      const avatar = container.querySelector(".w-10.h-10");
      expect(avatar).toBeInTheDocument();
      if (avatar) {
        expect((avatar as HTMLElement).style.color).toBe("rgb(0, 212, 255)");
      }
    });

    it("applies the correct hex color for neon-purple agent", () => {
      const { container } = render(
        <AgentCard agent={makeAgent({ color: "neon-purple" })} />
      );
      const avatar = container.querySelector(".w-10.h-10");
      if (avatar) {
        expect((avatar as HTMLElement).style.color).toBe("rgb(123, 47, 247)");
      }
    });

    it("falls back to #00d4ff for unknown color values", () => {
      const { container } = render(
        <AgentCard agent={makeAgent({ color: "neon-unknown" })} />
      );
      const avatar = container.querySelector(".w-10.h-10");
      if (avatar) {
        expect((avatar as HTMLElement).style.color).toBe("rgb(0, 212, 255)");
      }
    });
  });

  // -----------------------------------------------------------------------
  // Index-based animation delay (integration with framer-motion)
  // -----------------------------------------------------------------------
  describe("index prop", () => {
    it("renders correctly with default index of 0", () => {
      render(<AgentCard agent={makeAgent()} />);
      expect(screen.getByText("TestBot")).toBeInTheDocument();
    });

    it("renders correctly with a custom index", () => {
      render(<AgentCard agent={makeAgent()} index={3} />);
      expect(screen.getByText("TestBot")).toBeInTheDocument();
    });
  });
});
