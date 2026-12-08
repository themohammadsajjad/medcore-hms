import { expect, test, type Page } from '@playwright/test';
async function login(page: Page, email: string) {
  await page.goto('/login');
  await page.getByLabel('Email address').fill(email);
  await page.getByLabel('Password', { exact: true }).fill('MedCoreDemo@2026');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page).toHaveURL('/reception');
}
test('reception directory stays isolated when switching between hospitals', async ({ page }) => {
  await login(page, 'receptionist@medcore.example');
  await page.goto('/reception/patients');
  await expect(page.getByRole('cell', { name: 'Fictional Patient 01', exact: true })).toBeVisible();
  await page.getByLabel('Search records').fill('Fictional Patient 16');
  await expect(page.getByText('No matching records.')).toBeVisible();
  await page.getByRole('button', { name: 'Sign out' }).click();
  await login(page, 'hillview.receptionist@medcore.example');
  await page.goto('/reception/patients');
  await expect(page.getByRole('cell', { name: 'Fictional Patient 16', exact: true })).toBeVisible();
  await page.getByLabel('Search records').fill('Fictional Patient 01');
  await expect(page.getByText('No matching records.')).toBeVisible();
});
test('second hospital booking cannot select first hospital doctors or patients', async ({
  page,
}) => {
  await login(page, 'hillview.receptionist@medcore.example');
  await page.goto('/reception/appointments');
  const doctors = page.getByLabel('Doctor', { exact: true });
  await expect(doctors.locator('option[value="demo-doctor-5"]')).toHaveCount(1);
  await expect(doctors.locator('option[value="demo-doctor"]')).toHaveCount(0);
  const patients = page.getByLabel('Patient', { exact: true });
  await expect(patients.locator('option[value="demo-patient-16"]')).toHaveCount(1);
  await expect(patients.locator('option[value="demo-patient"]')).toHaveCount(0);
});
