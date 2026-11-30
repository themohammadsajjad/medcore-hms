import { expect, test, type Page } from '@playwright/test';

const accounts = [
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

async function signIn(page: Page, role: string) {
  await page.goto('/login');
  const selector = page.getByLabel('Demo role');
  await expect(selector).toBeEnabled();
  await selector.selectOption(role);
  await expect(selector).toHaveValue(role);

  await page
    .getByRole('button', {
      name: 'Use demo credentials',
    })
    .click();

  await expect(page.getByLabel('Email address')).toHaveValue(
    role.toLowerCase().replaceAll('_', '.') + '@medcore.example',
  );

  await expect(page.getByLabel('Password', { exact: true })).toHaveValue('MedCoreDemo@2026');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
}

for (const [role, name, route] of accounts) {
  test(`${name} can sign in and access the correct dashboard`, async ({ page }) => {
    await signIn(page, role);
    await expect(page).toHaveURL(route);

    const heading = page.getByRole('heading', {
      name: `${name} dashboard`,
      exact: true,
    });

    await expect(heading).toBeVisible();

    await page.reload();
    await expect(heading).toBeVisible();

    await page.getByRole('button', { name: 'Sign out' }).click();
    await expect(page).toHaveURL('/login');

    expect(await page.evaluate(() => sessionStorage.getItem('medcore-demo-session'))).toBeNull();

    await page.goto(route);
    await expect(page).toHaveURL(`/login?role=${role}`);
  });
}

test('invalid credentials are rejected', async ({ page }) => {
  await page.goto('/login');

  await page.getByLabel('Email address').fill('doctor@medcore.example');
  await page.getByLabel('Password', { exact: true }).fill('WrongPassword123');

  await page.getByRole('button', { name: 'Sign in', exact: true }).click();

  await expect(page.locator('form').getByRole('alert')).toHaveText('Invalid email or password.');

  await expect(page).toHaveURL('/login');
});

test('signed-out users cannot access dashboard content', async ({ page }) => {
  await page.goto('/doctor');

  await expect(page).toHaveURL('/login?role=DOCTOR');

  await expect(page.getByRole('heading', { name: 'Doctor dashboard', exact: true })).toHaveCount(0);
});

test('patient account cannot enter the doctor workspace', async ({ page }) => {
  await signIn(page, 'PATIENT');
  await expect(page).toHaveURL('/patient');

  await page.goto('/doctor');

  await expect(page.getByRole('heading', { name: 'Access denied' })).toBeVisible();

  await page.getByRole('link', { name: 'Return to your dashboard' }).click();
  await expect(page).toHaveURL('/patient');
});

test('expired demo session requires a new login', async ({ page }) => {
  await signIn(page, 'DOCTOR');
  await expect(page).toHaveURL('/doctor');

  await page.evaluate(() => {
    sessionStorage.setItem(
      'medcore-demo-session',
      JSON.stringify({
        userId: 'demo-doctor',
        expiresAt: Date.now() - 1000,
      }),
    );
  });

  await page.reload();

  await expect(page).toHaveURL('/login?role=DOCTOR');
});

test('workspace preview connects to role-specific login', async ({ page }) => {
  await page.goto('/workspace-preview/ACCOUNTANT');

  await page.getByRole('link', { name: 'Sign in to Accountant workspace' }).click();

  await expect(page).toHaveURL('/login?role=ACCOUNTANT');

  await expect(page.getByLabel('Demo role')).toHaveValue('ACCOUNTANT');
});
