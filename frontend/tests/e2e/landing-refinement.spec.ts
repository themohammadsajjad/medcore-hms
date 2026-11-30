import { expect, test } from '@playwright/test';

test('desktop navigation follows the current landing section', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const nav = page.getByRole('navigation', { name: 'Main navigation' });
  await expect(nav.getByRole('link', { name: 'Platform' })).toHaveAttribute(
    'aria-current',
    'location',
  );
  await nav.getByRole('link', { name: 'Modules' }).click();
  await expect(nav.getByRole('link', { name: 'Modules' })).toHaveAttribute(
    'aria-current',
    'location',
  );
  await nav.getByRole('link', { name: 'Care journey' }).click();
  await expect(nav.getByRole('link', { name: 'Care journey' })).toHaveAttribute(
    'aria-current',
    'location',
  );
  await nav.getByRole('link', { name: 'Workspaces' }).click();
  await expect(nav.getByRole('link', { name: 'Workspaces' })).toHaveAttribute(
    'aria-current',
    'location',
  );
});

test('patient journey exposes all four ordered stages with reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const stages = page.getByRole('list', { name: 'Patient care stages' });
  await expect(stages).toBeVisible();
  await expect(stages.getByRole('heading')).toHaveText([
    'Register',
    'Consult',
    'Coordinate',
    'Complete',
  ]);
  await expect(stages.getByRole('listitem')).toHaveCount(4);
  for (const title of ['Register', 'Consult', 'Coordinate', 'Complete']) {
    await expect(stages.getByRole('heading', { name: title, exact: true })).toBeVisible();
  }
});

test('tablet layout and role preview stay within the viewport', async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.getByLabel('Preview a workspace').selectOption('ACCOUNTANT');
  const workspace = page.locator('#workspaces');
  await expect(workspace.getByRole('heading', { name: 'Accountant workspace' })).toBeVisible();
  await expect(workspace.getByText('Financial reports', { exact: true })).toBeVisible();
  await expect(
    workspace.getByRole('link', { name: 'Enter Accountant dashboard preview' }),
  ).toHaveAttribute('href', '/workspace-preview/ACCOUNTANT');
  expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(
    false,
  );
});
