import { test as setup, expect } from '@playwright/test';

// Signs in once with a dedicated test account and saves the session for the `app` project.
// .auth/ is git-ignored; never commit it.
setup('sign in as the test account', async ({ page }) => {
  await page.goto('/');
  // «لدي حساب» opens the sign-in window in login mode.
  await page.getByRole('button', { name: /^لدي حساب/ }).first().click();

  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();

  await dialog.locator('#email-field').fill(process.env.TEST_USER_EMAIL!);
  await dialog.locator('#password-field').fill(process.env.TEST_USER_PASSWORD!);
  await dialog.locator('button[type="submit"]').click();

  await expect(page).toHaveURL(/\/dashboard/, { timeout: 30_000 });
  await page.context().storageState({ path: '.auth/user.json' });
});
