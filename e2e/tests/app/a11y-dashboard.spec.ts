import { test, expect } from '@playwright/test';
import { checkAccessibility } from '../../helpers/a11y';

// Every sidebar tab is scanned in its opened state, not just the default dashboard.
// Tab names are the sidebar buttons' accessible names (their title attribute).
const TABS = [
  'الرئيسية',
  'طالباتي',
  'حلقاتي القرآنية',
  'التقارير التحليلية',
  'المصحف والتسميع',
  'المتشابهات القرآنية',
  'الخرائط الذهنية',
];

test.describe('Accessibility: dashboard tabs', () => {
  for (const tab of TABS) {
    test(`"${tab}" tab has no WCAG 2.2 AA violations`, async ({ page, baseURL }, testInfo) => {
      const expectedURL = new URL('/dashboard', baseURL).href;
      await page.goto(expectedURL);
      const button = page.getByRole('button', { name: tab, exact: true });
      await button.click();
      await checkAccessibility(page, testInfo, {
        expectedURL,
        ready: async () => {
          await expect(button).toHaveAttribute('aria-current', 'page');
          await expect(page.getByRole('main').getByRole('heading').first()).toBeVisible();
        },
      });
    });
  }

  // QA 2026-11-29 F2: the profile window has no dialog role, no name on its close button,
  // and focus stays on the page behind it.
  test('profile window behaves as a dialog', async ({ page, baseURL }, testInfo) => {
    const expectedURL = new URL('/dashboard', baseURL).href;
    await page.goto(expectedURL);
    const trigger = page.getByRole('button', { name: 'الملف الشخصي' }).first();
    await trigger.click();

    const dialog = page.getByRole('dialog');
    await checkAccessibility(page, testInfo, {
      expectedURL,
      ready: async () => {
        await expect(dialog).toBeVisible();
        await expect(dialog).toHaveAttribute('aria-modal', 'true');
      },
    });
    await expect(dialog.locator(':focus')).toHaveCount(1);
    await expect(dialog.getByRole('button', { name: /إغلاق|Close/ }).first()).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  // QA 2026-11-29 F4: the notifications button and the page-number box remove the focus outline.
  test('keyboard focus is visible on the header and Mushaf controls', async ({ page }) => {
    await page.goto('/dashboard');
    const targets = [
      page.getByRole('button', { name: 'فتح مركز الإشعارات' }),
    ];
    await page.getByRole('button', { name: 'المصحف والتسميع' }).click();
    targets.push(page.getByRole('spinbutton'));

    for (const target of targets) {
      await target.focus();
      const outline = await target.evaluate((el) => {
        const s = getComputedStyle(el);
        return { style: s.outlineStyle, width: parseFloat(s.outlineWidth), shadow: s.boxShadow };
      });
      const visible = (outline.style !== 'none' && outline.width >= 2) || outline.shadow !== 'none';
      expect(visible, `no visible focus indicator: ${JSON.stringify(outline)}`).toBe(true);
    }
  });
});
