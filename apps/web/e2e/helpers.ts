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
  const { overflow, culprits } = await page.evaluate(() => {
    const vw = document.documentElement.clientWidth;
    const wide = (el: Element) => el.getBoundingClientRect().right > vw + 0.5;
    const leaves = [...document.querySelectorAll('body *')].filter(
      (el) => wide(el) && ![...el.children].some(wide),
    );
    return {
      overflow: document.documentElement.scrollWidth - vw,
      culprits: leaves
        .slice(0, 5)
        .map(
          (el) =>
            `${el.tagName.toLowerCase()}.${String(el.className)} "${(el.textContent ?? '').trim().slice(0, 30)}"`,
        ),
    };
  });
  // The culprits are listed so a failure in CI says what is too wide.
  expect(overflow, culprits.join('; ')).toBeLessThanOrEqual(0);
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

/** Adds a vehicle and an answered issue, and returns every screen worth checking. */
export async function seedAllScreens(page: Page): Promise<[string, string][]> {
  const id = await addVehicle(page);
  await newIssue(page, id, 'Grinding', 'Grinding when braking');
  await page.getByRole('dialog').getByLabel('None of these').check();
  await page.getByRole('button', { name: 'Save issue' }).click();
  await expect(page.getByRole('heading', { name: 'Grinding', level: 2 })).toBeVisible();
  const issue = page.url().split('#')[1] ?? '';
  return [
    ['garage', '/#/'],
    ['vehicle', `/#/vehicle/${id}`],
    ['register', `/#/vehicle/${id}/register`],
    ['weekly check', `/#/vehicle/${id}/check`],
    ['backfill', `/#/vehicle/${id}/backfill`],
    ['issues', `/#/vehicle/${id}/issues`],
    ['issue', `/#${issue}`],
    ['brief', `/#${issue}/brief`],
    ['learn', '/#/learn'],
    ['explainer', '/#/learn/explainer/brake-fluid'],
    ['fault codes', '/#/learn/dtc/P0301'],
    ['symptom checker', '/#/triage'],
    ['settings', '/#/settings'],
  ];
}

/** Opens a screen and waits until its lazy code has loaded and it has settled. */
export async function openScreen(page: Page, url: string) {
  await page.goto(url);
  await expect(page.locator('main')).toHaveCount(1);
  await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);
  await page.waitForFunction(() =>
    document.getAnimations().every((a) => a.playState !== 'running'),
  );
}
