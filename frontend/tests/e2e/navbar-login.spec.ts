import { expect, test } from '@playwright/test';

test('desktop navbar provides direct login access', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');

  const login = page.locator('header').getByRole('link', {
    name: 'Login',
    exact: true,
  });

  await expect(login).toBeVisible();
  await login.click();
  await expect(page).toHaveURL('/login');
});

test('mobile navbar provides direct login access', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto('/');

  const login = page.locator('header').getByRole('link', {
    name: 'Login',
    exact: true,
  });

  await expect(login).toBeVisible();

  expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(
    false,
  );

  await login.click();
  await expect(page).toHaveURL('/login');
});
