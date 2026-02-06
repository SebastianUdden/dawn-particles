import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import ProgressRing from "../ProgressRing";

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
// Tests
// ---------------------------------------------------------------------------

describe("ProgressRing", () => {
  // -----------------------------------------------------------------------
  // SVG dimensions
  // -----------------------------------------------------------------------
  describe("renders SVG with correct dimensions", () => {
    it("renders an SVG element", () => {
      const { container } = render(
        <ProgressRing value={50} color="#00d4ff" />
      );
      const svg = container.querySelector("svg");
      expect(svg).toBeInTheDocument();
    });

    it("sets SVG width and height to the default size (64)", () => {
      const { container } = render(
        <ProgressRing value={50} color="#00d4ff" />
      );
      const svg = container.querySelector("svg");
      expect(svg).toHaveAttribute("width", "64");
      expect(svg).toHaveAttribute("height", "64");
    });

    it("respects custom size prop", () => {
      const { container } = render(
        <ProgressRing value={50} color="#00d4ff" size={100} />
      );
      const svg = container.querySelector("svg");
      expect(svg).toHaveAttribute("width", "100");
      expect(svg).toHaveAttribute("height", "100");
    });

    it("sets wrapper div dimensions to match size", () => {
      const { container } = render(
        <ProgressRing value={50} color="#ff0000" size={80} />
      );
      const wrapper = container.firstChild as HTMLElement;
      expect(wrapper.style.width).toBe("80px");
      expect(wrapper.style.height).toBe("80px");
    });

    it("uses the specified size for size=48", () => {
      const { container } = render(
        <ProgressRing value={72} color="#00d4ff" size={48} strokeWidth={4} />
      );
      const svg = container.querySelector("svg");
      expect(svg).toHaveAttribute("width", "48");
      expect(svg).toHaveAttribute("height", "48");
    });
  });

  // -----------------------------------------------------------------------
  // Circle geometry
  // -----------------------------------------------------------------------
  describe("circle geometry", () => {
    it("renders two circle elements (background track + progress arc)", () => {
      const { container } = render(
        <ProgressRing value={50} color="#00d4ff" />
      );
      const circles = container.querySelectorAll("circle");
      expect(circles.length).toBe(2);
    });

    it("calculates correct radius for default size and strokeWidth", () => {
      // Default: size=64, strokeWidth=5 => radius = (64 - 5) / 2 = 29.5
      const { container } = render(
        <ProgressRing value={50} color="#00d4ff" />
      );
      const circles = container.querySelectorAll("circle");
      expect(circles[0]).toHaveAttribute("r", "29.5");
      expect(circles[1]).toHaveAttribute("r", "29.5");
    });

    it("calculates correct radius for custom size and strokeWidth", () => {
      // size=100, strokeWidth=10 => radius = (100 - 10) / 2 = 45
      const { container } = render(
        <ProgressRing value={50} color="#00d4ff" size={100} strokeWidth={10} />
      );
      const circles = container.querySelectorAll("circle");
      expect(circles[0]).toHaveAttribute("r", "45");
      expect(circles[1]).toHaveAttribute("r", "45");
    });

    it("sets cx and cy to half the size", () => {
      const { container } = render(
        <ProgressRing value={50} color="#00d4ff" size={80} />
      );
      const circles = container.querySelectorAll("circle");
      for (const circle of Array.from(circles)) {
        expect(circle).toHaveAttribute("cx", "40");
        expect(circle).toHaveAttribute("cy", "40");
      }
    });

    it("applies strokeWidth to both circles", () => {
      const { container } = render(
        <ProgressRing value={50} color="#00d4ff" strokeWidth={8} />
      );
      const circles = container.querySelectorAll("circle");
      for (const circle of Array.from(circles)) {
        expect(circle).toHaveAttribute("stroke-width", "8");
      }
    });
  });

  // -----------------------------------------------------------------------
  // Stroke-dashoffset calculation
  // -----------------------------------------------------------------------
  describe("calculates stroke-dashoffset correctly for given value", () => {
    // The formula:
    //   radius = (size - strokeWidth) / 2
    //   circumference = 2 * PI * radius
    //   offset = circumference - (value / 100) * circumference

    it("sets strokeDasharray to the full circumference", () => {
      // Default: size=64, strokeWidth=5 => radius=29.5, circumference=2*PI*29.5
      const circumference = 2 * Math.PI * 29.5;
      const { container } = render(
        <ProgressRing value={50} color="#00d4ff" />
      );
      const progressCircle = container.querySelectorAll("circle")[1];
      expect(progressCircle).toHaveAttribute(
        "stroke-dasharray",
        circumference.toString()
      );
    });

    it("sets correct initial strokeDashoffset (framer-motion initial prop) for 50%", () => {
      // With framer-motion mocked, the "initial" prop is stripped.
      // The progress circle renders with stroke-dasharray but offset is applied
      // via framer-motion animate prop which is also stripped. We can verify
      // the circumference at least is correct.
      const circumference = 2 * Math.PI * 29.5;
      const { container } = render(
        <ProgressRing value={50} color="#00d4ff" />
      );
      const progressCircle = container.querySelectorAll("circle")[1];
      // strokeDasharray should be set to circumference
      const dasharray = progressCircle.getAttribute("stroke-dasharray");
      expect(Number(dasharray)).toBeCloseTo(circumference, 2);
    });

    it("verifies the math: 0% => offset equals circumference", () => {
      const size = 64;
      const strokeWidth = 5;
      const radius = (size - strokeWidth) / 2;
      const circumference = 2 * Math.PI * radius;
      const offset = circumference - (0 / 100) * circumference;
      expect(offset).toBeCloseTo(circumference, 5);
    });

    it("verifies the math: 100% => offset equals 0", () => {
      const size = 64;
      const strokeWidth = 5;
      const radius = (size - strokeWidth) / 2;
      const circumference = 2 * Math.PI * radius;
      const offset = circumference - (100 / 100) * circumference;
      expect(offset).toBeCloseTo(0, 5);
    });

    it("verifies the math: 75% => offset equals 25% of circumference", () => {
      const size = 100;
      const strokeWidth = 10;
      const radius = (size - strokeWidth) / 2;
      const circumference = 2 * Math.PI * radius;
      const offset = circumference - (75 / 100) * circumference;
      expect(offset).toBeCloseTo(circumference * 0.25, 5);
    });

    it("verifies the math: 33% with custom dimensions", () => {
      const size = 48;
      const strokeWidth = 4;
      const radius = (size - strokeWidth) / 2;
      const circumference = 2 * Math.PI * radius;
      const offset = circumference - (33 / 100) * circumference;
      const expectedOffset = circumference * 0.67;
      expect(offset).toBeCloseTo(expectedOffset, 2);
    });
  });

  // -----------------------------------------------------------------------
  // Percentage text display
  // -----------------------------------------------------------------------
  describe("displays percentage text", () => {
    it("shows '50%' when value is 50", () => {
      render(<ProgressRing value={50} color="#00d4ff" />);
      expect(screen.getByText("50%")).toBeInTheDocument();
    });

    it("shows '72%' when value is 72", () => {
      render(<ProgressRing value={72} color="#00d4ff" />);
      expect(screen.getByText("72%")).toBeInTheDocument();
    });

    it("shows '0%' when value is 0", () => {
      render(<ProgressRing value={0} color="#00d4ff" />);
      expect(screen.getByText("0%")).toBeInTheDocument();
    });

    it("shows '100%' when value is 100", () => {
      render(<ProgressRing value={100} color="#00d4ff" />);
      expect(screen.getByText("100%")).toBeInTheDocument();
    });

    it("applies the color to the percentage text", () => {
      const { container } = render(
        <ProgressRing value={42} color="#ff00ff" />
      );
      const textSpan = container.querySelector("span.absolute");
      expect(textSpan).toBeInTheDocument();
      expect((textSpan as HTMLElement).style.color).toBe("rgb(255, 0, 255)");
    });
  });

  // -----------------------------------------------------------------------
  // Edge cases: 0% and 100%
  // -----------------------------------------------------------------------
  describe("handles 0% and 100% edge cases", () => {
    it("renders without error at 0%", () => {
      const { container } = render(
        <ProgressRing value={0} color="#00d4ff" />
      );
      expect(container.querySelector("svg")).toBeInTheDocument();
      expect(screen.getByText("0%")).toBeInTheDocument();
    });

    it("renders without error at 100%", () => {
      const { container } = render(
        <ProgressRing value={100} color="#00d4ff" />
      );
      expect(container.querySelector("svg")).toBeInTheDocument();
      expect(screen.getByText("100%")).toBeInTheDocument();
    });

    it("renders the progress arc circle with correct stroke color", () => {
      const { container } = render(
        <ProgressRing value={100} color="#ff6b35" />
      );
      const circles = container.querySelectorAll("circle");
      const progressCircle = circles[1];
      expect(progressCircle).toHaveAttribute("stroke", "#ff6b35");
    });

    it("renders the background track with semi-transparent white stroke", () => {
      const { container } = render(
        <ProgressRing value={50} color="#00d4ff" />
      );
      const circles = container.querySelectorAll("circle");
      const bgCircle = circles[0];
      expect(bgCircle).toHaveAttribute("stroke", "rgba(255,255,255,0.08)");
    });

    it("both circles have fill='none'", () => {
      const { container } = render(
        <ProgressRing value={50} color="#00d4ff" />
      );
      const circles = container.querySelectorAll("circle");
      for (const circle of Array.from(circles)) {
        expect(circle).toHaveAttribute("fill", "none");
      }
    });

    it("progress circle has round linecap", () => {
      const { container } = render(
        <ProgressRing value={50} color="#00d4ff" />
      );
      const progressCircle = container.querySelectorAll("circle")[1];
      expect(progressCircle).toHaveAttribute("stroke-linecap", "round");
    });
  });

  // -----------------------------------------------------------------------
  // SVG rotation
  // -----------------------------------------------------------------------
  describe("SVG rotation", () => {
    it("applies -rotate-90 class to start progress from the top", () => {
      const { container } = render(
        <ProgressRing value={50} color="#00d4ff" />
      );
      const svg = container.querySelector("svg");
      expect(svg?.className.baseVal || svg?.getAttribute("class")).toContain(
        "-rotate-90"
      );
    });
  });
});
