import { expect, test, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
const pdf = Buffer.from(
  'JVBERi0xLjQKMSAwIG9iago8PCAvVHlwZSAvQ2F0YWxvZyAvUGFnZXMgMiAwIFIgPj4KZW5kb2JqCjIgMCBvYmoKPDwgL1R5cGUgL1BhZ2VzIC9LaWRzIFszIDAgUl0gL0NvdW50IDEgPj4KZW5kb2JqCjMgMCBvYmoKPDwgL1R5cGUgL1BhZ2UgL1BhcmVudCAyIDAgUiAvTWVkaWFCb3ggWzAgMCA2MTIgNzkyXSAvUmVzb3VyY2VzIDw8IC9Gb250IDw8IC9GMSA0IDAgUiA+PiA+PiAvQ29udGVudHMgNSAwIFIgPj4KZW5kb2JqCjQgMCBvYmoKPDwgL1R5cGUgL0ZvbnQgL1N1YnR5cGUgL1R5cGUxIC9CYXNlRm9udCAvSGVsdmV0aWNhID4+CmVuZG9iago1IDAgb2JqCjw8IC9MZW5ndGggNjAgPj4Kc3RyZWFtCkJUIC9GMSAxOCBUZiA1MCA3NDAgVGQgKEZpY3Rpb25hbCBNZWRDb3JlIHRlc3QgcmVwb3J0KSBUaiBFVAplbmRzdHJlYW0KZW5kb2JqCnhyZWYKMCA2CjAwMDAwMDAwMDAgNjU1MzUgZiAKMDAwMDAwMDAwOSAwMDAwMCBuIAowMDAwMDAwMDU4IDAwMDAwIG4gCjAwMDAwMDAxMTUgMDAwMDAgbiAKMDAwMDAwMDI0MSAwMDAwMCBuIAowMDAwMDAwMzExIDAwMDAwIG4gCnRyYWlsZXIKPDwgL1NpemUgNiAvUm9vdCAxIDAgUiA+PgpzdGFydHhyZWYKNDIxCiUlRU9GCg==',
  'base64',
);
async function login(page: Page, role: string, route: string) {
  await page.goto('/login');
  await page.getByLabel('Demo role').selectOption(role);
  await page.getByRole('button', { name: 'Use demo credentials' }).click();
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page).toHaveURL(route);
}
async function encounter(page: Page) {
  await login(page, 'DOCTOR', '/doctor');
  await page.goto('/doctor/records');
  await page.getByLabel('Encounter visit').selectOption('demo-appointment-1-1');
  await page.getByLabel('Chief complaint').fill('Fictional family history encounter');
  await page.getByRole('checkbox', { name: 'Diabetes', exact: true }).check();
  await page.getByRole('button', { name: 'Save encounter', exact: true }).click();
  await expect(page.getByText('Encounter appended.', { exact: true })).toBeVisible();
  await expect(
    page
      .getByText('Reported family history flags', { exact: true })
      .locator('..')
      .getByText('Diabetes', { exact: true }),
  ).toBeVisible();
}
test('PDF-only report is approved and downloadable by its patient', async ({ page }) => {
  await encounter(page);
  await page.goto('/doctor/laboratory');
  await page.getByLabel('Laboratory encounter').selectOption({ index: 1 });
  await page.getByLabel('Order type').selectOption('LAB');
  await page.getByLabel('Test names (comma separated)').fill('Fictional PDF test');
  await page.getByRole('button', { name: 'Create lab order' }).click();
  await expect(page.getByText('Lab order created.', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Sign out' }).click();
  await login(page, 'LAB_TECHNICIAN', '/laboratory');
  await page.goto('/laboratory/laboratory');
  await page.getByRole('button', { name: 'Collect sample' }).click();
  await page
    .getByLabel('PDF-only report', { exact: true })
    .setInputFiles({ name: 'fictional-only.pdf', mimeType: 'application/pdf', buffer: pdf });
  await page.getByRole('button', { name: 'Submit PDF-only report' }).click();
  await expect(page.getByText('Results saved for approval.', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Approve report' }).click();
  await expect(page.getByText('Report approved.', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Sign out' }).click();
  await login(page, 'PATIENT', '/patient');
  await page.goto('/patient/reports');
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'fictional-only.pdf' }).click();
  const report = await download;
  expect(report.suggestedFilename()).toBe('fictional-only.pdf');
  expect(await report.failure()).toBeNull();
  expect(await readFile(await report.path())).toEqual(pdf);
});
test('stored fictional signature appears in prescription preview', async ({ page }) => {
  await encounter(page);
  await page.goto('/doctor/prescriptions');
  await page.getByLabel('Prescription encounter').selectOption({ index: 1 });
  await page.locator('input[list="demo-medicines"]').fill('Demo Medicine A');
  await page.getByLabel('dosage', { exact: true }).fill('Demo only');
  await page.getByLabel('duration', { exact: true }).fill('Demo only');
  await page.getByLabel('Optional signature file (PNG/SVG)').setInputFiles({
    name: 'fictional.svg',
    mimeType: 'image/svg+xml',
    buffer: Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="40"><path d="M2 30 L30 5 L50 35 L100 8" fill="none" stroke="black"/></svg>',
    ),
  });
  await page.getByRole('button', { name: 'Issue prescription' }).click();
  await expect(page.getByText('Prescription issued.', { exact: true })).toBeVisible();
  const image = page.getByRole('img', { name: 'Fictional doctor signature' });
  await expect(image).toBeVisible();
  await expect
    .poll(() => image.evaluate((el) => (el instanceof HTMLImageElement ? el.naturalWidth : 0)))
    .toBeGreaterThan(0);
  await expect(page.getByRole('button', { name: 'Print / save prescription PDF' })).toBeEnabled();
});
