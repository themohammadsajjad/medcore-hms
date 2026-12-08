import { expect, test } from '@playwright/test';

const workspaces = [
  ['SUPER_ADMIN', 'Super Admin', '/super-admin'],
  ['HOSPITAL_ADMIN', 'Hospital Admin', '/admin'],
  ['DOCTOR', 'Doctor', '/doctor'],
  ['NURSE', 'Nurse', '/nurse'],
  ['RECEPTIONIST', 'Receptionist', '/reception'],
  ['LAB_TECHNICIAN', 'Lab Technician', '/laboratory'],
  ['PHARMACIST', 'Pharmacist', '/pharmacy'],
  ['ACCOUNTANT', 'Accountant', '/accounts'],
  ['PATIENT', 'Patient', '/patient'],
] as const;

for (const [role, name, route] of workspaces) {
  test(`${name} has keyboard navigation and a focusable main landmark`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/login');
    await expect(page.getByLabel('Demo role')).toBeEnabled();
    await page.getByLabel('Demo role').selectOption(role);
    await page.getByRole('button', { name: 'Use demo credentials' }).click();
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await expect(page).toHaveURL(route);
    await page.reload();
    const main = page.getByRole('main');
    await expect(main).toHaveCount(1);
    await expect(
      main.getByRole('heading', { level: 1, name: `${name} dashboard`, exact: true }),
    ).toBeVisible();
    const nav = page.getByRole('navigation', { name: 'Workspace navigation', exact: true });
    await expect(nav.getByRole('link', { name: 'Overview', exact: true })).toHaveAttribute(
      'aria-current',
      'page',
    );
    await page.keyboard.press('Tab');
    await expect(page.getByRole('link', { name: 'Skip to dashboard content' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(main).toBeFocused();
  });
}
