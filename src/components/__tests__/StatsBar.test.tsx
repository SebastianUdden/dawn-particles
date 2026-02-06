import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import StatsBar from "../StatsBar";
import type { DashboardStats } from "@/types/agent";

// ---------------------------------------------------------------------------
// Mock framer-motion — replace motion components with plain HTML elements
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

function makeStats(overrides: Partial<DashboardStats> = {}): DashboardStats {
  return {
    totalAgents: 5,
    activeAgents: 4,
    tasksCompleted: 45,
    totalTasks: 67,
    uptime: "2h 34m",
    ...overrides,
  };
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe("StatsBar", () => {
  // -----------------------------------------------------------------------
  // Rendering all 4 stat values
  // -----------------------------------------------------------------------
  describe("renders all 4 stat values", () => {
    it("displays totalAgents value", () => {
      render(<StatsBar stats={makeStats({ totalAgents: 5 })} />);
      // The value is rendered as a string in a <p> with text-xl class
      expect(screen.getByText("5")).toBeInTheDocument();
    });

    it("displays activeAgents value", () => {
      render(<StatsBar stats={makeStats({ activeAgents: 4 })} />);
      expect(screen.getByText("4")).toBeInTheDocument();
    });

    it("displays tasks completed as fraction", () => {
      render(<StatsBar stats={makeStats({ tasksCompleted: 45, totalTasks: 67 })} />);
      expect(screen.getByText("45/67")).toBeInTheDocument();
    });

    it("displays uptime value", () => {
      render(<StatsBar stats={makeStats({ uptime: "2h 34m" })} />);
      expect(screen.getByText("2h 34m")).toBeInTheDocument();
    });
  });

  // -----------------------------------------------------------------------
  // Labels
  // -----------------------------------------------------------------------
  describe("displays correct labels", () => {
    it("shows 'Total Agents' label", () => {
      render(<StatsBar stats={makeStats()} />);
      expect(screen.getByText("Total Agents")).toBeInTheDocument();
    });

    it("shows 'Active Now' label", () => {
      render(<StatsBar stats={makeStats()} />);
      expect(screen.getByText("Active Now")).toBeInTheDocument();
    });

    it("shows 'Tasks Completed' label", () => {
      render(<StatsBar stats={makeStats()} />);
      expect(screen.getByText("Tasks Completed")).toBeInTheDocument();
    });

    it("shows 'Uptime' label", () => {
      render(<StatsBar stats={makeStats()} />);
      expect(screen.getByText("Uptime")).toBeInTheDocument();
    });
  });

  // -----------------------------------------------------------------------
  // Zero values
  // -----------------------------------------------------------------------
  describe("handles zero values", () => {
    it("displays 0 for totalAgents", () => {
      render(<StatsBar stats={makeStats({ totalAgents: 0 })} />);
      expect(screen.getByText("0")).toBeInTheDocument();
    });

    it("displays 0 for activeAgents when all are idle", () => {
      render(<StatsBar stats={makeStats({ totalAgents: 5, activeAgents: 0 })} />);
      // "5" is totalAgents, "0" is activeAgents
      const zeroElements = screen.getAllByText("0");
      expect(zeroElements.length).toBeGreaterThanOrEqual(1);
    });

    it("displays 0/0 for tasks when none exist", () => {
      render(<StatsBar stats={makeStats({ tasksCompleted: 0, totalTasks: 0 })} />);
      expect(screen.getByText("0/0")).toBeInTheDocument();
    });

    it("displays uptime of 0m gracefully", () => {
      render(<StatsBar stats={makeStats({ uptime: "0m" })} />);
      expect(screen.getByText("0m")).toBeInTheDocument();
    });
  });

  // -----------------------------------------------------------------------
  // Large numbers
  // -----------------------------------------------------------------------
  describe("handles large numbers", () => {
    it("displays totalAgents of 9999", () => {
      render(<StatsBar stats={makeStats({ totalAgents: 9999 })} />);
      expect(screen.getByText("9999")).toBeInTheDocument();
    });

    it("displays large task counts", () => {
      render(
        <StatsBar
          stats={makeStats({ tasksCompleted: 12345, totalTasks: 99999 })}
        />
      );
      expect(screen.getByText("12345/99999")).toBeInTheDocument();
    });

    it("displays large activeAgents count", () => {
      render(<StatsBar stats={makeStats({ activeAgents: 1000 })} />);
      expect(screen.getByText("1000")).toBeInTheDocument();
    });

    it("handles long uptime string", () => {
      render(<StatsBar stats={makeStats({ uptime: "999h 59m" })} />);
      expect(screen.getByText("999h 59m")).toBeInTheDocument();
    });
  });

  // -----------------------------------------------------------------------
  // Structure / DOM
  // -----------------------------------------------------------------------
  describe("DOM structure", () => {
    it("renders 4 stat cards", () => {
      const { container } = render(<StatsBar stats={makeStats()} />);
      // Each stat item is a motion.div (mocked to div) inside the grid
      const grid = container.firstChild as HTMLElement;
      // The grid should have 4 children
      expect(grid.children.length).toBe(4);
    });

    it("each stat card contains an icon element", () => {
      const { container } = render(<StatsBar stats={makeStats()} />);
      const grid = container.firstChild as HTMLElement;
      for (const child of Array.from(grid.children)) {
        // Each card has a span with the icon (text-2xl class)
        const icon = child.querySelector(".text-2xl");
        expect(icon).toBeInTheDocument();
      }
    });

    it("applies grid layout classes for responsive design", () => {
      const { container } = render(<StatsBar stats={makeStats()} />);
      const grid = container.firstChild as HTMLElement;
      expect(grid.className).toContain("grid");
      expect(grid.className).toContain("grid-cols-2");
      expect(grid.className).toContain("md:grid-cols-4");
    });
  });
});
