import { type Page, expect, test } from '@playwright/test';
import { addVehicle, expectNoSideScroll, isoMonthsAgo, watchForErrors } from './helpers.ts';

function dueRow(page: Page, name: string) {
  return page.getByRole('listitem').filter({ has: page.getByRole('heading', { name, level: 3 }) });
}

test('add a vehicle and see what is due next', async ({ page }) => {
  const errors = watchForErrors(page);
  await addVehicle(page, isoMonthsAgo(0));
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Example Motors Hatch');
  await expect(dueRow(page, 'Engine oil and filter')).toContainText('Good');
  await expectNoSideScroll(page);
  await page.getByRole('link', { name: 'Garage' }).first().click();
  await expect(page.getByText('Example Motors Hatch')).toBeVisible();
  expect(errors).toEqual([]);
});

test('log a service and watch the status change', async ({ page }) => {
  await addVehicle(page, isoMonthsAgo(24));
  const oil = dueRow(page, 'Engine oil and filter');
  await expect(oil).toContainText('Overdue');
  await oil.getByRole('button', { name: 'Log done' }).click();
  await page.getByLabel(/cost/i).fill('180');
  await page.getByRole('button', { name: 'Save service' }).click();
  await expect(oil).toContainText('Good');
  await expect(page.getByRole('heading', { name: 'Service history' })).toBeVisible();
  await expect(page.getByText('$180.00')).toBeVisible();
});

test('export and import round trip', async ({ page }) => {
  await addVehicle(page, isoMonthsAgo(0));
  await page.getByRole('link', { name: 'Settings' }).click();
  await expectNoSideScroll(page);
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export data' }).click();
  const download = await downloadPromise;
  const file = test.info().outputPath('export.json');
  await download.saveAs(file);

  await page.getByRole('link', { name: 'Garage' }).click();
  await page.getByText('Example Motors Hatch').click();
  page.once('dialog', (dialog) => void dialog.accept());
  await page.getByRole('button', { name: 'Delete vehicle' }).click();
  await expect(page.getByText('Your garage is empty')).toBeVisible();

  await page.getByRole('link', { name: 'Settings' }).click();
  page.once('dialog', (dialog) => void dialog.accept());
  await page.getByLabel('Export file to import').setInputFiles(file);
  await expect(page.getByRole('status')).toHaveText('Imported 1 vehicle.');
  await page.getByRole('link', { name: 'Garage' }).click();
  await expect(page.getByText('Example Motors Hatch')).toBeVisible();
});
