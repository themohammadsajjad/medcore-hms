import { expect, test, type Page } from '@playwright/test';
async function login(page: Page, role: string, route: string) {
  await page.goto('/login');
  await expect(page.getByLabel('Demo role')).toBeEnabled();
  await page.getByLabel('Demo role').selectOption(role);
  await page.getByRole('button', { name: 'Use demo credentials' }).click();
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page).toHaveURL(route);
}
test('hospital admin allocates a bed and sees real department occupancy', async ({ page }) => {
  await login(page, 'HOSPITAL_ADMIN', '/admin');
  await page.goto('/admin/wards');
  await page.getByLabel('Bed to allocate').selectOption('demo-hospital-01-bed-1');
  await page.getByLabel('Assigned department').selectOption('demo-hospital-01-dept-1');
  await page.getByRole('button', { name: 'Save configuration' }).click();
  await expect(page.getByText('Demo configuration saved.', { exact: true })).toBeVisible();
  await page.goto('/admin/analytics');
  await expect(page.getByRole('heading', { name: 'Department occupancy heat map' })).toBeVisible();
  await expect(page.getByText('1/1 occupied', { exact: true })).toBeVisible();
});
test('reception has a sample queue and search category filtering', async ({ page }) => {
  await login(page, 'RECEPTIONIST', '/reception');
  await page.getByLabel('Search workspace').fill('Demo Doctor');
  await expect(page.getByRole('link', { name: 'Demo Doctor 1', exact: true })).toBeVisible();
  await page.getByLabel('Search category').selectOption('patients');
  await expect(
    page.getByText('No matching records in your workspace.', { exact: true }),
  ).toBeVisible();
  await page.goto('/reception/laboratory');
  await expect(page.getByRole('heading', { name: 'Sample collection queue' })).toBeVisible();
  await expect(page.getByText('No samples awaiting collection.', { exact: true })).toBeVisible();
});
