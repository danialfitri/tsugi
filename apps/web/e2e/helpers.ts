import { type Page, expect } from '@playwright/test';

export function isoMonthsAgo(months: number): string {
  const date = new Date();
  date.setMonth(date.getMonth() - months);
  return date.toISOString().slice(0, 10);
}

/** Collects console errors and page errors, for example Content Security Policy violations. */
export function watchForErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
}

/** Phones zoom the whole page out if anything is wider than the screen. */
export async function expectNoSideScroll(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
}

/** Adds the sample vehicle and returns its id. */
export async function addVehicle(page: Page, startDate = isoMonthsAgo(0)): Promise<string> {
  await page.goto('/');
  await page.getByRole('button', { name: /add your first vehicle/i }).click();
  await page.getByLabel('Make').fill('Example Motors');
  await page.getByLabel('Model').fill('Hatch');
  await page.getByLabel('Year').fill('2020');
  await page.getByLabel(/odometer now/i).fill('42000');
  await page.getByLabel('Reading date').fill(startDate);
  await page.getByRole('button', { name: 'Add to garage' }).click();
  await expect(page.getByRole('heading', { name: "What's due next" })).toBeVisible();
  return page.url().split('/vehicle/')[1] ?? '';
}

export async function newIssue(page: Page, vehicleId: string, title: string, symptoms: string) {
  await page.goto(`/#/vehicle/${vehicleId}/issues`);
  await page.getByRole('button', { name: 'New issue' }).click();
  await page.getByLabel('Short title').fill(title);
  await page.getByLabel('What happens').fill(symptoms);
}
