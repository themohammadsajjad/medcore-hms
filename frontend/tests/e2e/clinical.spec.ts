import { expect, test, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
const reportPdf = Buffer.from(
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
test('doctor appends encounter and creates lab order, technician approves and patient sees report', async ({
  page,
}) => {
  await login(page, 'DOCTOR', '/doctor');
  await page.goto('/doctor/records');
  await page.getByLabel('Encounter visit').selectOption('demo-appointment-1-1');
  await page.getByLabel('Chief complaint').fill('Fictional encounter test');
  await page.getByRole('button', { name: 'Save encounter', exact: true }).click();
  await expect(page.getByText('Encounter appended.', { exact: true })).toBeVisible();
  await page.goto('/doctor/laboratory');
  await page.getByLabel('Laboratory encounter').selectOption({ index: 1 });
  await page.getByLabel('Order type').selectOption('LAB');
  await page.getByLabel('Test names (comma separated)').fill('Fictional test');
  await page.getByRole('button', { name: 'Create lab order' }).click();
  await expect(page.getByText('Lab order created.', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Sign out' }).click();
  await login(page, 'LAB_TECHNICIAN', '/laboratory');
  await page.goto('/laboratory/laboratory');
  await page.getByRole('button', { name: 'Collect sample' }).click();
  await page.getByLabel('Result value').fill('12');
  await page.getByLabel('Unit', { exact: true }).fill('demo');
  await page.getByLabel('Reference lower').fill('2');
  await page.getByLabel('Reference upper').fill('10');
  await page.locator('input[name="report"]').setInputFiles({
    name: 'fictional-report.pdf',
    mimeType: 'application/pdf',
    buffer: reportPdf,
  });
  await page.getByRole('button', { name: 'Save results' }).click();
  await page.getByRole('button', { name: 'Approve report' }).click();
  await expect(page.getByText('Report approved.', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Sign out' }).click();
  await login(page, 'PATIENT', '/patient');
  await page.goto('/patient/reports');
  await expect(
    page.getByText('Fictional test: 12 demo · Reference 2–10 · Outside range'),
  ).toBeVisible();
  await expect(page.getByRole('button', { name: 'Print / save report PDF' })).toBeVisible();
  const downloaded = page.waitForEvent('download');
  await page.getByRole('button', { name: 'fictional-report.pdf', exact: true }).click();
  const file = await downloaded;
  expect(file.suggestedFilename()).toBe('fictional-report.pdf');
  expect(await file.failure()).toBeNull();
  expect(await readFile(await file.path())).toEqual(reportPdf);
});
