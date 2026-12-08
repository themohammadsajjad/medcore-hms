import { expect, test, type Page } from '@playwright/test';
async function login(page: Page, role: string, route: string) {
  await page.goto('/login');
  await page.getByLabel('Demo role').selectOption(role);
  await page.getByRole('button', { name: 'Use demo credentials' }).click();
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page).toHaveURL(route);
}
test('recorded room services update the existing draft without a second invoice', async ({
  page,
}) => {
  await login(page, 'ACCOUNTANT', '/accounts');
  await page.goto('/accounts/billing');
  await page.getByLabel('Completed visit').selectOption('demo-appointment-1-1');
  await page.getByRole('button', { name: 'Create draft invoice' }).click();
  await expect(page.getByText('Draft invoice created.', { exact: true })).toBeVisible();
  await page.getByLabel('Service visit').selectOption('demo-appointment-1-1');
  await page.getByLabel('Service category').selectOption('ROOM');
  await page.getByLabel('Verified room days').fill('2');
  await page.getByRole('button', { name: 'Record service', exact: true }).click();
  await expect(page.getByText('Visit service recorded.', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Refresh draft' }).click();
  await expect(page.getByText('Total: ₹3,500.00', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Finalize invoice' }).click();
  await expect(page.getByRole('button', { name: 'Refresh draft' })).toHaveCount(0);
});
test('administrator sees patient growth with an explicit zero baseline', async ({ page }) => {
  await login(page, 'HOSPITAL_ADMIN', '/admin');
  await expect(page.getByRole('heading', { name: '30-day patient visit growth' })).toBeVisible();
  await expect(
    page.getByText('Growth unavailable: no patients in the previous period.'),
  ).toBeVisible();
});
