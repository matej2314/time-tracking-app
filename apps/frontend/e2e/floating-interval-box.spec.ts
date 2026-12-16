import { expect, test } from "@playwright/test";
import { loginAsDemo, stopIfActive } from "./helpers";

test.describe("floating interval box", () => {
  test("absent on /home, present on /projects", async ({ page }) => {
    await loginAsDemo(page);
    await expect(page.getByTestId("tracking-timer")).toBeVisible();
    await expect(page.getByTestId("floating-interval-box")).toHaveCount(0);

    await page.getByTestId("nav-projects").click();
    await expect(page).toHaveURL(/\/projects/);
    await expect(page.getByTestId("floating-interval-box")).toBeVisible({
      timeout: 15_000,
    });
  });

  test("desktop default expanded; toggle persists in sessionStorage", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await loginAsDemo(page);
    await page.getByTestId("nav-summary").click();
    await expect(page.getByTestId("floating-interval-box")).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.getByTestId("floating-interval-box")).toHaveAttribute(
      "data-expanded",
      "true",
    );

    await page.getByTestId("floating-interval-toggle").click();
    await expect(page.getByTestId("floating-interval-box")).toHaveAttribute(
      "data-expanded",
      "false",
    );
    await expect
      .poll(
        async () =>
          await page.sessionStorage.getItem("tt-floating-interval-box"),
      )
      .toBe("minimized");

    await page.reload();
    await expect(page.getByTestId("floating-interval-box")).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.getByTestId("floating-interval-box")).toHaveAttribute(
      "data-expanded",
      "false",
    );
  });

  test("Space toggles expand without replacing click toggle", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await loginAsDemo(page);
    await page.getByTestId("nav-projects").click();
    const box = page.getByTestId("floating-interval-box");
    await expect(box).toBeVisible({ timeout: 15_000 });
    await expect(box).toHaveAttribute("data-expanded", "true");

    await page.keyboard.press("Space");
    await expect(box).toHaveAttribute("data-expanded", "false");

    await page.getByTestId("floating-interval-toggle").click();
    await expect(box).toHaveAttribute("data-expanded", "true");

    await page.keyboard.press("Space");
    await expect(box).toHaveAttribute("data-expanded", "false");
  });

  test("mobile default minimized", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await page.sessionStorage.clear();
    await page.evaluate(() => localStorage.removeItem("tt-rail"));
    await loginAsDemo(page);
    // Domyślnie rail zamknięty + inert — najpierw otwórz, nav sam zamknie na wąskim.
    await page.getByTestId("rail-toggle").click();
    await page.getByTestId("nav-export").click();
    await expect(page).toHaveURL(/\/export/);
    await expect(page.getByTestId("floating-interval-box")).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.getByTestId("floating-interval-box")).toHaveAttribute(
      "data-expanded",
      "false",
    );
  });

  test("start from /projects then home panel still works", async ({ page }) => {
    await loginAsDemo(page);
    await stopIfActive(page);

    await page.getByTestId("nav-projects").click();
    await expect(page.getByTestId("floating-interval-box")).toBeVisible({
      timeout: 15_000,
    });
    const box = page.getByTestId("floating-interval-box");
    if ((await box.getAttribute("data-expanded")) === "false") {
      await page.getByTestId("floating-interval-toggle").click();
    }
    await page.getByTestId("floating-tracking-start").click();
    await expect(page.getByTestId("floating-interval-type")).toContainText(
      "work",
    );

    await page.getByTestId("nav-home").click();
    await expect(page.getByTestId("floating-interval-box")).toHaveCount(0);
    await expect(page.getByTestId("tracking-segment-label")).toContainText(
      "Praca w toku",
    );
    await page.getByTestId("tracking-stop").click();
    await expect(page.getByTestId("tracking-segment-label")).toContainText(
      "Brak segmentu",
    );
  });
});
