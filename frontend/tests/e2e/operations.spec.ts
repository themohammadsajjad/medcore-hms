import { expect, test, type Page } from '@playwright/test';
async function login(page: Page, role: string, route: string) {
  await page.goto('/login');
  await page.getByLabel('Demo role').selectOption(role);
  await page.getByRole('button', { name: 'Use demo credentials' }).click();
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page).toHaveURL(route);
}
test('accountant shares one visit invoice and patient completes simulated payment', async ({
  page,
}) => {
  await login(page, 'ACCOUNTANT', '/accounts');
  await page.goto('/accounts/billing');
  await page.getByLabel('Completed visit').selectOption('demo-appointment-1-1');
  await page.getByRole('button', { name: 'Create draft invoice' }).click();
  await expect(page.getByText('Draft invoice created.', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Finalize invoice' }).click();
  await page.getByRole('button', { name: 'Share with patient' }).click();
  await expect(
    page.getByText('Invoice shared with patient portal.', { exact: true }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Sign out' }).click();
  await login(page, 'PATIENT', '/patient');
  await page.goto('/patient/payments');
  await page.getByLabel('Demo payment method').selectOption('UPI');
  await page.getByLabel('Simulation outcome').selectOption('failure');
  await page.getByRole('button', { name: 'Pay demo invoice' }).click();
  await expect(
    page.getByRole('alert').filter({ hasText: 'Simulated payment declined' }),
  ).toContainText('Simulated payment declined');
  await page.getByLabel('Simulation outcome').selectOption('success');
  await page.getByRole('button', { name: 'Pay demo invoice' }).click();
  await expect(
    page.getByText('Demo payment recorded. No real money charged.', { exact: true }),
  ).toBeVisible();
  await expect(page.getByRole('button', { name: 'Print / save receipt PDF' })).toBeVisible();
});
test('pharmacist filters quarantined batches', async ({ page }) => {
  await login(page, 'PHARMACIST', '/pharmacy');
  await page.goto('/pharmacy/inventory');
  await page.getByLabel('Stock status').selectOption('QUARANTINED');
  await expect(page.getByText('Demo Medicine D · D4-1', { exact: true })).toBeVisible();
  await expect(page.getByText('Demo Medicine A · D1-1', { exact: true })).toHaveCount(0);
});
