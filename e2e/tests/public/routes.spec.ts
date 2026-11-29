import { test, expect } from '@playwright/test';

test.describe('Public routes', () => {
  test('landing page loads in Arabic, right-to-left @smoke', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('lang', 'ar');
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  });

  // QA 2026-11-29 F1: App.jsx has no catch-all route, so any unknown URL renders a blank page.
  // Red until a `path="*"` route is added; then it guards the fix.
  test('unknown URL shows a not-found message with a way home', async ({ page }) => {
    await page.goto('/no-such-page');
    await expect(page.getByText(/الصفحة غير موجودة|Page not found/)).toBeVisible();
    await expect(page.getByRole('link', { name: /الرئيسية|Home/ })).toBeVisible();
  });
});

test.describe('API guard rails', () => {
  test('health endpoint answers', async ({ request }) => {
    const res = await request.get('/api/health');
    expect(res.status()).toBe(200);
    expect((await res.json()).status).toBe('ok');
  });

  test('AI chat refuses requests without a sign-in token', async ({ request }) => {
    const res = await request.post('/api/ai/chat', { data: { message: 'test' } });
    expect(res.status()).toBe(401);
  });
});
