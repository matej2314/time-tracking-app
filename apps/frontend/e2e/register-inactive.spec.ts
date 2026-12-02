import { expect, test } from "@playwright/test";

test.describe("register (non-production)", () => {
  test("register tab stays inactive on default e2e stack", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("tab", { name: "Rejestracja" }).click();
    await expect(page.getByTestId("register-submit")).toBeDisabled();
    await expect(
      page.getByText("Rejestracja dostępna tylko w production."),
    ).toBeVisible();
  });
});
