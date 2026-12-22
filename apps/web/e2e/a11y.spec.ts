import AxeBuilder from '@axe-core/playwright';
import { type Page, expect, test } from '@playwright/test';
import { addVehicle, newIssue } from './helpers.ts';

/** Fails on any WCAG 2.2 A or AA problem axe can detect, listing each one. */
async function expectNoAxeViolations(page: Page, where: string) {
  // Measure finished frames only: colours are wrong part-way through an opening animation.
  await page.waitForFunction(() =>
    document.getAnimations().every((a) => a.playState !== 'running'),
  );
  // Legacy mode runs axe wholly inside this page. The default opens a second blank page to
  // merge results from frames; Tsugi has no frames, and that extra step sometimes stalled in
  // Firefox on CI. The rules and the page checked are the same.
  const results = await new AxeBuilder({ page })
    .setLegacyMode(true)
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  const summary = results.violations.map(
    (v) =>
      `${where}: ${v.id} (${v.impact}) on ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`,
  );
  expect(summary).toEqual([]);
}

async function seedScreens(page: Page) {
  const id = await addVehicle(page);
  await newIssue(page, id, 'Grinding', 'Grinding when braking');
  await page.getByRole('dialog').getByLabel('None of these').check();
  await page.getByRole('button', { name: 'Save issue' }).click();
  await expect(page.getByRole('heading', { name: 'Grinding', level: 2 })).toBeVisible();
  const issueUrl = page.url();
  return { id, issue: issueUrl.split('#')[1] ?? '' };
}

for (const scheme of ['dark', 'light'] as const) {
  test(`every main screen passes axe checks (${scheme})`, async ({ page }) => {
    test.setTimeout(120_000);
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto('/');
    await expectNoAxeViolations(page, 'empty garage');
    await page.getByRole('button', { name: /add your first vehicle/i }).click();
    await expectNoAxeViolations(page, 'add vehicle sheet');
    await page.keyboard.press('Escape');
    const { id, issue } = await seedScreens(page);
    const screens: [string, string][] = [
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
      ['settings', '/#/settings'],
    ];
    for (const [name, url] of screens) {
      await page.goto(url);
      await page.waitForLoadState('networkidle');
      await expect(page.locator('main')).toHaveCount(1);
      await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);
      await expectNoAxeViolations(page, name);
    }
    const dialogs: [string, string, string][] = [
      ['log service', `/#/vehicle/${id}`, 'Log service'],
      ['update odometer', `/#/vehicle/${id}`, 'Update odometer'],
      ['edit vehicle', `/#/vehicle/${id}`, 'Edit vehicle'],
      ['add fluid or part', `/#/vehicle/${id}/register`, 'Add fluid or part'],
      ['new issue', `/#/vehicle/${id}/issues`, 'New issue'],
    ];
    for (const [name, url, button] of dialogs) {
      await page.goto(url);
      await page.getByRole('button', { name: button }).first().click();
      await expect(page.getByRole('dialog')).toBeVisible();
      await expectNoAxeViolations(page, `${name} sheet`);
      await page.keyboard.press('Escape');
      await expect(page.getByRole('dialog')).toBeHidden();
    }
    await page.goto('/#/triage');
    await expectNoAxeViolations(page, 'symptom checker, unanswered');
    await page.getByLabel('Not sure').check();
    await expectNoAxeViolations(page, 'symptom checker, not sure');
    await page.getByLabel('Fuel smell or fuel leaking').check();
    await expectNoAxeViolations(page, 'symptom checker, stop now');
  });
}

test('keyboard only: add a vehicle and answer the safety check', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /add your first vehicle/i }).focus();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  // Focus moves into the sheet.
  await expect(dialog.locator(':focus')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('button', { name: /add your first vehicle/i })).toBeFocused();

  await page.goto('/#/triage');
  await page.getByLabel('Brakes weak, soft or not stopping the car').focus();
  for (let i = 0; i < 9; i++) await page.keyboard.press('Tab');
  await expect(page.getByLabel('Not sure')).toBeFocused();
  await page.keyboard.press('Space');
  await expect(page.getByText(/Get checked soon/).first()).toBeVisible();
  await page.getByRole('button', { name: /It got worse/ }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByLabel('Brakes weak, soft or not stopping the car')).toBeFocused();
  await page.keyboard.press('Space');
  await expect(page.getByRole('alert').first()).toContainText('Stop now');
});
