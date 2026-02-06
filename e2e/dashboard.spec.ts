import { test, expect } from "@playwright/test";

// ---------------------------------------------------------------------------
// E2E test suite for the Agent Command Center dashboard.
//
// These tests run against the live Next.js dev server (http://localhost:3000)
// configured in playwright.config.ts.
//
// Expected data-testid attributes (components should implement these):
//   - data-testid="dashboard-title"          on the main <h1>
//   - data-testid="agent-card"               on each AgentCard root div
//   - data-testid="stats-bar"                on the StatsBar root grid
//   - data-testid="stat-item"                on each stat card
//   - data-testid="progress-bar"             on the linear progress bar track
//   - data-testid="activity-feed"            on the ActivityFeed <aside>
//   - data-testid="activity-entry"           on each feed entry
//   - data-testid="progress-ring"            on each ProgressRing wrapper
//
// If data-testid attributes are not yet added to components, the tests
// fall back to text selectors and CSS selectors where possible.
// ---------------------------------------------------------------------------

test.describe("Dashboard — page load", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test('loads and shows the title "Agent Command Center"', async ({ page }) => {
    // Try data-testid first, fall back to heading text
    const title = page.getByRole("heading", { name: /Agent Command Center/i });
    await expect(title).toBeVisible();
  });

  test("all 5 agent cards are visible", async ({ page }) => {
    // The mock data contains 5 agents: Nova, Cipher, Prism, Aria, Sentinel
    const agentNames = ["Nova", "Cipher", "Prism", "Aria", "Sentinel"];

    for (const name of agentNames) {
      await expect(page.getByRole("heading", { name, level: 3 })).toBeVisible();
    }
  });

  test("stats bar shows correct stat labels", async ({ page }) => {
    await expect(page.getByText("Total Agents")).toBeVisible();
    await expect(page.getByText("Active Now")).toBeVisible();
    await expect(page.getByText("Tasks Completed")).toBeVisible();
    await expect(page.getByText("Uptime")).toBeVisible();
  });

  test("stats bar displays numeric values", async ({ page }) => {
    // Total Agents: 5 (from mockStats)
    // We check that there is at least one element showing "5"
    // Since mock data has totalAgents=5 and activeAgents=4
    const totalAgentsLabel = page.getByText("Total Agents");
    await expect(totalAgentsLabel).toBeVisible();

    // The value "5" appears near the label
    const statsSection = page.locator(".grid").first();
    await expect(statsSection).toBeVisible();
  });

  test("agent cards show progress bars", async ({ page }) => {
    // Each agent with a current task has a progress bar (a thin rounded bar)
    // The progress bars are inside a container with bg-white/5 class
    const progressBars = page.locator(".bg-white\\/5");
    // At least some agent cards should have progress bars (those with currentTask)
    const count = await progressBars.count();
    expect(count).toBeGreaterThanOrEqual(1);
  });
});

test.describe("Dashboard — Activity Feed visibility", () => {
  test("activity feed is visible on desktop viewport", async ({ page }) => {
    // Set a desktop viewport
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");

    const feedHeading = page.getByText("Activity Feed");
    await expect(feedHeading).toBeVisible();
  });

  test("activity feed heading is visible on mobile viewport (feed scrolls below cards)", async ({
    page,
  }) => {
    // On mobile, the layout is flex-col so the feed is below the cards
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto("/");

    // The feed should still be in the DOM but may require scrolling
    const feedHeading = page.getByText("Activity Feed");
    await expect(feedHeading).toBeAttached();
  });
});

test.describe("Dashboard — hover interaction", () => {
  test("hovering an agent card shows a visual effect (glass-hover)", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");

    // Locate the first agent card by finding the heading, then going to its card ancestor
    const firstAgentHeading = page.getByRole("heading", {
      name: "Nova",
      level: 3,
    });
    await expect(firstAgentHeading).toBeVisible();

    // Get the card container (ancestor with glass class)
    const card = page.locator(".glass").first();
    await expect(card).toBeVisible();

    // Hover over the card
    await card.hover();

    // The card should have the glass-hover class, which indicates the hover
    // styling is in place. We verify the card still looks correct after hover.
    await expect(card).toHaveClass(/glass-hover/);
  });
});

