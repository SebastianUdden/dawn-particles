"use client";

import { useEffect, useState } from "react";

/**
 * Formats the elapsed time between `timestamp` and now into a concise
 * human-readable string such as "just now", "2m ago", "1h ago", or "3d ago".
 */
function formatTimeAgo(timestamp: string): string {
  const then = new Date(timestamp).getTime();
  const now = Date.now();
  const diffSeconds = Math.max(0, Math.floor((now - then) / 1000));

  if (diffSeconds < 30) return "just now";
  if (diffSeconds < 60) return `${diffSeconds}s ago`;

  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes}m ago`;

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) return `${diffDays}d ago`;

  const diffMonths = Math.floor(diffDays / 30);
  if (diffMonths < 12) return `${diffMonths}mo ago`;

  const diffYears = Math.floor(diffDays / 365);
  return `${diffYears}y ago`;
}

/**
 * Takes an ISO 8601 timestamp string and returns a live-updating "time ago"
 * label. The label re-computes every 30 seconds so it stays fresh without
 * unnecessary render churn.
 *
 * @param timestamp - ISO 8601 date string (e.g. from `new Date().toISOString()`).
 * @returns A human-readable relative-time string like "2m ago" or "1h ago".
 */
export function useTimeAgo(timestamp: string): string {
  const [timeAgo, setTimeAgo] = useState(() => formatTimeAgo(timestamp));

  useEffect(() => {
    // Recompute immediately when the timestamp input changes.
    setTimeAgo(formatTimeAgo(timestamp));

    const intervalId = setInterval(() => {
      setTimeAgo(formatTimeAgo(timestamp));
    }, 30_000);

    return () => {
      clearInterval(intervalId);
    };
  }, [timestamp]);

  return timeAgo;
}
