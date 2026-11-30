import { expect, test } from '@playwright/test';

test('homepage loads successfully', async ({ page }) => {
  const response = await page.goto('/');
  expect(response?.ok()).toBe(true);
  await expect(page.locator('body')).toBeVisible();
  await expect(page).toHaveTitle(/MedCore HMS/);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('The Future of');
  await expect(
    page.getByRole('img', { name: /Simulated ECG waveform with three heartbeat cycles/ }),
  ).toBeVisible();
});

test('module explorer displays the selected module', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Authentication', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Authentication', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Laboratory', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Laboratory', exact: true })).toBeVisible();
  await expect(page.getByText('Sample tracking', { exact: true })).toBeVisible();
});

test('all nine role previews are available', async ({ page }) => {
  await page.goto('/');
  const select = page.getByLabel('Preview a workspace');
  await expect(select.locator('option')).toHaveCount(9);
  await select.selectOption('PATIENT');
  await expect(page.getByRole('heading', { name: 'Patient workspace' })).toBeVisible();
});

test('mobile navigation works without horizontal overflow', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Open menu' }).click();
  const menu = page.getByRole('navigation', { name: 'Mobile navigation' });
  await expect(menu).toBeVisible();
  await menu.getByRole('link', { name: 'Modules' }).click();
  await expect(menu).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(
    false,
  );
});

test('clinical scene works with reduced motion enabled', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const card = page.getByRole('button', { name: /Lab workflow/ });
  await card.click();
  await expect(card).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText('Follow diagnostic orders from sample to report.')).toBeVisible();
});

test('workspace capabilities change with selected role', async ({ page }) => {
  await page.goto('/');
  const role = page.getByLabel('Preview a workspace');
  const workspace = page.locator('#workspaces');
  await role.selectOption('PHARMACIST');
  await expect(workspace.getByText('Medicine stock', { exact: true })).toBeVisible();
  await role.selectOption('PATIENT');
  await expect(workspace.getByText('Book appointment', { exact: true })).toBeVisible();
  await expect(workspace.getByText('Medicine stock', { exact: true })).toHaveCount(0);
});

// Check the real image elements, not just their surrounding layout.
test('both remaining editorial artworks load successfully', async ({ page }) => {
  await page.goto('/');
  for (const name of ['blood-cells', 'dna-helix']) {
    const image = page.locator(`img[src*="${name}.webp"]`);
    await expect(image).toHaveCount(1);
    await image.scrollIntoViewIfNeeded();
    await expect
      .poll(() => image.evaluate((element: HTMLImageElement) => element.naturalWidth))
      .toBeGreaterThan(0);
  }
});

test('small mobile viewport has no horizontal overflow', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(
    false,
  );
});

test('ECG sweep moves and can be paused and resumed', async ({ page }) => {
  await page.goto('/');
  const sweep = page.getByTestId('ecg-sweep');
  const initial = await sweep.getAttribute('width');
  await expect.poll(() => sweep.getAttribute('width')).not.toBe(initial);
  await page.getByRole('button', { name: 'Pause pulse' }).click();
  await expect(page.getByRole('button', { name: 'Resume pulse' })).toBeVisible();
  await expect
    .poll(async () => {
      const before = await sweep.getAttribute('width');
      await new Promise((resolve) => setTimeout(resolve, 120));
      return (await sweep.getAttribute('width')) === before;
    })
    .toBe(true);
  const frozen = await sweep.getAttribute('width');
  await page.getByRole('button', { name: 'Resume pulse' }).click();
  await expect.poll(() => sweep.getAttribute('width')).not.toBe(frozen);
});

test('reduced motion shows a static complete ECG trace', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.getByTestId('ecg-sweep')).toHaveAttribute('width', '600');
  await expect(page.getByText('Reduced motion · Static signal')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Pause pulse' })).toHaveCount(0);
});

test('each role has a working dashboard preview link and relevant details', async ({ page }) => {
  const roles = [
    ['SUPER_ADMIN', 'Super Admin'],
    ['HOSPITAL_ADMIN', 'Hospital Admin'],
    ['DOCTOR', 'Doctor'],
    ['NURSE', 'Nurse'],
    ['RECEPTIONIST', 'Receptionist'],
    ['LAB_TECHNICIAN', 'Lab Technician'],
    ['PHARMACIST', 'Pharmacist'],
    ['ACCOUNTANT', 'Accountant'],
    ['PATIENT', 'Patient'],
  ];
  await page.goto('/');
  const workspace = page.locator('#workspaces');
  await expect(workspace.locator('img[src*="lungs.webp"]')).toHaveCount(0);
  await expect(workspace.getByText('Care pathway illustration')).toHaveCount(0);
  for (const [role, name] of roles) {
    await page.getByLabel('Preview a workspace').selectOption(role);
    await expect(workspace.getByText('What you can do')).toBeVisible();
    await expect(workspace.getByText('How it helps')).toBeVisible();
    const link = workspace.getByRole('link', { name: `Enter ${name} dashboard preview` });
    await expect(link).toHaveAttribute('href', `/workspace-preview/${role}`);
  }
  await workspace.getByRole('link', { name: 'Enter Patient dashboard preview' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Patient dashboard preview');
  await expect(page.getByText('Book appointment', { exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Back to workspaces' }).click();
  await expect(page.locator('#workspaces')).toBeVisible();
});

test('unknown workspace role returns not found', async ({ page }) => {
  const response = await page.goto('/workspace-preview/UNKNOWN');
  expect(response?.status()).toBe(404);
});
