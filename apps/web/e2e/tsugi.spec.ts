import { type Page, expect, test } from '@playwright/test';

function isoMonthsAgo(months: number): string {
  const date = new Date();
  date.setMonth(date.getMonth() - months);
  return date.toISOString().slice(0, 10);
}

/** Fails the test if the page logs an error, for example a Content Security Policy violation. */
function watchForErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
}

/** Phones zoom the whole page out if anything is wider than the screen. */
async function expectNoSideScroll(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
}

async function addVehicle(page: Page, startDate: string) {
  await page.goto('/');
  await page.getByRole('button', { name: /add your first vehicle/i }).click();
  await page.getByLabel('Make').fill('Example Motors');
  await page.getByLabel('Model').fill('Hatch');
  await page.getByLabel('Year').fill('2020');
  await page.getByLabel(/odometer now/i).fill('42000');
  await page.getByLabel('Reading date').fill(startDate);
  await page.getByRole('button', { name: 'Add to garage' }).click();
  await expect(page.getByRole('heading', { name: "What's due next" })).toBeVisible();
}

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
