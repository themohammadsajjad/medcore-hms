import { expect, test, type Page } from '@playwright/test';
async function signIn(page: Page, role: string, route: string) {
  await page.goto('/login');
  await page.getByLabel('Demo role').selectOption(role);
  await page.getByRole('button', { name: 'Use demo credentials' }).click();
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page).toHaveURL(route);
}
test('admin adds department and finds it after refresh', async ({ page }) => {
  await signIn(page, 'HOSPITAL_ADMIN', '/admin');
  await page.goto('/admin/departments');
  await page.getByLabel('Department name').fill('Neurology');
  await page.getByRole('button', { name: 'Save record' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Demo record saved.' })).toBeVisible();
  await page.reload();
  await page.getByLabel('Search records').fill('Neurology');
  await expect(page.getByRole('cell', { name: 'Neurology', exact: true })).toBeVisible();
});
test('receptionist adds a fictional patient and search filters it', async ({ page }) => {
  await signIn(page, 'RECEPTIONIST', '/reception');
  await page.goto('/reception/patients');
  await page.getByLabel('Patient name').fill('Fictional New Patient');
  await page.getByLabel('Fictional email').fill('newpatient@medcore.example');
  await page.getByRole('button', { name: 'Save record' }).click();
  await page.getByLabel('Search records').fill('Fictional New Patient');
  await expect(
    page.getByRole('cell', { name: 'Fictional New Patient', exact: true }),
  ).toBeVisible();
  await expect(page.getByRole('cell', { name: 'Fictional Patient 16', exact: true })).toHaveCount(
    0,
  );
});
test('platform administrator onboards a pending fictional hospital', async ({ page }) => {
  await signIn(page, 'SUPER_ADMIN', '/super-admin');
  await page.goto('/super-admin/hospitals');
  await page.getByLabel('Hospital name').fill('MedCore New Demo');
  await page.getByRole('button', { name: 'Save record' }).click();
  await expect(page.getByRole('row').filter({ hasText: 'MedCore New Demo' })).toContainText(
    'PENDING',
  );
});
