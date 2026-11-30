import { expect, test, type Page } from '@playwright/test';

async function registerPatient(page: Page) {
  await page.goto('/register');
  await page.getByLabel('Full name').fill('Recovery Patient');
  await page.getByLabel('Email address').fill('recovery@medcore.example');
  await page.getByLabel('Phone number').fill('0000000000');
  await page.getByLabel('Password', { exact: true }).fill('BeforeDemo123!');
  await page.getByLabel('Confirm password').fill('BeforeDemo123!');
  await page.getByRole('button', { name: 'Continue to verification' }).click();
  await page.getByLabel('Verification code').fill(await page.getByTestId('demo-otp').innerText());
  await page.getByRole('button', { name: 'Verify email', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Verify your phone.');
  await page.getByLabel('Verification code').fill(await page.getByTestId('demo-otp').innerText());
  await page.getByRole('button', { name: 'Verify phone and create account' }).click();
  await expect(page).toHaveURL('/login?role=PATIENT&registered=1');
}

test('registered patient can reset password and only the new password works', async ({ page }) => {
  await registerPatient(page);
  await page.getByRole('link', { name: 'Forgot password?' }).click();
  await expect(page).toHaveURL('/forgot-password');

  const email = page.getByLabel('Email address');
  await expect(email).toBeEnabled();
  await email.fill('recovery@medcore.example');
  await expect(email).toHaveValue('recovery@medcore.example');

  const requestButton = page.getByRole('button', {
    name: 'Request recovery code',
  });

  await expect(requestButton).toBeEnabled();
  await requestButton.click();

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Verify your recovery code.');
  const otp = (await page.getByTestId('verification-demo-otp').innerText()).trim();
  await page.getByLabel('Verification code').fill(otp === '111111' ? '222222' : '111111');
  await page.getByRole('button', { name: 'Verify code' }).click();
  await expect(page.locator('form').getByRole('alert')).toHaveText('Incorrect verification code.');
  await page.getByLabel('Verification code').fill(otp);
  await page.getByRole('button', { name: 'Verify code' }).click();
  await page.getByLabel('New password', { exact: true }).fill('AfterDemo123!');
  await page.getByLabel('Confirm new password').fill('MismatchDemo123!');
  await page.getByRole('button', { name: 'Reset password' }).click();
  await expect(page.getByText('Passwords do not match.')).toBeVisible();
  await page.getByLabel('Confirm new password').fill('AfterDemo123!');
  await page.getByRole('button', { name: 'Reset password' }).click();
  await page.getByRole('button', { name: 'Return to sign in' }).click();
  await page.getByLabel('Email address').fill('recovery@medcore.example');
  await page.getByLabel('Password', { exact: true }).fill('BeforeDemo123!');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.locator('form').getByRole('alert')).toHaveText('Invalid email or password.');
  await page.getByLabel('Password', { exact: true }).fill('AfterDemo123!');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page).toHaveURL('/patient');
});

test('optional demo MFA creates a session only after verification', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Demo role').selectOption('DOCTOR');
  await page.getByRole('button', { name: 'Use demo credentials' }).click();
  await page.getByLabel('Try additional verification (demo MFA)').check();
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Verify your sign-in.');
  expect(await page.evaluate(() => sessionStorage.getItem('medcore-demo-session'))).toBeNull();
  const otp = (await page.getByTestId('verification-demo-otp').innerText()).trim();
  await page.getByLabel('Verification code').fill(otp === '111111' ? '222222' : '111111');
  await page.getByRole('button', { name: 'Verify code' }).click();
  await expect(page.locator('form').getByRole('alert')).toHaveText('Incorrect verification code.');
  await page.getByLabel('Verification code').fill(otp);
  await page.getByRole('button', { name: 'Verify code' }).click();
  await expect(page).toHaveURL('/doctor');
});

test('cancelling demo MFA does not create a session', async ({ page }) => {
  await page.goto('/login');
  await page.getByRole('button', { name: 'Use demo credentials' }).click();
  await page.getByLabel('Try additional verification (demo MFA)').check();
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.getByRole('button', { name: 'Cancel verification' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Welcome back.');
  expect(await page.evaluate(() => sessionStorage.getItem('medcore-demo-session'))).toBeNull();
});
