import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useTimeAgo } from "../useTimeAgo";

// ---------------------------------------------------------------------------
// We freeze Date.now() throughout these tests so relative time calculations
// are deterministic.
// ---------------------------------------------------------------------------

const NOW = new Date("2025-06-15T12:00:00Z").getTime();

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(NOW));
});

afterEach(() => {
  vi.useRealTimers();
});

// ---------------------------------------------------------------------------
// Helper: produce an ISO timestamp that is `ms` milliseconds before NOW.
// ---------------------------------------------------------------------------
function ago(ms: number): string {
  return new Date(NOW - ms).toISOString();
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------
const ONE_SECOND = 1_000;
const ONE_MINUTE = 60_000;
const ONE_HOUR = 60 * ONE_MINUTE;
const ONE_DAY = 24 * ONE_HOUR;

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe("useTimeAgo", () => {
  // -----------------------------------------------------------------------
  // "just now" — less than 30 seconds
  // -----------------------------------------------------------------------
  describe('returns "just now" for recent timestamps', () => {
    it('returns "just now" for a timestamp equal to now', () => {
      const { result } = renderHook(() =>
        useTimeAgo(new Date(NOW).toISOString())
      );
      expect(result.current).toBe("just now");
    });

    it('returns "just now" for 1 second ago', () => {
      const { result } = renderHook(() => useTimeAgo(ago(1 * ONE_SECOND)));
      expect(result.current).toBe("just now");
    });

    it('returns "just now" for 15 seconds ago', () => {
      const { result } = renderHook(() => useTimeAgo(ago(15 * ONE_SECOND)));
      expect(result.current).toBe("just now");
    });

    it('returns "just now" for 29 seconds ago', () => {
      const { result } = renderHook(() => useTimeAgo(ago(29 * ONE_SECOND)));
      expect(result.current).toBe("just now");
    });

    it('returns "30s ago" for exactly 30 seconds ago (boundary)', () => {
      const { result } = renderHook(() => useTimeAgo(ago(30 * ONE_SECOND)));
      expect(result.current).toBe("30s ago");
    });
  });

  // -----------------------------------------------------------------------
  // Seconds range (30s - 59s)
  // -----------------------------------------------------------------------
  describe("returns Xs ago for seconds", () => {
    it('returns "45s ago" for 45 seconds ago', () => {
      const { result } = renderHook(() => useTimeAgo(ago(45 * ONE_SECOND)));
      expect(result.current).toBe("45s ago");
    });

    it('returns "59s ago" for 59 seconds ago', () => {
      const { result } = renderHook(() => useTimeAgo(ago(59 * ONE_SECOND)));
      expect(result.current).toBe("59s ago");
    });
  });

  // -----------------------------------------------------------------------
  // Minutes — "Xm ago"
  // -----------------------------------------------------------------------
  describe('returns "Xm ago" for minutes', () => {
    it('returns "1m ago" for exactly 1 minute ago', () => {
      const { result } = renderHook(() => useTimeAgo(ago(1 * ONE_MINUTE)));
      expect(result.current).toBe("1m ago");
    });

    it('returns "5m ago" for 5 minutes ago', () => {
      const { result } = renderHook(() => useTimeAgo(ago(5 * ONE_MINUTE)));
      expect(result.current).toBe("5m ago");
    });

    it('returns "30m ago" for 30 minutes ago', () => {
      const { result } = renderHook(() => useTimeAgo(ago(30 * ONE_MINUTE)));
      expect(result.current).toBe("30m ago");
    });

    it('returns "59m ago" for 59 minutes ago', () => {
      const { result } = renderHook(() => useTimeAgo(ago(59 * ONE_MINUTE)));
      expect(result.current).toBe("59m ago");
    });

    it('returns "1m ago" for 90 seconds ago (floors to 1 minute)', () => {
      const { result } = renderHook(() =>
        useTimeAgo(ago(90 * ONE_SECOND))
      );
      expect(result.current).toBe("1m ago");
    });
  });

  // -----------------------------------------------------------------------
  // Hours — "Xh ago"
  // -----------------------------------------------------------------------
  describe('returns "Xh ago" for hours', () => {
    it('returns "1h ago" for exactly 1 hour ago', () => {
      const { result } = renderHook(() => useTimeAgo(ago(1 * ONE_HOUR)));
      expect(result.current).toBe("1h ago");
    });

    it('returns "2h ago" for 2 hours ago', () => {
      const { result } = renderHook(() => useTimeAgo(ago(2 * ONE_HOUR)));
      expect(result.current).toBe("2h ago");
    });

    it('returns "12h ago" for 12 hours ago', () => {
      const { result } = renderHook(() => useTimeAgo(ago(12 * ONE_HOUR)));
      expect(result.current).toBe("12h ago");
    });

    it('returns "23h ago" for 23 hours ago', () => {
      const { result } = renderHook(() => useTimeAgo(ago(23 * ONE_HOUR)));
      expect(result.current).toBe("23h ago");
    });

    it('returns "1h ago" for 61 minutes ago (floors to 1 hour)', () => {
      const { result } = renderHook(() => useTimeAgo(ago(61 * ONE_MINUTE)));
      expect(result.current).toBe("1h ago");
    });
  });

  // -----------------------------------------------------------------------
  // Days — "Xd ago"
  // -----------------------------------------------------------------------
  describe('returns "Xd ago" for days', () => {
    it('returns "1d ago" for exactly 1 day ago', () => {
      const { result } = renderHook(() => useTimeAgo(ago(1 * ONE_DAY)));
      expect(result.current).toBe("1d ago");
    });

    it('returns "7d ago" for 7 days ago', () => {
      const { result } = renderHook(() => useTimeAgo(ago(7 * ONE_DAY)));
      expect(result.current).toBe("7d ago");
    });

    it('returns "29d ago" for 29 days ago', () => {
      const { result } = renderHook(() => useTimeAgo(ago(29 * ONE_DAY)));
      expect(result.current).toBe("29d ago");
    });

    it('returns "25h ago" becomes "1d ago" (floors to 1 day)', () => {
      const { result } = renderHook(() => useTimeAgo(ago(25 * ONE_HOUR)));
      expect(result.current).toBe("1d ago");
    });
  });

  // -----------------------------------------------------------------------
  // Months — "Xmo ago"
  // -----------------------------------------------------------------------
  describe('returns "Xmo ago" for months', () => {
    it('returns "1mo ago" for 30 days ago', () => {
      const { result } = renderHook(() => useTimeAgo(ago(30 * ONE_DAY)));
      expect(result.current).toBe("1mo ago");
    });

    it('returns "3mo ago" for ~90 days ago', () => {
      const { result } = renderHook(() => useTimeAgo(ago(90 * ONE_DAY)));
      expect(result.current).toBe("3mo ago");
    });
  });

  // -----------------------------------------------------------------------
  // Years — "Xy ago"
  // -----------------------------------------------------------------------
  describe('returns "Xy ago" for years', () => {
    it('returns "1y ago" for 365 days ago', () => {
      const { result } = renderHook(() => useTimeAgo(ago(365 * ONE_DAY)));
      expect(result.current).toBe("1y ago");
    });

    it('returns "2y ago" for 730 days ago', () => {
      const { result } = renderHook(() => useTimeAgo(ago(730 * ONE_DAY)));
      expect(result.current).toBe("2y ago");
    });
  });

  // -----------------------------------------------------------------------
  // Live updates via interval
  // -----------------------------------------------------------------------
  describe("live update via setInterval", () => {
    it("updates the return value after 30 seconds elapse", () => {
      // Start with a timestamp that is 28 seconds ago => "just now"
      const timestamp = ago(28 * ONE_SECOND);
      const { result } = renderHook(() => useTimeAgo(timestamp));
      expect(result.current).toBe("just now");

      // Advance by 30 seconds so the interval fires and diff is now 58s
      act(() => {
        vi.advanceTimersByTime(30_000);
      });
      expect(result.current).toBe("58s ago");
    });

    it("updates multiple times as time passes", () => {
      const timestamp = ago(55 * ONE_SECOND);
      const { result } = renderHook(() => useTimeAgo(timestamp));
      expect(result.current).toBe("55s ago");

      // After 30s, diff is 85s = 1m
      act(() => {
        vi.advanceTimersByTime(30_000);
      });
      expect(result.current).toBe("1m ago");

      // After another 30s, diff is 115s = 1m
      act(() => {
        vi.advanceTimersByTime(30_000);
      });
      expect(result.current).toBe("1m ago");
    });
  });

  // -----------------------------------------------------------------------
  // Re-computation on timestamp change
  // -----------------------------------------------------------------------
  describe("reacts to timestamp prop changes", () => {
    it("updates immediately when timestamp prop changes", () => {
      const { result, rerender } = renderHook(
        ({ ts }) => useTimeAgo(ts),
        { initialProps: { ts: ago(5 * ONE_MINUTE) } }
      );
      expect(result.current).toBe("5m ago");

      rerender({ ts: ago(2 * ONE_HOUR) });
      expect(result.current).toBe("2h ago");
    });
  });

  // -----------------------------------------------------------------------
  // Edge: future timestamps (negative diff)
  // -----------------------------------------------------------------------
  describe("edge cases", () => {
    it('returns "just now" for timestamps in the future (graceful clamp to 0)', () => {
      // The hook uses Math.max(0, ...) so future timestamps -> 0 diff -> "just now"
      const futureTimestamp = new Date(NOW + 60_000).toISOString();
      const { result } = renderHook(() => useTimeAgo(futureTimestamp));
      expect(result.current).toBe("just now");
    });

    it('returns "just now" for the exact current moment', () => {
      const { result } = renderHook(() =>
        useTimeAgo(new Date(NOW).toISOString())
      );
      expect(result.current).toBe("just now");
    });
  });
});
