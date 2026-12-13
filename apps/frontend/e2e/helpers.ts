import { expect, type Page } from "@playwright/test";

/** Musi być zgodne z SEED w @time-tracking/db (compose.dev seed). */
export const E2E_USER = {
  login: "demo",
  password: "demo1234",
} as const;

export async function loginAsDemo(page: Page): Promise<void> {
  await page.goto("/");
  await page.getByTestId("login-input").fill(E2E_USER.login);
  await page.getByTestId("login-password").fill(E2E_USER.password);
  await page.getByTestId("login-submit").click();
  await expect(page).toHaveURL(/\/home/);
  await expect(page.getByTestId("tracking-timer")).toBeVisible();
}

export async function expandDayFeed(page: Page): Promise<void> {
  await page.getByTestId("day-feed-toggle").click();
  await expect(page.getByTestId("day-feed-body")).toBeVisible();
}

export async function expandDailyStats(page: Page): Promise<void> {
  await page.getByTestId("daily-stats-toggle").click();
  await expect(page.getByTestId("daily-stats-body")).toBeVisible();
}

/** Stop active tracking if a previous run left a session open. */
export async function stopIfActive(page: Page): Promise<void> {
  const stop = page.getByTestId("tracking-stop");
  if (await stop.isEnabled()) {
    await stop.click();
    await expect(page.getByTestId("tracking-segment-label")).toContainText(
      "Brak segmentu",
    );
  }
}
