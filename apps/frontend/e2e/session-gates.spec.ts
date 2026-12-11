import { expect, test, type BrowserContext } from "@playwright/test";
import { loginAsDemo } from "./helpers";

const COOKIE_BASE = {
  url: process.env.E2E_BASE_URL ?? "http://localhost:3000",
  httpOnly: true,
  sameSite: "Lax" as const,
};

async function sessionCookieNames(
  context: BrowserContext,
): Promise<Set<string>> {
  const jar = await context.cookies();
  return new Set(
    jar
      .filter((c) =>
        ["tt_access", "tt_refresh", "tt_refresh_bounce"].includes(c.name),
      )
      .filter((c) => c.value.length > 0)
      .map((c) => c.name),
  );
}

test.describe("session gates / anti-redirect-loop", () => {
  test("invalid refresh → login without loop; session cookies cleared", async ({
    page,
    context,
  }) => {
    await context.addCookies([
      {
        ...COOKIE_BASE,
        name: "tt_refresh",
        value: "not-a-valid-refresh-token",
      },
    ]);

    await page.goto("/home", { waitUntil: "domcontentloaded" });

    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByTestId("login-input")).toBeVisible();

    const left = await sessionCookieNames(context);
    expect(left.has("tt_refresh")).toBe(false);
    expect(left.has("tt_access")).toBe(false);
    expect(left.has("tt_refresh_bounce")).toBe(false);
  });

  test("expired access + valid refresh → enter /home without loop", async ({
    page,
    context,
  }) => {
    await loginAsDemo(page);

    const jar = await context.cookies();
    const refresh = jar.find((c) => c.name === "tt_refresh");
    expect(refresh?.value).toBeTruthy();

    await context.clearCookies();
    await context.addCookies([
      {
        ...COOKIE_BASE,
        name: "tt_refresh",
        value: refresh!.value,
      },
    ]);

    await page.goto("/home", { waitUntil: "domcontentloaded" });

    await expect(page).toHaveURL(/\/home/);
    await expect(page.getByTestId("tracking-timer")).toBeVisible();
  });
});
