import { test, expect } from '@playwright/test';

// BUG-010: inside the Capacitor app, relative /api/... requests must reach the deployed server.
test('native app: /api requests go to the deployed server', async ({ page }) => {
  // Capacitor treats the page as Android when its native bridge object exists.
  await page.addInitScript(() => { (window as any).androidBridge = { postMessage() {} }; });
  const apiRequests: string[] = [];
  page.on('request', (r) => { if (r.url().includes('/api/')) apiRequests.push(r.url()); });
  await page.goto('/');
  expect(await page.evaluate(() => (window as any).Capacitor?.getPlatform?.())).toBe('android');
  await page.evaluate(() => fetch('/api/health').catch(() => null));
  await page.evaluate(() => fetch(new Request('/api/health?x=1')).catch(() => null));
  await expect.poll(() => apiRequests).toContain('https://al-mahfath.vercel.app/api/health');
  expect(apiRequests).toContain('https://al-mahfath.vercel.app/api/health?x=1');
  expect(apiRequests.filter((u) => !u.startsWith('https://al-mahfath.vercel.app'))).toEqual([]);
});

test('website: /api requests stay on the same site', async ({ page, baseURL }) => {
  const apiRequests: string[] = [];
  page.on('request', (r) => { if (r.url().includes('/api/')) apiRequests.push(r.url()); });
  await page.goto('/');
  await page.evaluate(() => fetch('/api/health'));
  expect(apiRequests).toContain(new URL('/api/health', baseURL).href);
});
