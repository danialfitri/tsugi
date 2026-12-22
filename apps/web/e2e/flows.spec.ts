import { expect, test } from '@playwright/test';
import { addVehicle, expectNoSideScroll, newIssue, watchForErrors } from './helpers.ts';

test('record fluids and parts, with a mix-up warning and tyre age', async ({ page }) => {
  const errors = watchForErrors(page);
  const id = await addVehicle(page);
  await page.getByRole('link', { name: /Fluids & parts/ }).click();
  await page.getByRole('button', { name: 'Add fluid or part' }).click();
  await page.getByLabel('What').selectOption('brake-fluid');
  await page.getByLabel('Type or spec').fill('DOT 4');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('dialog')).toBeHidden();

  await page.getByRole('button', { name: 'Add fluid or part' }).click();
  await page.getByLabel('What').selectOption('brake-fluid');
  await page.getByLabel('Type or spec').fill('DOT 5');
  await expect(page.getByRole('dialog').getByText(/DOT 5 is silicone-based/)).toBeVisible();
  await page.getByRole('button', { name: 'Close' }).click();

  await page.getByRole('button', { name: 'Add fluid or part' }).click();
  await page.getByLabel('What').selectOption('tyres');
  await page.getByLabel('Size').fill('195/65 R15');
  await page.getByLabel('DOT date code').fill('0115');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText(/years old/)).toBeVisible();
  await expect(page).toHaveURL(new RegExp(`/vehicle/${id}/register`));
  await expectNoSideScroll(page);
  expect(errors).toEqual([]);
});

test('weekly check with a problem goes through the safety check into an issue and a brief', async ({
  page,
}) => {
  await addVehicle(page);
  await page.getByRole('link', { name: /Weekly check/ }).click();
  const items = [
    'Engine oil level',
    'Coolant level',
    'Tyre pressures',
    'Tyre condition',
    'Lights',
    'Wipers and washer',
    'Warning lights',
  ];
  for (const item of items) {
    const answer = item === 'Lights' ? 'Needs attention' : 'OK';
    await page
      .getByRole('group', { name: item, exact: true })
      .getByText(answer, { exact: true })
      .click();
  }
  await page.getByRole('button', { name: 'Save check' }).click();
  await expect(page.getByText('Needs attention: Lights')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Open an issue' })).toBeHidden();
  await page.getByLabel('None of these').check();
  await expect(page.getByRole('heading', { name: 'If it gets worse' })).toBeVisible();
  await page.getByRole('button', { name: 'Open an issue' }).click();
  await expect(page.getByLabel('None of these')).toBeChecked();
  await page.getByRole('link', { name: 'Mechanic brief' }).click();
  const brief = page.getByRole('article', { name: 'Mechanic brief' });
  await expect(brief).toContainText('Owner reported none of the listed danger signs.');
  await expect(brief).toContainText('Lights');
  await expectNoSideScroll(page);
});

test('a new issue needs the safety check, and a danger sign means stop now first', async ({
  page,
}) => {
  const id = await addVehicle(page);
  await newIssue(page, id, 'Squeak', 'Squeaky door hinge');
  await page.getByRole('button', { name: 'Save issue' }).click();
  await expect(page.getByRole('dialog').getByText(/Answer the safety check first:/)).toBeVisible();
  await page.getByRole('dialog').getByLabel('Smoke, flames or a burning smell').check();
  await page.getByRole('button', { name: 'Save issue' }).click();
  const alert = page.getByRole('alert').first();
  await expect(alert).toContainText('Stop now');
  const heading = page.getByRole('heading', { name: 'Squeak', level: 2 });
  expect(
    await alert.evaluate(
      (a, h) => a.compareDocumentPosition(h as Node),
      await heading.elementHandle(),
    ),
  ).toBe(4);
});

test('symptom checker: nothing until the safety check, then text can only raise it', async ({
  page,
}) => {
  await page.goto('/#/triage');
  await page.getByLabel('What is happening?').fill('smoke from the engine');
  await expect(page.getByText(/Answer the safety check first:/)).toBeVisible();
  await expect(page.getByRole('alert')).toHaveCount(0);
  await page.getByLabel('None of these').check();
  await expect(page.getByRole('alert').first()).toContainText('Stop now');
  await page.getByLabel('What is happening?').fill('wipers streak');
  await expect(page.getByText(/cannot confirm your vehicle is safe/)).toBeVisible();
  await page.getByRole('button', { name: /It got worse/ }).click();
  await expect(page.getByLabel('Brakes weak, soft or not stopping the car')).toBeFocused();
  await expectNoSideScroll(page);
});

test('add past services from a paper service book', async ({ page }) => {
  await addVehicle(page);
  await page.getByRole('link', { name: /Add past services/ }).click();
  await page.getByLabel('Service', { exact: true }).first().selectOption({ index: 1 });
  await page.getByLabel('Date').first().fill('2025-03-01');
  await page
    .getByLabel(/Odometer/)
    .first()
    .fill('30000');
  await page.getByRole('button', { name: 'Save all' }).click();
  await expect(page.getByRole('heading', { name: 'Service history' })).toBeVisible();
});

test('learn: search explainers and look up a fault code', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Learn' }).click();
  await page.getByLabel('Search lights, fluids and parts').fill('brake fluid');
  await page
    .getByRole('link', { name: /Brake fluid/ })
    .first()
    .click();
  await expect(page.getByText(/owner's manual/i).first()).toBeVisible();
  await page.goto('/#/learn/dtc/P0301');
  await expect(page.getByText(/misfire/i).first()).toBeVisible();
  await expectNoSideScroll(page);
});
