/**
 * Takes the README screenshots from the production build with invented sample data.
 * Run `npm run build && npm run preview` in one terminal, then `npm run screenshots`.
 * Set PLAYWRIGHT_CHANNEL=msedge to use an installed browser.
 */
import { type Page, chromium } from '@playwright/test';

const BASE = process.env.TSUGI_URL ?? 'http://127.0.0.1:4173';
const OUT = 'docs/screenshots';

async function seed(page: Page): Promise<string> {
  await page.goto(`${BASE}/#/`);
  await page.getByRole('button', { name: /add your first vehicle/i }).click();
  await page.getByLabel('Make').fill('Example Motors');
  await page.getByLabel('Model').fill('Hatch');
  await page.getByLabel('Year').fill('2019');
  await page.getByLabel(/odometer now/i).fill('61200');
  const past = new Date();
  past.setMonth(past.getMonth() - 14);
  await page.getByLabel('Reading date').fill(past.toISOString().slice(0, 10));
  await page.getByRole('button', { name: 'Add to garage' }).click();
  await page.getByRole('heading', { name: "What's due next" }).waitFor();
  const id = page.url().split('/vehicle/')[1] ?? '';
  await page.goto(`${BASE}/#/vehicle/${id}/register`);
  await page.getByRole('button', { name: 'Add fluid or part' }).click();
  await page.getByLabel('What').selectOption('engine-oil');
  await page.getByLabel('Brand').fill('Sample Oil Co');
  await page.getByLabel('Type or spec').fill('5W-30');
  await page.getByRole('button', { name: 'Save' }).click();
  await page.getByRole('dialog').waitFor({ state: 'detached' });
  await page.goto(`${BASE}/#/vehicle/${id}/issues`);
  await page.getByRole('button', { name: 'New issue' }).click();
  await page.getByRole('dialog').getByLabel('None of these').check();
  await page.getByLabel('Short title').fill('Grinding when braking');
  await page.getByLabel('What happens').fill('Grinding noise from the front when braking gently');
  await page.getByText('Braking', { exact: true }).click();
  await page.getByRole('button', { name: 'Save issue' }).click();
  await page.getByRole('heading', { name: 'Grinding when braking', level: 2 }).waitFor();
  return id;
}

async function shot(
  page: Page,
  name: string,
  url: string,
  prepare?: () => Promise<void>,
  fullPage = false,
) {
  await page.goto(url);
  await page.waitForLoadState('networkidle');
  // Lazily loaded screens show a placeholder first: wait for the real screen.
  await page.locator('main').waitFor();
  await page.locator('[aria-busy="true"]').waitFor({ state: 'detached' });
  if (prepare) await prepare();
  await page.waitForFunction(() =>
    document.getAnimations().every((a) => a.playState !== 'running'),
  );
  // A fixed tab bar would appear in the middle of a full-page capture, so hide it there.
  if (fullPage)
    await page.locator('.tab-bar').evaluate((el) => ((el as HTMLElement).style.display = 'none'));
  await page.screenshot({ path: `${OUT}/${name}.png`, fullPage });
  console.log(name);
}

const channel = process.env.PLAYWRIGHT_CHANNEL;
const browser = await chromium.launch(channel ? { channel } : {});
for (const scheme of ['dark', 'light'] as const) {
  const phone = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    colorScheme: scheme,
  });
  const page = await phone.newPage();
  const id = await seed(page);
  const issue = page.url().split('#')[1] ?? '';
  if (scheme === 'dark') {
    await shot(page, '01-garage-dark-phone', `${BASE}/#/`);
    await shot(page, '02-due-list-dark-phone', `${BASE}/#/vehicle/${id}`);
    await shot(page, '05-register-dark-phone', `${BASE}/#/vehicle/${id}/register`);
    await shot(page, '06-safety-check-dark-phone', `${BASE}/#/triage`, async () => {
      await page.getByLabel('Brakes weak, soft or not stopping the car').check();
    });
    await shot(page, '07-issue-triage-dark-phone', `${BASE}/#${issue}`, undefined, true);
    await shot(page, '09-learn-dark-phone', `${BASE}/#/learn`);
  } else {
    await shot(page, '04-settings-light-phone', `${BASE}/#/settings`);
    await shot(page, '08-mechanic-brief-light-phone', `${BASE}/#${issue}/brief`, undefined, true);
  }
  await phone.close();
}
const desktop = await browser.newContext({
  viewport: { width: 1280, height: 800 },
  deviceScaleFactor: 2,
  colorScheme: 'light',
});
const page = await desktop.newPage();
const id = await seed(page);
await shot(page, '03-due-list-light-desktop', `${BASE}/#/vehicle/${id}`);
await browser.close();
