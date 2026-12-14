import { expect, test } from "@playwright/test";

test.describe("register (non-production)", () => {
  test("register tab stays inactive on default e2e stack", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByTestId("login-submit")).toBeVisible();
    await expect(page.getByTestId("google-login")).toHaveCount(0);
    await page.getByRole("tab", { name: "Utwórz konto" }).click();
    await expect(page.getByTestId("register-submit")).toBeDisabled();
    await expect(
      page.getByText("Rejestracja dostępna tylko w production."),
    ).toBeVisible();
  });
});
