import { expect, test, type Page } from '@playwright/test';

async function fillRegistration(page: Page, email = 'new.patient@medcore.example') {
  await page.getByLabel('Full name').fill('Fictional Patient');
  await page.getByLabel('Email address').fill(email);
  await page.getByLabel('Phone number').fill('0000000000');
  await page.getByLabel('Password', { exact: true }).fill('LocalDemo123!');
  await page.getByLabel('Confirm password').fill('LocalDemo123!');
  await page.getByRole('button', { name: 'Continue to verification' }).click();
}

test('registered patient verifies email and phone and signs in', async ({ page }) => {
  await page.goto('/login');
  await page.getByRole('link', { name: 'Create patient account' }).click();
  await fillRegistration(page);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Verify your email.');
  const emailOtp = (await page.getByTestId('demo-otp').innerText()).trim();
  await page.getByLabel('Verification code').fill(emailOtp === '111111' ? '222222' : '111111');
  await page.getByRole('button', { name: 'Verify email', exact: true }).click();
  await expect(page.locator('form').getByRole('alert')).toHaveText('Incorrect verification code.');
  await page.getByLabel('Verification code').fill(emailOtp);
  await page.getByRole('button', { name: 'Verify email', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Verify your phone.');
  const phoneOtp = (await page.getByTestId('demo-otp').innerText()).trim();
  expect(phoneOtp).not.toBe(emailOtp);
  await page.getByLabel('Verification code').fill(phoneOtp);
  await page.getByRole('button', { name: 'Verify phone and create account' }).click();
  await expect(page).toHaveURL('/login?role=PATIENT&registered=1');
  await page.getByLabel('Email address').fill('new.patient@medcore.example');
  await page.getByLabel('Password', { exact: true }).fill('LocalDemo123!');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page).toHaveURL('/patient');
  await expect(page.getByRole('heading', { name: 'Patient dashboard', exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Patient dashboard', exact: true })).toBeVisible();
  await page.goto('/admin');
  await expect(page.getByRole('heading', { name: 'Access denied' })).toBeVisible();
});

test('registration rejects a reserved existing demo email', async ({ page }) => {
  await page.goto('/register');
  await fillRegistration(page, 'doctor@medcore.example');
  await expect(page.locator('form').getByRole('alert')).toHaveText(
    'This demo email already has an account.',
  );
  await expect(page.getByTestId('demo-otp')).toHaveCount(0);
});

test('registration rejects a real-domain email and mismatched passwords', async ({ page }) => {
  await page.goto('/register');
  await page.getByLabel('Full name').fill('Fictional Patient');
  await page.getByLabel('Email address').fill('example@gmail.com');
  await page.getByLabel('Phone number').fill('0000000000');
  await page.getByLabel('Password', { exact: true }).fill('LocalDemo123!');
  await page.getByLabel('Confirm password').fill('DifferentDemo123!');
  await page.getByRole('button', { name: 'Continue to verification' }).click();
  await expect(page.getByText('Use a fictional .example email address.')).toBeVisible();
  await expect(page.getByText('Passwords do not match.')).toBeVisible();
  await expect(page.getByTestId('demo-otp')).toHaveCount(0);
});
