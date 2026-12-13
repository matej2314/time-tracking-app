import { expect, test } from "@playwright/test";
import {
  expandDailyStats,
  expandDayFeed,
  loginAsDemo,
  stopIfActive,
} from "./helpers";

test.describe("home day panels", () => {
  test("intervals and stats toggles start collapsed", async ({ page }) => {
    await loginAsDemo(page);

    await expect(page.getByTestId("page-head-readouts")).toBeVisible();
    await expect(page.getByTestId("tracking-controls")).toBeVisible();
    await expect(page.getByTestId("day-ribbon")).toBeVisible();

    const feedToggle = page.getByTestId("day-feed-toggle");
    await expect(feedToggle).toBeVisible();
    await expect(feedToggle).toContainText("Interwały dobowe");
    await expect(feedToggle).toHaveAttribute("aria-expanded", "false");

    const stats = page.getByTestId("daily-stats");
    if ((await stats.count()) > 0) {
      const statsToggle = page.getByTestId("daily-stats-toggle");
      await expect(statsToggle).toBeVisible();
      await expect(statsToggle).toHaveAttribute("aria-expanded", "false");
    }
  });

  test("after stop: expand shows stats metrics and feed items", async ({
    page,
  }) => {
    await loginAsDemo(page);
    await stopIfActive(page);

    await page.getByTestId("tracking-start").click();
    await expect(page.getByTestId("tracking-segment-label")).toContainText(
      "Praca w toku",
    );
    await page.waitForTimeout(1200);
    await page.getByTestId("tracking-stop").click();
    await expect(page.getByTestId("tracking-segment-label")).toContainText(
      "Brak segmentu",
    );

    await expect(page.getByTestId("daily-stats")).toBeVisible({
      timeout: 15_000,
    });
    await expandDailyStats(page);
    await expect(page.getByTestId("daily-stats-body")).toContainText(
      "Czas pracy",
    );
    await expect(page.getByTestId("daily-stats-body")).toContainText("Przerwy");
    await expect(page.getByTestId("daily-stats-project").first()).toBeVisible();

    await expandDayFeed(page);
    await expect(page.getByTestId("day-feed-item").first()).toBeVisible({
      timeout: 15_000,
    });
  });
});
