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
