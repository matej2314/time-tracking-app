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
  // Delete UI = toast confirm (Sonner), nie native dialog — klik „Usuń” w toastcie.
  await row.getByRole("button", { name: "Usuń" }).click();
  await page
    .locator(".toaster-confirm")
    .getByRole("button", { name: "Usuń" })
    .click();
  await expect(page.getByTestId("project-list")).not.toContainText(name);
}

test.describe("project CRUD smoke", () => {
  test("create project appears on list", async ({ page }) => {
    await loginAsDemo(page);
    await page.getByTestId("nav-projects").click();
    await expect(page).toHaveURL(/\/projects/);

    const name = `e2e-proj-${Date.now()}`;
    try {
      await page.getByTestId("project-add").click();
      await page.getByTestId("project-name").fill(name);
      await page.getByTestId("project-submit").click();

      await expect(page.getByTestId("project-list")).toContainText(name);
    } finally {
      await deleteProjectRow(page, name);
    }
  });

  test("create project with stack only", async ({ page }) => {
    await loginAsDemo(page);
    await page.getByTestId("nav-projects").click();
    await expect(page).toHaveURL(/\/projects/);

    const name = `e2e-proj-stack-${Date.now()}`;
    try {
      await page.getByTestId("project-add").click();
      await page.getByTestId("project-name").fill(name);
      await page.locator("#project-stack").fill("Nest / Next");
      await page.getByTestId("project-submit").click();

      await expect(page.getByTestId("project-list")).toContainText(name);
    } finally {
      await deleteProjectRow(page, name);
    }
  });

  test("create project with stack and githubUrl", async ({ page }) => {
    await loginAsDemo(page);
    await page.getByTestId("nav-projects").click();
    await expect(page).toHaveURL(/\/projects/);

    const name = `e2e-proj-url-${Date.now()}`;
    const url = `https://example.com/${name}`;
    try {
      await page.getByTestId("project-add").click();
      await page.getByTestId("project-name").fill(name);
      await page.locator("#project-stack").fill("Nest / Next");
      await page.getByTestId("project-github-url").fill(url);
      await page.getByTestId("project-submit").click();

      await expect(page.getByTestId("project-list")).toContainText(name);
      // Lista nie musi pokazywać URL — regresja = create + obecność na liście.
    } finally {
      await deleteProjectRow(page, name);
    }
  });

  test("create self project shows projekt własny", async ({ page }) => {
    await loginAsDemo(page);
    await page.getByTestId("nav-projects").click();
    await expect(page).toHaveURL(/\/projects/);

    const name = `e2e-proj-self-${Date.now()}`;
    try {
      await page.getByTestId("project-add").click();
      await page.getByTestId("project-name").fill(name);
      await page.getByTestId("project-self").click();
      await page.getByTestId("project-submit").click();

      const list = page.getByTestId("project-list");
      await expect(list).toContainText(name);
      await expect(list).toContainText("projekt własny");
    } finally {
      await deleteProjectRow(page, name);
    }
  });

  test("create project without employer shows em dash", async ({ page }) => {
    await loginAsDemo(page);
    await page.getByTestId("nav-projects").click();
    await expect(page).toHaveURL(/\/projects/);

    const name = `e2e-proj-none-${Date.now()}`;
    try {
      await page.getByTestId("project-add").click();
      await page.getByTestId("project-name").fill(name);
      await page.getByTestId("project-submit").click();

      const row = page
        .locator('[data-testid^="project-item-"]')
        .filter({ hasText: name });
      await expect(row).toContainText("—");
      await expect(row).not.toContainText("projekt własny");
    } finally {
      await deleteProjectRow(page, name);
    }
  });

  test("edit project renames on list", async ({ page }) => {
    await loginAsDemo(page);
    await page.getByTestId("nav-projects").click();

    const name = `e2e-proj-edit-${Date.now()}`;
    const renamed = `e2e-proj-renamed-${Date.now()}`;
    try {
      await page.getByTestId("project-add").click();
      await page.getByTestId("project-name").fill(name);
      await page.getByTestId("project-submit").click();
      await expect(page.getByTestId("project-list")).toContainText(name);

      const row = page
        .locator('[data-testid^="project-item-"]')
        .filter({ hasText: name });
      await row.getByTestId("project-edit").click();
      await page.getByTestId("project-name").fill(renamed);
      await page.getByTestId("project-submit").click();
      const renamedRow = page
        .locator('[data-testid^="project-item-"]')
        .filter({ hasText: renamed });
      await expect(renamedRow).toBeVisible();
      await expect(
        page
          .locator('[data-testid^="project-item-"]')
          .filter({ hasText: name }),
      ).toHaveCount(0);
    } finally {
      await deleteProjectRow(page, renamed);
      await deleteProjectRow(page, name);
    }
  });
});
