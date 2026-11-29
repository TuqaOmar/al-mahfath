import { test, expect, type Page } from '@playwright/test';

// Mushaf "ص: __ / 604" jump box in QuranInteractiveView.jsx.
const openMushaf = async (page: Page) => {
  await page.goto('/dashboard');
  await page.getByRole('button', { name: 'المصحف والتسميع' }).click();
  const box = page.getByRole('spinbutton');
  await expect(box).toBeVisible();
  return box;
};
const jumpTo = async (page: Page, value: string) => {
  const box = page.getByRole('spinbutton');
  await box.fill('');
  await box.pressSequentially(value);
  await box.press('Enter');
};
const nextButton = (page: Page) => page.getByRole('button', { name: /الصفحة التالية/ });

test.describe('Mushaf page jump', () => {
  test('last page (604) opens and disables "next"', async ({ page }) => {
    await openMushaf(page);
    await jumpTo(page, '604');
    await expect(nextButton(page)).toBeDisabled();
    await expect(page.getByRole('button', { name: /الصفحة السابقة \(ص 603\)/ })).toBeEnabled();
  });

  // QA 2026-11-29 F5: out-of-range values are ignored silently and stay in the box.
  for (const bad of ['0', '605']) {
    test(`out-of-range page ${bad} is explained and the box resets`, async ({ page }) => {
      const box = await openMushaf(page);
      await jumpTo(page, bad);
      await expect(page.getByText(/من 1 إلى 604|1.?-.?604/)).toBeVisible();
      await expect(box).toHaveValue('1');
    });
  }

  // QA 2026-11-29 F6: type="number" drops Arabic-Indic digits (٥٠), so the box empties and nothing happens.
  test('Arabic-Indic digits jump to the page', async ({ page }) => {
    await openMushaf(page);
    await jumpTo(page, '٥٠');
    await expect(page.getByRole('button', { name: /الصفحة السابقة \(ص 49\)/ })).toBeVisible();
  });
});
