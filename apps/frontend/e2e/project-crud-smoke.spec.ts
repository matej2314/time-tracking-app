import { expect, test } from "@playwright/test";
import { loginAsDemo } from "./helpers";

test.describe("project CRUD smoke", () => {
  test("create project appears on list", async ({ page }) => {
    await loginAsDemo(page);
    await page.getByTestId("nav-projects").click();
    await expect(page).toHaveURL(/\/projects/);

    const name = `e2e-proj-${Date.now()}`;
    try {
      // Formularz create jest w Dialogu (faza 6 catalog modal) — otwórz, potem submit.
      await page.getByTestId("project-add").click();
      await page.getByTestId("project-name").fill(name);
      // seed employer już wybrany jako first option
      await page.getByTestId("project-submit").click();

      await expect(page.getByTestId("project-list")).toContainText(name);
    } finally {
      const row = page
        .locator('[data-testid^="project-item-"]')
        .filter({ hasText: name });
      if ((await row.count()) > 0) {
        page.once("dialog", (dialog) => {
          void dialog.accept();
        });
        await row.getByRole("button", { name: "Usuń" }).click();
        await expect(page.getByTestId("project-list")).not.toContainText(name);
      }
    }
  });
});
