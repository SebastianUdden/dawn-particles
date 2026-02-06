import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import GravityControls from "../GravityControls";
import type { GravityControlsProps } from "../GravityControls";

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
// Helpers
// ---------------------------------------------------------------------------

function defaultProps(overrides: Partial<GravityControlsProps> = {}): GravityControlsProps {
  return {
    gravitationalPull: 0.5,
    gravityRadius: 200,
    onPullChange: vi.fn(),
    onRadiusChange: vi.fn(),
    ...overrides,
  };
}

/** Panel starts collapsed by default — call this to expand it first. */
function expand() {
  fireEvent.click(screen.getByLabelText("Expand gravity controls"));
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe("GravityControls", () => {
  // -----------------------------------------------------------------------
  // Rendering
  // -----------------------------------------------------------------------
  describe("rendering", () => {
    it("renders collapsed by default", () => {
      render(<GravityControls {...defaultProps()} />);
      expect(screen.getByLabelText("Expand gravity controls")).toBeInTheDocument();
      expect(screen.queryByText("Gravitational Pull")).not.toBeInTheDocument();
    });

    it("shows the '✦' icon in the collapsed button", () => {
      render(<GravityControls {...defaultProps()} />);
      expect(screen.getByText("✦")).toBeInTheDocument();
    });

    it("shows 'Gravitational Pull' header text when expanded", () => {
      render(<GravityControls {...defaultProps()} />);
      expand();
      const heading = screen.getByRole("heading", { level: 3 });
      expect(heading).toHaveTextContent("Gravitational Pull");
    });

    it("shows 'Pull Strength' label when expanded", () => {
      render(<GravityControls {...defaultProps()} />);
      expand();
      expect(screen.getByText("Pull Strength")).toBeInTheDocument();
    });

    it("shows 'Gravity Radius' label when expanded", () => {
      render(<GravityControls {...defaultProps()} />);
      expand();
      expect(screen.getByText("Gravity Radius")).toBeInTheDocument();
    });

    it("shows current gravitationalPull value as percentage", () => {
      render(<GravityControls {...defaultProps({ gravitationalPull: 0.75 })} />);
      expand();
      expect(screen.getByText("75%")).toBeInTheDocument();
    });

    it("shows 0% for gravitationalPull of 0", () => {
      render(<GravityControls {...defaultProps({ gravitationalPull: 0 })} />);
      expand();
      expect(screen.getByText("0%")).toBeInTheDocument();
    });

    it("shows 100% for gravitationalPull of 1", () => {
      render(<GravityControls {...defaultProps({ gravitationalPull: 1 })} />);
      expand();
      expect(screen.getByText("100%")).toBeInTheDocument();
    });

    it("shows current gravityRadius value with 'px' suffix", () => {
      render(<GravityControls {...defaultProps({ gravityRadius: 300 })} />);
      expand();
      expect(screen.getByText("300px")).toBeInTheDocument();
    });

    it("shows gravityRadius of 50 as '50px'", () => {
      render(<GravityControls {...defaultProps({ gravityRadius: 50 })} />);
      expand();
      expect(screen.getByText("50px")).toBeInTheDocument();
    });
  });

  // -----------------------------------------------------------------------
  // Slider interactions
  // -----------------------------------------------------------------------
  describe("slider interactions", () => {
    it("Pull Strength slider fires onPullChange when changed", () => {
      const onPullChange = vi.fn();
      render(<GravityControls {...defaultProps({ onPullChange })} />);
      expand();

      const sliders = screen.getAllByRole("slider");
      const pullSlider = sliders[0];

      fireEvent.change(pullSlider, { target: { value: "0.8" } });
      expect(onPullChange).toHaveBeenCalledWith(0.8);
    });

    it("Gravity Radius slider fires onRadiusChange when changed", () => {
      const onRadiusChange = vi.fn();
      render(<GravityControls {...defaultProps({ onRadiusChange })} />);
      expand();

      const sliders = screen.getAllByRole("slider");
      const radiusSlider = sliders[1];

      fireEvent.change(radiusSlider, { target: { value: "350" } });
      expect(onRadiusChange).toHaveBeenCalledWith(350);
    });

    it("Pull Strength slider has correct min (0), max (1), step (0.01) attributes", () => {
      render(<GravityControls {...defaultProps()} />);
      expand();

      const sliders = screen.getAllByRole("slider");
      const pullSlider = sliders[0];

      expect(pullSlider).toHaveAttribute("min", "0");
      expect(pullSlider).toHaveAttribute("max", "1");
      expect(pullSlider).toHaveAttribute("step", "0.01");
    });

    it("Gravity Radius slider has correct min (50), max (500), step (10) attributes", () => {
      render(<GravityControls {...defaultProps()} />);
      expand();

      const sliders = screen.getAllByRole("slider");
      const radiusSlider = sliders[1];

      expect(radiusSlider).toHaveAttribute("min", "50");
      expect(radiusSlider).toHaveAttribute("max", "500");
      expect(radiusSlider).toHaveAttribute("step", "10");
    });

    it("Pull Strength slider value reflects the gravitationalPull prop", () => {
      render(<GravityControls {...defaultProps({ gravitationalPull: 0.33 })} />);
      expand();

      const sliders = screen.getAllByRole("slider");
      const pullSlider = sliders[0];

      expect(pullSlider).toHaveValue("0.33");
    });

    it("Gravity Radius slider value reflects the gravityRadius prop", () => {
      render(<GravityControls {...defaultProps({ gravityRadius: 420 })} />);
      expand();

      const sliders = screen.getAllByRole("slider");
      const radiusSlider = sliders[1];

      expect(radiusSlider).toHaveValue("420");
    });
  });

  // -----------------------------------------------------------------------
  // Reset button
  // -----------------------------------------------------------------------
  describe("reset button", () => {
    it("Reset button is visible when expanded", () => {
      render(<GravityControls {...defaultProps()} />);
      expand();
      expect(screen.getByText("Reset")).toBeInTheDocument();
    });

    it("clicking Reset calls onPullChange(0) and onRadiusChange(200)", () => {
      const onPullChange = vi.fn();
      const onRadiusChange = vi.fn();
      render(
        <GravityControls
          {...defaultProps({ onPullChange, onRadiusChange })}
        />
      );
      expand();

      const resetButton = screen.getByText("Reset");
      fireEvent.click(resetButton);

      expect(onPullChange).toHaveBeenCalledWith(0);
      expect(onRadiusChange).toHaveBeenCalledWith(200);
    });

    it("clicking Reset calls each callback exactly once", () => {
      const onPullChange = vi.fn();
      const onRadiusChange = vi.fn();
      render(
        <GravityControls
          {...defaultProps({ onPullChange, onRadiusChange })}
        />
      );
      expand();

      fireEvent.click(screen.getByText("Reset"));

      expect(onPullChange).toHaveBeenCalledTimes(1);
      expect(onRadiusChange).toHaveBeenCalledTimes(1);
    });
  });

  // -----------------------------------------------------------------------
  // Collapse / Expand
  // -----------------------------------------------------------------------
  describe("collapse and expand", () => {
    it("clicking the expand button shows the panel", () => {
      render(<GravityControls {...defaultProps()} />);
      expand();

      expect(screen.getByText("Gravitational Pull")).toBeInTheDocument();
      expect(screen.getByText("Pull Strength")).toBeInTheDocument();
      expect(screen.getByText("Gravity Radius")).toBeInTheDocument();
    });

    it("clicking the close button collapses the panel", () => {
      render(<GravityControls {...defaultProps()} />);
      expand();

      fireEvent.click(screen.getByLabelText("Collapse panel"));

      expect(screen.queryByText("Gravitational Pull")).not.toBeInTheDocument();
      expect(screen.getByLabelText("Expand gravity controls")).toBeInTheDocument();
    });

    it("collapsed button shows the '✦' icon", () => {
      render(<GravityControls {...defaultProps()} />);
      const expandButton = screen.getByLabelText("Expand gravity controls");
      expect(expandButton).toHaveTextContent("✦");
    });

    it("sliders are not visible when collapsed", () => {
      render(<GravityControls {...defaultProps()} />);
      expect(screen.queryAllByRole("slider")).toHaveLength(0);
    });

    it("Reset button is not visible when collapsed", () => {
      render(<GravityControls {...defaultProps()} />);
      expect(screen.queryByText("Reset")).not.toBeInTheDocument();
    });
  });

  // -----------------------------------------------------------------------
  // Accessibility
  // -----------------------------------------------------------------------
  describe("accessibility", () => {
    it("the expanded panel has proper interactive elements (buttons, inputs)", () => {
      render(<GravityControls {...defaultProps()} />);
      expand();

      const buttons = screen.getAllByRole("button");
      expect(buttons.length).toBeGreaterThanOrEqual(2);

      const sliders = screen.getAllByRole("slider");
      expect(sliders).toHaveLength(2);
    });

    it("collapse button has aria-label 'Collapse panel'", () => {
      render(<GravityControls {...defaultProps()} />);
      expand();
      expect(screen.getByLabelText("Collapse panel")).toBeInTheDocument();
    });

    it("collapsed toggle has aria-label 'Expand gravity controls'", () => {
      render(<GravityControls {...defaultProps()} />);
      expect(screen.getByLabelText("Expand gravity controls")).toBeInTheDocument();
    });

    it("slider inputs are of type 'range'", () => {
      render(<GravityControls {...defaultProps()} />);
      expand();

      const sliders = screen.getAllByRole("slider");
      sliders.forEach((slider) => {
        expect(slider).toHaveAttribute("type", "range");
      });
    });

    it("the header renders as an h3 element", () => {
      render(<GravityControls {...defaultProps()} />);
      expand();
      const heading = screen.getByRole("heading", { level: 3 });
      expect(heading).toBeInTheDocument();
      expect(heading).toHaveTextContent("Gravitational Pull");
    });
  });
});
