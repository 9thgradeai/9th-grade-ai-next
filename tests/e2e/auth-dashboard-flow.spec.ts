import { test, expect } from "@playwright/test";
import { registerViaApi } from "./auth-helpers";

test.describe("Auth to Dashboard E2E flow", () => {
  test("unauthenticated /dashboard/home redirects to /login", async ({ page }) => {
    await page.goto("/dashboard/home");
    await page.waitForURL(/\/login/, { timeout: 15000 });
    await expect(page).toHaveURL(/\/login/);
  });

  test("authenticated user navigates /dashboard/home -> /dashboard/practice without errors", async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));

    await registerViaApi(page);
    await page.goto("/dashboard/home", { waitUntil: "domcontentloaded" });
    await expect(page).toHaveURL(/\/dashboard\/home/);
    await expect(page.locator("body")).not.toContainText("FATAL_ERROR");

    await page.goto("/dashboard/practice", { waitUntil: "domcontentloaded" });
    await expect(page).toHaveURL(/\/dashboard\/practice/);
    await expect(page.locator("body")).not.toContainText("FATAL_ERROR");

    expect(pageErrors).toEqual([]);
  });
});
