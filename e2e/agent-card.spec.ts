import { test, expect } from "@playwright/test";

// ---------------------------------------------------------------------------
// E2E test suite focused on individual AgentCard rendering and behavior.
//
// These tests target the cards rendered on the main dashboard at "/".
// The mock data provides 5 agents: Nova, Cipher, Prism, Aria, Sentinel.
//
// Expected data-testid attributes (for future component enhancements):
//   - data-testid="agent-card"      on each card root
//   - data-testid="status-dot"      on the status indicator
//   - data-testid="progress-bar"    on the linear progress track
//   - data-testid="progress-ring"   on the ProgressRing wrapper
//   - data-testid="activity-log"    on the activity log section
//   - data-testid="role-badge"      on the role badge span
// ---------------------------------------------------------------------------

const AGENT_NAMES = ["Nova", "Cipher", "Prism", "Aria", "Sentinel"] as const;

const AGENT_ROLES: Record<string, string> = {
  Nova: "Developer",
  Cipher: "Developer",
  Prism: "Visual Developer",
  Aria: "Ux Designer",
  Sentinel: "Qa Engineer",
};

test.describe("AgentCard — agent names", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  for (const name of AGENT_NAMES) {
    test(`displays agent name "${name}"`, async ({ page }) => {
      const heading = page.getByRole("heading", { name, level: 3 });
      await expect(heading).toBeVisible();
    });
  }
});

test.describe("AgentCard — role badges", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  for (const [agentName, role] of Object.entries(AGENT_ROLES)) {
    test(`displays role badge "${role}" for ${agentName}`, async ({ page }) => {
      // The role badge is rendered as uppercase text. The component uses
      // formatRole which capitalizes each word.
      const badge = page.getByText(role, { exact: true }).first();
      await expect(badge).toBeVisible();
    });
  }
});

test.describe("AgentCard — progress bars", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("progress bar tracks are visible for agents with tasks", async ({
    page,
  }) => {
    // The progress bar track uses bg-white/5 class and h-1.5
    const tracks = page.locator(".bg-white\\/5.h-1\\.5");
    const count = await tracks.count();
    // All 5 agents in mock data have currentTask
    expect(count).toBeGreaterThanOrEqual(5);
  });

  test("progress bars have non-zero width (animation started)", async ({
    page,
  }) => {
    // Wait for framer-motion animations to kick in
    await page.waitForTimeout(1500);

    // The animated bar is inside the track
    const tracks = page.locator(".bg-white\\/5.h-1\\.5");
    const firstTrack = tracks.first();
    await expect(firstTrack).toBeVisible();

    const innerBar = firstTrack.locator("div");
    const box = await innerBar.boundingBox();

    if (box) {
      // The bar should have some width after animation
      expect(box.width).toBeGreaterThan(0);
    }
  });

  test("progress ring SVGs are present in cards", async ({ page }) => {
    // Each card with a task has a ProgressRing which renders an SVG
    const svgs = page.locator("svg");
    const count = await svgs.count();
    // At least 5 SVGs (one per agent card with a task)
    expect(count).toBeGreaterThanOrEqual(5);
  });

  test("progress ring displays percentage text", async ({ page }) => {
    // The percentage text inside the ProgressRing (e.g., "72%", "45%", etc.)
    // Check that at least one percentage is visible
    const percentages = page.locator("text=/\\d+%/");
    // Use a more flexible locator — look for spans containing %
    const percentSpans = page.locator("span:text-matches('\\\\d+%')");

    // Wait for render
    await page.waitForTimeout(500);

    // Alternatively, check for specific known percentages from mock data
    // Mock data has: 72%, 45%, 88%, 60%, 33% — but these change with simulation
    // So just verify at least one element with % pattern exists
    const anyPercentage = page.locator("span").filter({ hasText: /^\d+%$/ });
    const count = await anyPercentage.count();
    expect(count).toBeGreaterThanOrEqual(1);
  });
});

