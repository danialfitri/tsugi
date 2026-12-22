import { expect, test } from '@playwright/test';
import { watchForErrors } from './helpers.ts';

test('the installed app works with no network at all', async ({ page, context }) => {
  const errors = watchForErrors(page);
  await page.goto('/');
  // Wait until the service worker controls the page and has cached the app.
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  if (!(await page.evaluate(() => Boolean(navigator.serviceWorker.controller))))
    await page.reload();
  await expect
    .poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller)))
    .toBe(true);

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Garage', exact: true })).toBeVisible();

  // Every lazily loaded screen must come from the cache too.
  await page.getByRole('button', { name: /add your first vehicle/i }).click();
  await page.getByLabel('Make').fill('Example Motors');
  await page.getByLabel('Model').fill('Hatch');
  await page.getByLabel('Year').fill('2020');
  await page.getByLabel(/odometer now/i).fill('42000');
  await page.getByRole('button', { name: 'Add to garage' }).click();
  await expect(page.getByRole('heading', { name: "What's due next" })).toBeVisible();
  await page.getByRole('link', { name: /Fluids & parts/ }).click();
  await expect(page.getByRole('button', { name: 'Add fluid or part' })).toBeVisible();
  await page.goto('/#/learn');
  await expect(page.getByLabel('Search lights, fluids and parts')).toBeVisible();
  await page.goto('/#/triage');
  await expect(page.getByRole('group', { name: /Safety first/ })).toBeVisible();
  await page.goto('/#/learn/dtc/P0420');
  await expect(page.getByText(/Catalytic converter/i).first()).toBeVisible();
  await page.goto('/#/settings');
  await expect(page.getByRole('button', { name: 'Export data' })).toBeVisible();

  await context.setOffline(false);
  expect(errors.filter((e) => !/net::ERR_INTERNET_DISCONNECTED/.test(e))).toEqual([]);
});
