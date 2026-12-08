import { expect, test, type Page } from '@playwright/test';
async function login(page: Page, role: string, route: string) {
  await page.goto('/login');
  await page.getByLabel('Demo role').selectOption(role);
  await page.getByRole('button', { name: 'Use demo credentials' }).click();
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page).toHaveURL(route);
}
test('administrator assigns doctor to another department and patient can select doctor there', async ({
  page,
}) => {
  await login(page, 'HOSPITAL_ADMIN', '/admin');
  await page.goto('/admin/staff');
  await page.getByLabel('Doctor to assign').selectOption('demo-doctor');
  await page.getByRole('checkbox', { name: 'Cardiology', exact: true }).check();
  await page.getByRole('button', { name: 'Save doctor departments' }).click();
  await expect(page.getByText('Doctor departments saved.', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Sign out' }).click();
  await login(page, 'PATIENT', '/patient');
  await page.goto('/patient/appointments');
  await page.getByLabel('Department', { exact: true }).selectOption('demo-hospital-01-dept-2');
  await expect(
    page.getByLabel('Doctor', { exact: true }).locator('option[value="demo-doctor"]'),
  ).toHaveCount(1);
});
test('junior technician cannot approve a submitted laboratory report', async ({ page }) => {
  await login(page, 'DOCTOR', '/doctor');
  await page.goto('/doctor/records');
  await page.getByLabel('Encounter visit').selectOption('demo-appointment-1-1');
  await page.getByLabel('Chief complaint').fill('Fictional approval test');
  await page.getByRole('button', { name: 'Save encounter', exact: true }).click();
  await expect(page.getByText('Encounter appended.', { exact: true })).toBeVisible();
  await page.goto('/doctor/laboratory');
  await page.getByLabel('Laboratory encounter').selectOption({ index: 1 });
  await page.getByLabel('Order type').selectOption('LAB');
  await page.getByLabel('Test names (comma separated)').fill('Demo permission test');
  await page.getByRole('button', { name: 'Create lab order' }).click();
  await expect(page.getByText('Lab order created.', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Sign out' }).click();
  await page.goto('/login');
  await page.getByLabel('Email address').fill('junior.lab@medcore.example');
  await page.getByLabel('Password', { exact: true }).fill('MedCoreDemo@2026');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page).toHaveURL('/laboratory');
  await page.goto('/laboratory/laboratory');
  await page.getByRole('button', { name: 'Collect sample' }).click();
  await page.getByLabel('Result value').fill('2');
  await page.getByLabel('Unit', { exact: true }).fill('demo');
  await page.getByLabel('Reference lower').fill('0');
  await page.getByLabel('Reference upper').fill('3');
  await page.getByRole('button', { name: 'Save results' }).click();
  await expect(
    page.getByText('Awaiting senior laboratory approval.', { exact: true }),
  ).toBeVisible();
  await expect(page.getByRole('button', { name: 'Approve report' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Sign out' }).click();
  await login(page, 'LAB_TECHNICIAN', '/laboratory');
  await page.goto('/laboratory/laboratory');
  await page.getByRole('button', { name: 'Approve report' }).click();
  await expect(page.getByText('Report approved.', { exact: true })).toBeVisible();
});
