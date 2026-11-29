import { test, expect } from '@playwright/test';
import { checkAccessibility } from '../../helpers/a11y';

test.describe('Accessibility: public pages', () => {
  test('landing page has no WCAG 2.2 AA violations', async ({ page, baseURL }, testInfo) => {
    const expectedURL = new URL('/', baseURL).href;
    await page.goto(expectedURL);
    await checkAccessibility(page, testInfo, {
      expectedURL,
      ready: async () => {
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      },
    });
  });

  test('sign-in dialog is accessible when open, and Escape returns focus', async ({ page, baseURL }, testInfo) => {
    const expectedURL = new URL('/', baseURL).href;
    await page.goto(expectedURL);
    const trigger = page.getByRole('button', { name: 'تسجيل الدخول' }).first();
    await trigger.click();

    const dialog = page.getByRole('dialog');
    await checkAccessibility(page, testInfo, {
      expectedURL,
      ready: async () => {
        await expect(dialog).toBeVisible();
        await expect(dialog).toHaveAttribute('aria-modal', 'true');
      },
    });

    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
  });
});
