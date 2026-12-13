import { expect, test } from "@playwright/test";
import { loginAsDemo } from "./helpers";

test.describe("critical path", () => {
  test("login → start/pause/resume/stop → summary shows intervals", async ({
    page,
  }) => {
    await loginAsDemo(page);

    // Jeśli sesja została z poprzedniego runu — stop (ignore gdy disabled)
    const stop = page.getByTestId("tracking-stop");
    if (await stop.isEnabled()) {
      await stop.click();
      await expect(page.getByTestId("tracking-segment-label")).toContainText(
        "Brak segmentu",
      );
    }

    await page.getByTestId("tracking-start").click();
    await expect(page.getByTestId("tracking-segment-label")).toContainText(
      "Praca w toku",
    );

    await page.getByTestId("tracking-pause").click();
    await expect(page.getByTestId("tracking-segment-label")).toContainText(
      "Przerwa",
    );

    await page.getByTestId("tracking-resume").click();
    await expect(page.getByTestId("tracking-segment-label")).toContainText(
      "Praca w toku",
    );

    await page.getByTestId("tracking-stop").click();
    await expect(page.getByTestId("tracking-segment-label")).toContainText(
      "Brak segmentu",
    );

    await page.getByTestId("nav-summary").click();
    await expect(page).toHaveURL(/\/summary/);
    await expect(page.getByTestId("summary-table")).toBeVisible();

    await page.getByTestId("summary-type").click();
    await page.getByRole("option", { name: "work" }).click();
    await expect(page.getByText("Brak intervali")).toHaveCount(0);
    await expect(
      page
        .getByTestId("summary-table")
        .getByRole("cell", { name: "work" })
        .first(),
    ).toBeVisible();
  });
});
