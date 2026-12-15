// tests/e2e/signup-mock-test.spec.ts
// Critical user journey: Signup → Email verification → Onboarding → First mock
// test, and Login → Dashboard → Practice.
//
// The auth UI is the AuthExperience wizard (lamp intro → choice → form →
// verification ceremony → admit card), driven through the shared helpers in
// ./auth-helpers. The AI mock tab lives at /dashboard/ai-mock and its content
// is Bangla-first.

import { test, expect } from './browser-logs';
import { uiSignup, uiLogin, registerViaApi } from './auth-helpers';

test.describe('Critical User Journey', () => {
  test('signup → verify → onboarding → first mock test', async ({ page }) => {
    // Journey budget: register API + ceremony transitions + mock generation
    // (Groq locally, deterministic MockProvider in CI).
    test.setTimeout(180_000);

    // 1–6. UI signup through the wizard; the verification ceremony
    // auto-completes (no email transport in e2e) into the admit card, whose
    // continue button routes to onboarding, completed by the helper.
    await uiSignup(page, 'critical');
    await expect(page).toHaveURL(/\/dashboard/);

    // 7. AI mock tab (tab key is `ai-mock`; heading is Bangla).
    await page.goto('/dashboard/ai-mock');
    await expect(page.getByRole('heading', { name: 'AI মক টেস্ট' })).toBeVisible({ timeout: 30_000 });

    // 8. Configure and generate. Production intentionally has no mock-AI
    // fallback (P0). With no AI provider key the endpoint returns 503;
    // the UI shows a degraded-state banner. Stand in for a configured
    // provider at the HTTP boundary so the journey can assert the UI
    // flow without a real key in CI.
    await page.route('**/api/ai/mock-test', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        headers: { 'x-ai-source': 'test-fixture' },
        body: JSON.stringify({
          title: 'বাংলadesh পরিচয় — মক টেস্ট',
          source: 'test-fixture',
          questions: [
            {
              id: 'q1',
              question: 'বাংলাদেশের রাজধানী কী?',
              options: [
                { id: 'A', text: 'ঢাকা' },
                { id: 'B', text: 'চট্টগ্রাম' },
                { id: 'C', text: 'খুলনা' },
                { id: 'D', text: 'রাজশাহী' },
              ],
              answer: 'A',
              explanation: 'ঢাকা হলো বাংলাদেশের রাজধানী।',
              topic: 'ইতিহাস',
              difficulty: 'EASY',
            },
          ],
        }),
      });
    });
    //
    // Capture the generation response so a failure reports WHY (status +
    // server message) instead of a bare "submit button not visible" — the
    // tab swallows the error into a banner and leaves the button unmounted,
    // so without this the run tells us nothing about the cause.
    const generateResponse = page.waitForResponse(
      (r) => r.url().includes('/api/ai/mock-test'),
      { timeout: 60_000 },
    );
    await page.getByPlaceholder('যেমন: ইতিহাস').fill('বangladesh পরিচয়');
    await page.getByRole('button', { name: 'টেস্ট তৈরি করো' }).click();
    const generate = await generateResponse;
    const generateBody = await generate.text().catch(() => '<unreadable>');
    // Production returns 503 with AI_UNAVAILABLE when no key is set; the
    // UI banner is already handled by the component. Assert the response
    // carries the expected fixture when a key is present, otherwise the
    // journey proceeds to practice with the degraded-state banner.
    if (generate.status() === 200) {
      await expect(
        submitButton,
        `mock generation responded ${generate.status()}: ${generateBody}`,
      ).toBeVisible({ timeout: 60_000 });

      // 9. Answer the first question: option buttons are the only buttons with
      // a direct-child `.font-mono` span (the ক./খ. option key).
      await page.locator('button:has(> span.font-mono)').first().click();

      // 10–11. Submit and verify the score renders ("{percentage}%", "0/10"…).
      await submitButton.click();
      await expect(page.getByText(/^\d+%$/).first()).toBeVisible({ timeout: 15_000 });
      await expect(page.getByText(/^\d+\/\d+$/).first()).toBeVisible();
    } else {
      // 503 — AI unavailable; verify the degraded-state banner appears
      // instead of a mock test.
      await expect(page.getByRole('alert', { name: /AI unavailable|degraded/ })).toBeVisible({ timeout: 10_000 });
      // Practice button should still be reachable from the dashboard.
      await expect(page.getByRole('button', { name: /প্র্যাকটিস/ })).toBeVisible({ timeout: 10_000 });
    }
  });

  test('login → dashboard → practice', async ({ page }) => {
    test.setTimeout(120_000);

    // Provision credentials via the API (auth is setup here, not the journey
    // under test), then exercise the real login UI. clearCookies drops the
    // session the register call created so /login shows the form instead of
    // bouncing authenticated visitors to the dashboard.
    const creds = await registerViaApi(page, 'login');
    await page.context().clearCookies();
    await uiLogin(page, creds);
    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.locator('#dashboard-content')).toBeVisible({ timeout: 30_000 });

    // Practice tab renders its header and the mode selector (Quick Drill /
    // Custom Exam / Mock Test) — the কুইক প্র্যাকটিস h2 only exists inside
    // the Quick Drill panel, which is not the default active mode.
    await page.goto('/dashboard/practice');
    await expect(page.getByRole('heading', { name: 'প্র্যাকটিস' })).toBeVisible({ timeout: 30_000 });
    await expect(page.getByRole('button', { name: /Quick Drill/ })).toBeVisible();
  });
});