test.describe("AgentCard — activity log entries", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("activity log sections are visible", async ({ page }) => {
    // Each card with activity shows "Recent Activity"
    const recentActivityLabels = page.getByText("Recent Activity");
    const count = await recentActivityLabels.count();
    // All 5 mock agents have activity logs
    expect(count).toBeGreaterThanOrEqual(5);
  });

  test("activity log entries show message text", async ({ page }) => {
    // Check for a known activity message from the mock data
    // Nova's first log: "Refactored useAgentStream hook with retry logic"
    // Note: simulation may change these, so we look for any activity text
    const activityTexts = page.locator(".line-clamp-1, .line-clamp-2");
    const count = await activityTexts.count();
    expect(count).toBeGreaterThan(0);
  });

  test("each card shows at most 3 recent activity entries", async ({
    page,
  }) => {
    // The component slices activityLog to first 3 entries per card
    // We verify this by counting activity dots within a single card
    const firstCardHeading = page.getByRole("heading", {
      name: "Nova",
      level: 3,
    });
    await expect(firstCardHeading).toBeVisible();

    // Find Nova's card container — the nearest .glass ancestor
    const novaCard = page.locator(".glass.glass-hover").filter({
      has: page.getByRole("heading", { name: "Nova", level: 3 }),
    });

    await expect(novaCard).toBeVisible();

    // Count the activity entries inside Nova's card
    // Each entry has a rounded-full dot (w-1.5 h-1.5) inside the activity section
    const activitySection = novaCard.locator(
      ".border-t"
    );

    if ((await activitySection.count()) > 0) {
      // Each entry is a div with flex items-start
      const entries = activitySection.locator(
        "> div:not(:first-child)"
      );
      // The "Recent Activity" label is the first child, followed by entries
      // Let's count items that have the activity dot
      const dots = activitySection.locator(".w-1\\.5.h-1\\.5");
      const dotCount = await dots.count();
      expect(dotCount).toBeLessThanOrEqual(3);
      expect(dotCount).toBeGreaterThan(0);
    }
  });
});

test.describe("AgentCard — status pulse animation", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("status dot with ping animation is present on each card", async ({
    page,
  }) => {
    // The pulsing status indicator uses animate-ping class
    const pingDots = page.locator(".animate-ping");
    const count = await pingDots.count();
    // Should have at least 5 (one per agent card)
    expect(count).toBeGreaterThanOrEqual(5);
  });

  test("status dots have visible solid color circle", async ({ page }) => {
    // Each status indicator has a solid dot (without animate-ping)
    // These are w-2.5 h-2.5 rounded-full spans
    const solidDots = page.locator(".h-2\\.5.w-2\\.5.rounded-full:not(.animate-ping):not(.absolute)");
    // Actually, the solid dot has class "relative inline-flex h-2.5 w-2.5 rounded-full"
    const relativeDots = page.locator(
      "span.relative.inline-flex.rounded-full"
    );
    const count = await relativeDots.count();
    expect(count).toBeGreaterThanOrEqual(5);
  });

  test("ping animation dot has opacity-75 class", async ({ page }) => {
    const pingDot = page.locator(".animate-ping").first();
    await expect(pingDot).toHaveClass(/opacity-75/);
  });
});

test.describe("AgentCard — task count display", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("each card shows a tasks count", async ({ page }) => {
    // The component renders "Tasks: X/Y"
    const tasksLabels = page.getByText(/Tasks:/);
    const count = await tasksLabels.count();
    expect(count).toBeGreaterThanOrEqual(5);
  });

  test("task count includes completed/total format", async ({ page }) => {
    // Look for a pattern like "8/12" (Nova's initial data)
    // Note: simulation may change counts, so look for any X/Y pattern
    const taskCounts = page.locator("span").filter({
      hasText: /^\d+\/\d+$/,
    });
    const count = await taskCounts.count();
    expect(count).toBeGreaterThanOrEqual(5);
  });

  test("percentage done is displayed", async ({ page }) => {
    // The component shows "X% done" text
    const percentDone = page.getByText(/\d+% done/);
    const count = await percentDone.count();
    expect(count).toBeGreaterThanOrEqual(5);
  });
});

test.describe("AgentCard — avatar display", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("avatar letters are visible for each agent", async ({ page }) => {
    // Mock data avatars: N, C, P, A, S
    const avatarLetters = ["N", "C", "P", "A", "S"];

    for (const letter of avatarLetters) {
      // The avatar is in a w-10 h-10 circle div
      const avatar = page
        .locator(".w-10.h-10")
        .filter({ hasText: letter })
        .first();
      await expect(avatar).toBeVisible();
    }
  });
});

test.describe("AgentCard — color theming", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("agent cards have glow class styling", async ({ page }) => {
    // Cards use glowClass from the agent data (glow-blue, glow-purple, etc.)
    const glowClasses = [
      "glow-blue",
      "glow-purple",
      "glow-pink",
      "glow-green",
      "glow-orange",
    ];

    for (const glowClass of glowClasses) {
      const card = page.locator(`.${glowClass}`);
      const count = await card.count();
      expect(count).toBeGreaterThanOrEqual(1);
    }
  });
});
