import { expect, test, type Page } from '@playwright/test';
async function login(page: Page, role: string, route: string) {
  await page.goto('/login');
  await page.getByLabel('Demo role').selectOption(role);
  await page.getByRole('button', { name: 'Use demo credentials' }).click();
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page).toHaveURL(route);
}
test('hospital admin sees operational analytics and own doctors in search', async ({ page }) => {
  await login(page, 'HOSPITAL_ADMIN', '/admin');
  await expect(
    page.getByRole('heading', { name: 'Operational summary', exact: true }),
  ).toBeVisible();
  await page.getByLabel('Search workspace').fill('Demo Doctor');
  await expect(page.getByRole('link', { name: 'Demo Doctor 1', exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Demo Doctor 5', exact: true })).toHaveCount(0);
  await page.goto('/admin/analytics');
  await expect(
    page.getByRole('heading', { name: 'Seven-day appointment volume', exact: true }),
  ).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Ward occupancy', exact: true })).toBeVisible();
});
test('patient search excludes other patient records', async ({ page }) => {
  await login(page, 'PATIENT', '/patient');
  await page.getByLabel('Search workspace').fill('Fictional Patient');
  await expect(
    page.getByText('No matching records in your workspace.', { exact: true }),
  ).toBeVisible();
  await page.getByLabel('Search workspace').fill('Demo Doctor');
  await expect(page.getByRole('link', { name: 'Demo Doctor 1', exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Demo Doctor 5', exact: true })).toHaveCount(0);
});
test('shared invoice notification follows patient and stays read after reload', async ({
  page,
}) => {
  await login(page, 'ACCOUNTANT', '/accounts');
  await page.goto('/accounts/billing');
  await page.getByLabel('Completed visit').selectOption('demo-appointment-1-1');
  await page.getByRole('button', { name: 'Create draft invoice' }).click();
  await page.getByRole('button', { name: 'Finalize invoice' }).click();
  await page.getByRole('button', { name: 'Share with patient' }).click();
  await expect(
    page.getByText('Invoice shared with patient portal.', { exact: true }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Sign out' }).click();
  await login(page, 'PATIENT', '/patient');
  await page.goto('/patient/notifications');
  await expect(page.getByText('Invoice generated', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Mark all as read' }).click();
  await expect(page.getByRole('button', { name: 'Mark all as read' })).toBeDisabled();
  await page.reload();
  await expect(page.getByText('Invoice generated', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Mark all as read' })).toBeDisabled();
});
