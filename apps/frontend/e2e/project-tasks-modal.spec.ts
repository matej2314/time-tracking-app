import { expect, test } from "@playwright/test";
import { loginAsDemo } from "./helpers";

async function deleteProjectRow(
  page: import("@playwright/test").Page,
  name: string,
): Promise<void> {
  const row = page
    .locator('[data-testid^="project-item-"]')
    .filter({ hasText: name });
  if ((await row.count()) === 0) {
    return;
  }
  await row.getByRole("button", { name: "Usuń" }).click();
  await page
    .locator(".toaster-confirm")
    .getByRole("button", { name: "Usuń" })
    .click();
  await expect(page.getByTestId("project-list")).not.toContainText(name);
}

test.describe("project tasks modal", () => {
  test("add rename delete task; edit has no tasks section", async ({
    page,
  }) => {
    await loginAsDemo(page);
    await page.getByTestId("nav-projects").click();
    await expect(page).toHaveURL(/\/projects/);

    const name = `e2e-proj-tasks-${Date.now()}`;
    try {
      await page.getByTestId("project-add").click();
      await page.getByTestId("project-name").fill(name);
      await page.getByTestId("project-submit").click();
      await expect(page.getByTestId("project-list")).toContainText(name);

      const row = page
        .locator('[data-testid^="project-item-"]')
        .filter({ hasText: name });

      await row.getByTestId("project-edit").click();
      await expect(page.getByTestId("project-tasks")).toHaveCount(0);
      await page.getByRole("button", { name: "Anuluj" }).click();

      await row.getByTestId("project-tasks-open").click();
      await expect(page.getByTestId("project-tasks-dialog")).toBeVisible();

      await page.getByTestId("project-tasks-dialog-add").click();
      const taskRow = page.getByTestId("project-tasks-dialog-row").first();
      await taskRow.getByTestId("project-tasks-dialog-name").fill("Task A");
      await taskRow.getByTestId("project-tasks-dialog-save").click();
      await expect(page.getByTestId("project-tasks-dialog")).toBeVisible();
      await expect(row.getByTestId("project-tasks-open")).toContainText("1");

      await taskRow
        .getByTestId("project-tasks-dialog-name")
        .fill("Task A renamed");
      await taskRow.getByTestId("project-tasks-dialog-save").click();
      await expect(
        taskRow.getByTestId("project-tasks-dialog-name"),
      ).toHaveValue("Task A renamed");

      await taskRow.getByTestId("project-tasks-dialog-remove").click();
      await page
        .locator(".toaster-confirm")
        .getByRole("button", { name: "Usuń" })
        .click();
      await expect(page.getByTestId("project-tasks-dialog-row")).toHaveCount(0);
      await expect(row.getByTestId("project-tasks-open")).toContainText("0");

      await page.getByTestId("project-tasks-dialog-close").click();
      await expect(page.getByTestId("project-tasks-dialog")).toHaveCount(0);
    } finally {
      await deleteProjectRow(page, name);
    }
  });
});