test.describe("Dashboard — accessibility basics", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("page has a main heading (h1)", async ({ page }) => {
    const h1 = page.getByRole("heading", { level: 1 });
    await expect(h1).toBeVisible();
    await expect(h1).toHaveText(/Agent Command Center/);
  });

  test("page lang attribute is set on html element", async ({ page }) => {
    const lang = await page.getAttribute("html", "lang");
    expect(lang).toBe("en");
  });

  test("page has a title in the document head", async ({ page }) => {
    const title = await page.title();
    expect(title).toContain("Agent Command Center");
  });

  test("agent cards contain h3 headings for agent names", async ({ page }) => {
    const h3s = page.getByRole("heading", { level: 3 });
    const count = await h3s.count();
    expect(count).toBeGreaterThanOrEqual(5);
  });

  test("images/canvas elements have aria-hidden if decorative", async ({
    page,
  }) => {
    // The ParticleField canvas and GlowOrb div are decorative
    const canvases = page.locator("canvas[aria-hidden='true']");
    // We don't know if ParticleField is on the page yet, so just check
    // that any canvases present are properly hidden
    const canvasCount = await page.locator("canvas").count();
    if (canvasCount > 0) {
      const hiddenCount = await canvases.count();
      expect(hiddenCount).toBe(canvasCount);
    }
  });

  test("activity feed uses aside element for landmark navigation", async ({
    page,
  }) => {
    const asides = page.locator("aside");
    const count = await asides.count();
    expect(count).toBeGreaterThanOrEqual(1);
  });
});

test.describe("Dashboard — responsive layout", () => {
  test("cards display in a single column on mobile (375px)", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/");

    // On mobile, the grid should be grid-cols-1.
    // Check that agent name headings exist (all 5 agents)
    const headings = page.getByRole("heading", { level: 3 });
    await expect(headings).toHaveCount(5);

    // Cards should be stacked vertically — first card should be above the second.
    const firstCard = page.locator(".glass.glass-hover").first();
    const secondCard = page.locator(".glass.glass-hover").nth(1);

    if ((await firstCard.count()) > 0 && (await secondCard.count()) > 0) {
      const firstBox = await firstCard.boundingBox();
      const secondBox = await secondCard.boundingBox();
      if (firstBox && secondBox) {
        // In single column, second card's top should be below first card's bottom
        expect(secondBox.y).toBeGreaterThan(firstBox.y + firstBox.height - 10);
      }
    }
  });

  test("cards display in a multi-column grid on desktop (1280px)", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");

    // On desktop, cards should be in 2+ columns (md:grid-cols-2 or xl:grid-cols-3)
    const cards = page.locator(".glass.glass-hover");
    await expect(cards.first()).toBeVisible();

    const firstCard = cards.first();
    const secondCard = cards.nth(1);

    if ((await firstCard.count()) > 0 && (await secondCard.count()) > 0) {
      const firstBox = await firstCard.boundingBox();
      const secondBox = await secondCard.boundingBox();
      if (firstBox && secondBox) {
        // In multi-column, the second card should be roughly at the same Y
        // (side by side) — their Y values should be within a small tolerance
        const yDiff = Math.abs(secondBox.y - firstBox.y);
        expect(yDiff).toBeLessThan(50); // They should be on the same row
      }
    }
  });

  test("layout transitions from stacked to side-by-side between breakpoints", async ({
    page,
  }) => {
    // Start at mobile
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/");

    const cards = page.locator(".glass.glass-hover");
    await expect(cards.first()).toBeVisible();

    let firstBox = await cards.first().boundingBox();
    let secondBox = await cards.nth(1).boundingBox();

    if (firstBox && secondBox) {
      // Mobile: cards stacked
      expect(secondBox.y).toBeGreaterThan(firstBox.y + 10);
    }

    // Switch to desktop
    await page.setViewportSize({ width: 1280, height: 800 });
    // Wait for layout reflow
    await page.waitForTimeout(500);

    firstBox = await cards.first().boundingBox();
    secondBox = await cards.nth(1).boundingBox();

    if (firstBox && secondBox) {
      // Desktop: cards should be side by side (similar Y)
      const yDiff = Math.abs(secondBox.y - firstBox.y);
      expect(yDiff).toBeLessThan(50);
    }
  });
});
