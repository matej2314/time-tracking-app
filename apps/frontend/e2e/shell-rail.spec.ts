import { expect, test } from "@playwright/test";
import { loginAsDemo } from "./helpers";

test.describe("shell rail", () => {
  test("nav seven routes + brand home link", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await loginAsDemo(page);

    await expect(page.getByTestId("page-head")).toContainText("Tracking");
    await expect(page.getByTestId("shell-brand")).toBeVisible();

    await page.getByTestId("nav-employers").click();
    await expect(page).toHaveURL(/\/employers/);
    await expect(page.getByTestId("page-head")).toContainText("Pracodawcy");
    await page.getByTestId("shell-brand").click();
    await expect(page).toHaveURL(/\/home/);

    for (const [id, path] of [
      ["nav-projects", /\/projects/],
      ["nav-sheets", /\/sheets/],
      ["nav-stats", /\/stats/],
      ["nav-summary", /\/summary/],
      ["nav-export", /\/export/],
    ] as const) {
      await page.getByTestId(id).click();
      await expect(page).toHaveURL(path);
    }

    await expect(page.getByTestId("floating-interval-box")).toBeVisible({
      timeout: 15_000,
    });
    await page.getByTestId("nav-home").click();
    await expect(page.getByTestId("floating-interval-box")).toHaveCount(0);
  });

  test("rail toggle persists in localStorage", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await loginAsDemo(page);

    await page.getByTestId("rail-toggle").click();
    await expect
      .poll(async () => page.evaluate(() => localStorage.getItem("tt-rail")))
      .toBe("closed");

    await page.reload();
    await expect(page.getByTestId("app-rail")).toBeVisible();
    await expect
      .poll(async () =>
        page.evaluate(() =>
          document
            .querySelector("[data-rail-open]")
            ?.getAttribute("data-rail-open"),
        ),
      )
      .toBe("false");
  });

  test("desktop click outside closes rail", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await loginAsDemo(page);

    await expect
      .poll(async () =>
        page.evaluate(() =>
          document
            .querySelector("[data-rail-open]")
            ?.getAttribute("data-rail-open"),
        ),
      )
      .toBe("true");

    await page.getByTestId("page-head").click();
    await expect
      .poll(async () =>
        page.evaluate(() =>
          document
            .querySelector("[data-rail-open]")
            ?.getAttribute("data-rail-open"),
        ),
      )
      .toBe("false");
    await expect
      .poll(async () => page.evaluate(() => localStorage.getItem("tt-rail")))
      .toBe("closed");
  });

  test("user menu still in shell", async ({ page }) => {
    await loginAsDemo(page);
    await page.getByTestId("user-menu-trigger").click();
    await expect(page.getByTestId("user-menu-api-keys")).toBeVisible();
    await expect(page.getByTestId("user-menu-sheets")).toBeVisible();
    await expect(page.getByTestId("user-menu-logout")).toBeVisible();
  });
});
