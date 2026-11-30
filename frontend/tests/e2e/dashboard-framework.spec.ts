import { expect, test, type Page } from '@playwright/test';
async function login(page: Page, role: string, route: string) {
  await page.goto('/login');
  await page.getByLabel('Demo role').selectOption(role);
  await page.getByRole('button', { name: 'Use demo credentials' }).click();
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page).toHaveURL(route);
}

test('doctor sidebar opens allowed module and can collapse and expand', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await login(page, 'DOCTOR', '/doctor');
  const nav = page.getByRole('navigation', { name: 'Workspace navigation', exact: true });
  await expect(nav.getByRole('link', { name: 'Availability', exact: true })).toBeVisible();
  await expect(nav.getByRole('link', { name: 'Insurance', exact: true })).toHaveCount(0);
  await nav.getByRole('link', { name: 'Appointments', exact: true }).click();
  await expect(page).toHaveURL('/doctor/appointments');
  await expect(page.getByRole('heading', { name: 'Appointments', exact: true })).toBeVisible();
  await expect(nav.getByRole('link', { name: 'Appointments', exact: true })).toHaveAttribute(
    'aria-current',
    'page',
  );
  await page.getByRole('button', { name: 'Collapse sidebar' }).click();
  await expect(page.getByRole('button', { name: 'Expand sidebar' })).toBeVisible();
  await page.getByRole('button', { name: 'Expand sidebar' }).click();
  await expect(page.getByRole('button', { name: 'Collapse sidebar' })).toBeVisible();
});

test('patient cannot open forbidden section by direct URL', async ({ page }) => {
  await login(page, 'PATIENT', '/patient');
  await page.goto('/patient/staff');
  await expect(page.getByRole('heading', { name: 'Access denied' })).toBeVisible();
  await page.goto('/doctor/records');
  await expect(page.getByRole('heading', { name: 'Access denied' })).toBeVisible();
});

test('profile and notification center display current account and empty state', async ({
  page,
}) => {
  await login(page, 'ACCOUNTANT', '/accounts');
  await page.getByRole('link', { name: 'Open my profile' }).click();
  await expect(page).toHaveURL('/accounts/profile');
  await expect(page.getByText('accountant@medcore.example', { exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Notifications (0 unread)', exact: true }).click();
  await expect(page).toHaveURL('/accounts/notifications');
  await expect(page.getByText('No notifications yet')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Mark all as read' })).toBeDisabled();
});

test('mobile workspace navigation fits 320px and closes after navigation', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await login(page, 'PATIENT', '/patient');
  await page.getByRole('button', { name: 'Open workspace menu' }).click();
  const nav = page.getByRole('navigation', { name: 'Mobile workspace navigation' });
  await expect(nav).toBeVisible();
  await expect(nav.getByRole('link', { name: 'My reports' })).toBeVisible();
  await expect(nav.getByRole('link', { name: 'Staff', exact: true })).toHaveCount(0);
  await nav.getByRole('link', { name: 'My reports' }).click();
  await expect(page).toHaveURL('/patient/reports');
  await expect(nav).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(
    false,
  );
});
