import { expect, test, type Page } from '@playwright/test';
async function login(page: Page, role: string, route: string) {
  await page.goto('/login');
  await page.getByLabel('Demo role').selectOption(role);
  await page.getByRole('button', { name: 'Use demo credentials' }).click();
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page).toHaveURL(route);
}
function nextTuesday() {
  const d = new Date();
  d.setDate(d.getDate() + ((2 - d.getDay() + 7) % 7 || 7));
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
test('patient books own appointment, duplicate slot disappears, and cancellation releases it', async ({
  page,
}) => {
  await login(page, 'PATIENT', '/patient');
  await page.goto('/patient/appointments');
  await page.getByLabel('Doctor', { exact: true }).selectOption('demo-doctor');
  await page.getByLabel('Appointment date').fill(nextTuesday());
  await page.getByLabel('Available time').selectOption('09:00');
  await page.getByRole('button', { name: 'Book appointment' }).click();
  await expect(
    page.getByRole('status').filter({ hasText: 'Demo appointment booked' }),
  ).toBeVisible();
  await expect(page.getByLabel('Available time').locator('option[value="09:00"]')).toHaveCount(0);
  const row = page.getByRole('row').filter({ hasText: nextTuesday() });
  await expect(row).toContainText('PENDING');
  await row.getByRole('button', { name: 'CANCELLED', exact: true }).click();
  await expect(row).toContainText('CANCELLED');
  await expect(page.getByLabel('Available time').locator('option[value="09:00"]')).toHaveCount(1);
});
test('doctor can save weekly availability and reload', async ({ page }) => {
  await login(page, 'DOCTOR', '/doctor');
  await page.goto('/doctor/availability');
  const form = page
    .locator('form')
    .filter({ has: page.getByRole('heading', { name: 'Tuesday', exact: true }) });
  await form.getByLabel('Start', { exact: true }).fill('10:00');
  await form.getByLabel('End', { exact: true }).fill('11:00');
  await form.getByLabel('Slot length (minutes)').fill('20');
  await form.getByRole('button', { name: 'Save Tuesday' }).click();
  await expect(form.getByRole('status')).toHaveText('Schedule saved.');
  await page.reload();
  await expect(form.getByLabel('Slot length (minutes)')).toHaveValue('20');
});
