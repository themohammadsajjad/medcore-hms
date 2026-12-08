import { test, expect } from '@playwright/test';
for (const width of [360, 768]) {
  test(`hospital admin overview and analytics fit ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/login');
    const role = page.getByLabel('Demo role');
    await expect(role).toBeEnabled();
    await role.selectOption('HOSPITAL_ADMIN');
    await page.getByRole('button', { name: 'Use demo credentials' }).click();
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await expect(
      page.getByRole('heading', { name: 'Hospital Admin dashboard', exact: true }),
    ).toBeVisible();
    await page.goto('/admin/analytics');
    await expect(
      page.getByRole('heading', { name: 'Operational analytics', exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole('heading', { name: 'Seven-day appointment volume', exact: true }),
    ).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true);
  });
}
