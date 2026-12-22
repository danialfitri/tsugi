/**
 * Data safety in a real browser: an app update must not lose records, and two open tabs must
 * not overwrite each other.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';
import { addVehicle } from './helpers.ts';

const swFile = fileURLToPath(new URL('../dist-e2e/sw.js', import.meta.url));

test('an app update replaces the cached version and keeps every record', async ({ page }) => {
  test.skip(!existsSync(swFile), 'needs the e2e build');
  await addVehicle(page);
  await page.evaluate(async () => navigator.serviceWorker.ready);
  // The first visit is not controlled until a reload.
  if (!(await page.evaluate(() => Boolean(navigator.serviceWorker.controller))))
    await page.reload();
  await expect
    .poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller)))
    .toBe(true);
  // Record when a new worker is found and when it takes control, to prove an update happened.
  await page.evaluate(async () => {
    const w = window as unknown as { __found: boolean; __took: boolean };
    w.__found = false;
    w.__took = false;
    const reg = await navigator.serviceWorker.getRegistration();
    reg?.addEventListener('updatefound', () => (w.__found = true));
    navigator.serviceWorker.addEventListener('controllerchange', () => (w.__took = true));
  });
  const original = readFileSync(swFile, 'utf8');
  try {
    // Other tests running at the same moment may also see this update; it is harmless, because
    // the file still works and only one cache entry changes.
    // Publish a "new version": change one precache revision. The length stays the same, because
    // the preview server remembers each file's size from when it started.
    writeFileSync(
      swFile,
      original.replace(/revision:"(.)/, (_m, c: string) => `revision:"${c === '0' ? '1' : '0'}`),
    );
    await page.evaluate(async () => (await navigator.serviceWorker.getRegistration())?.update());
    await expect
      .poll(
        () =>
          page.evaluate(async () => {
            const reg = await navigator.serviceWorker.getRegistration();
            const w = window as unknown as { __found: boolean; __took: boolean };
            return w.__found && w.__took && !reg?.installing && !reg?.waiting;
          }),
        { timeout: 20_000 },
      )
      .toBe(true);
    await page.goto('/#/');
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Garage', exact: true })).toBeVisible();
    await expect(page.getByText('Example Motors Hatch')).toBeVisible();
  } finally {
    writeFileSync(swFile, original);
  }
});

test('two open tabs see each other’s changes and neither loses a record', async ({
  page,
  context,
}) => {
  const id = await addVehicle(page);
  const second = await context.newPage();
  await second.goto(`/#/vehicle/${id}/register`);
  await page.goto(`/#/vehicle/${id}/register`);

  for (const [tab, spec] of [
    [page, 'DOT 4'],
    [second, 'DOT 4 LV'],
  ] as const) {
    await tab.getByRole('button', { name: 'Add fluid or part' }).click();
    await tab.getByLabel('What').selectOption('brake-fluid');
    await tab.getByLabel('Type or spec').fill(spec);
    await tab.getByRole('button', { name: 'Save' }).click();
    await expect(tab.getByRole('dialog')).toBeHidden();
  }
  for (const tab of [page, second]) {
    await expect(tab.getByText('DOT 4', { exact: true }).first()).toBeVisible();
    await expect(tab.getByText('DOT 4 LV', { exact: true }).first()).toBeVisible();
  }
});
