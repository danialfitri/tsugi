/**
 * Release checks against common standards: security (no other origins, CSP, stored XSS),
 * WCAG 2.2 AA items axe cannot judge alone (reflow, zoom, target size, focus visible, reduced
 * motion) and PWA install criteria.
 */
import { type Page, expect, test } from '@playwright/test';
import {
  addVehicle,
  expectNoSideScroll,
  newIssue,
  openScreen,
  seedAllScreens,
  watchForErrors,
} from './helpers.ts';

const XSS =
  '<img src=x onerror="window.__xss=1"><script>window.__xss=1</script><svg onload="window.__xss=1">';
/** Fits the 60-character name fields. */
const SHORT_XSS = '<img src=x onerror=window.__xss=1>';

async function expectNoInjection(page: Page, where: string) {
  const state = await page.evaluate(() => ({
    ran: (window as unknown as { __xss?: number }).__xss,
    nodes: document.querySelectorAll('main img[src="x"], main script, main svg[onload]').length,
  }));
  expect(state, where).toEqual({ ran: undefined, nodes: 0 });
}

test('makes no request to any other origin during a full session', async ({ page, baseURL }) => {
  const foreign: string[] = [];
  page.on('request', (request) => {
    const url = request.url();
    if (!url.startsWith(baseURL ?? '') && !/^(data|blob):/.test(url)) foreign.push(url);
  });
  const screens = await seedAllScreens(page);
  for (const [, url] of screens) await openScreen(page, url);
  expect(foreign).toEqual([]);
});

test('the production build has a strict Content Security Policy that blocks inline script', async ({
  page,
}) => {
  const errors = watchForErrors(page);
  await page.goto('/');
  const csp = await page
    .locator('meta[http-equiv="Content-Security-Policy"]')
    .getAttribute('content');
  expect(csp).toContain("default-src 'self'");
  expect(csp).toContain("script-src 'self'");
  expect(csp).toContain("connect-src 'self'");
  expect(csp).toContain("object-src 'none'");
  expect(csp).not.toMatch(/unsafe-inline|unsafe-eval|\*/);
  // An inline script injected into the page must be refused, and the browser must report it.
  const violation = await page.evaluate(
    () =>
      new Promise<string>((resolve) => {
        document.addEventListener('securitypolicyviolation', (e) => resolve(e.violatedDirective), {
          once: true,
        });
        setTimeout(() => resolve('no violation reported'), 5000);
        const s = document.createElement('script');
        s.textContent = 'window.__inline = 1';
        document.body.append(s);
      }),
  );
  expect(violation).toMatch(/^script-src/);
  expect(
    await page.evaluate(() => (window as unknown as { __inline?: number }).__inline),
  ).toBeUndefined();
  expect(errors.filter((e) => !/Content.Security.Policy|CSP|refused/i.test(e))).toEqual([]);
});

test('text that looks like code is shown as text everywhere, including the brief and import', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => undefined);
  await page.goto('/');
  await page.getByRole('button', { name: /add your first vehicle/i }).click();
  await page.getByLabel('Make').fill(SHORT_XSS);
  await page.getByLabel('Model').fill(SHORT_XSS);
  await page.getByLabel('Year').fill('2020');
  await page.getByLabel(/odometer now/i).fill('42000');
  await page.getByRole('button', { name: 'Add to garage' }).click();
  await expect(page.getByRole('heading', { name: "What's due next" })).toBeVisible();
  const id = page.url().split('/vehicle/')[1] ?? '';
  await newIssue(page, id, SHORT_XSS, XSS);
  await page.getByRole('dialog').getByLabel('None of these').check();
  await page.getByRole('button', { name: 'Save issue' }).click();
  await expect(page.getByRole('heading', { name: SHORT_XSS, level: 2 })).toBeVisible();
  const issue = page.url().split('#')[1] ?? '';
  await page.getByLabel('Add a dated note').fill(XSS);
  await page.getByRole('button', { name: 'Add note' }).click();
  // Shown as text twice: in the description and in the timeline.
  await expect(page.getByText(XSS)).toHaveCount(2);
  for (const url of [
    '/#/',
    `/#/vehicle/${id}`,
    `/#${issue}`,
    `/#${issue}/brief`,
    `/#/vehicle/${id}/issues`,
  ]) {
    await openScreen(page, url);
    await expectNoInjection(page, url);
  }
  await page.goto(`/#${issue}/brief`);
  await page.emulateMedia({ media: 'print' });
  await expectNoInjection(page, 'brief, print');
  await page.emulateMedia({ media: 'screen' });

  // Round trip through an export file, then import it back.
  await page.goto('/#/settings');
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export data' }).click();
  const file = test.info().outputPath('xss-export.json');
  await (await download).saveAs(file);
  page.once('dialog', (d) => void d.accept());
  await page.getByLabel('Export file to import').setInputFiles(file);
  await expect(page.getByRole('status')).toHaveText('Imported 1 vehicle.');
  await openScreen(page, '/#/');
  await expectNoInjection(page, 'garage after import');
  await expect(page.getByText(SHORT_XSS).first()).toBeVisible();
});

test('reflows at 320 CSS pixels and at 200% zoom with no sideways scrolling (WCAG 1.4.10, 1.4.4)', async ({
  page,
}) => {
  test.setTimeout(120_000);
  const screens = await seedAllScreens(page);
  for (const size of [
    { width: 320, height: 640 },
    { width: 640, height: 400 },
  ]) {
    await page.setViewportSize(size);
    for (const [name, url] of screens) {
      await openScreen(page, url);
      await test.step(`${name} at ${size.width}px`, () => expectNoSideScroll(page));
    }
  }
});

test('every control is at least 24 by 24 CSS pixels (WCAG 2.5.8)', async ({ page }) => {
  test.setTimeout(120_000);
  const screens = await seedAllScreens(page);
  const small: string[] = [];
  for (const [name, url] of screens) {
    await openScreen(page, url);
    const found = await page.evaluate(() =>
      [
        ...document.querySelectorAll<HTMLElement>(
          'button, a[href], input, select, textarea, summary, [role="button"]',
        ),
      ]
        .filter((el) => {
          const box = el.getBoundingClientRect();
          if (box.width === 0 || box.height === 0) return false;
          if (el.closest('.visually-hidden')) return false;
          // Links inside a sentence are exempt (WCAG 2.5.8 "inline").
          if (el.tagName === 'A' && el.closest('p, li') && !el.classList.contains('button'))
            return false;
          // A checkbox or radio counts with its label, which is the real target.
          const target = el.matches('input[type=checkbox], input[type=radio]')
            ? (el.closest('label') ?? el)
            : el;
          const t = target.getBoundingClientRect();
          return t.width < 24 || t.height < 24;
        })
        .map(
          (el) =>
            `${el.tagName.toLowerCase()} "${(el.getAttribute('aria-label') ?? el.textContent ?? '').trim().slice(0, 30)}"`,
        ),
    );
    small.push(...found.map((f) => `${name}: ${f}`));
  }
  expect(small).toEqual([]);
});

test('keyboard focus is always visible and never hidden behind the tab bar (WCAG 2.4.7, 2.4.11)', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await addVehicle(page);
  const hidden: string[] = [];
  for (let i = 0; i < 40; i++) {
    await page.keyboard.press('Tab');
    // eslint-disable-next-line complexity -- one page-side check, kept together to read as a list
    const info = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      if (!el || el === document.body) return null;
      const style = getComputedStyle(el);
      const visible =
        (style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) > 0) ||
        style.boxShadow !== 'none';
      const box = el.getBoundingClientRect();
      const bar = document.querySelector('.tab-bar')?.getBoundingClientRect();
      const underBar =
        bar !== undefined &&
        !el.closest('.tab-bar') &&
        box.top >= bar.top &&
        box.bottom <= bar.bottom + 1 &&
        box.left >= bar.left &&
        box.right <= bar.right;
      const onScreen = box.bottom > 0 && box.top < innerHeight && !underBar;
      return {
        visible,
        onScreen,
        name: `${el.tagName} ${(el.getAttribute('aria-label') ?? el.textContent ?? '').trim().slice(0, 25)}`,
      };
    });
    if (info && (!info.visible || !info.onScreen)) hidden.push(info.name);
  }
  expect(hidden).toEqual([]);
});

test('with reduced motion asked for, nothing animates for long (WCAG 2.3.3)', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.getByRole('button', { name: /add your first vehicle/i }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  const longest = await page.evaluate(() =>
    Math.max(
      0,
      ...document.getAnimations().map((a) => Number(a.effect?.getComputedTiming().duration) || 0),
    ),
  );
  expect(longest).toBeLessThanOrEqual(10);
});

test('meets the install criteria: manifest, icons, start URL and a service worker', async ({
  page,
  request,
}) => {
  await page.goto('/');
  const href = await page.locator('link[rel="manifest"]').getAttribute('href');
  const manifest = (await (await request.get(new URL(href ?? '', page.url()).href)).json()) as {
    name: string;
    short_name: string;
    start_url: string;
    display: string;
    icons: { sizes: string; purpose?: string; src: string }[];
  };
  expect(manifest).toMatchObject({ name: 'Tsugi', short_name: 'Tsugi', display: 'standalone' });
  expect(manifest.start_url).toBeTruthy();
  const sizes = manifest.icons.map((i) => i.sizes);
  expect(sizes).toEqual(expect.arrayContaining(['192x192', '512x512']));
  expect(manifest.icons.some((i) => i.purpose === 'maskable')).toBe(true);
  for (const icon of manifest.icons) {
    expect((await request.get(new URL(icon.src, page.url()).href)).ok(), icon.src).toBe(true);
  }
  await page.evaluate(async () => navigator.serviceWorker.ready);
  expect(
    await page.evaluate(async () =>
      Boolean((await navigator.serviceWorker.getRegistration())?.active),
    ),
  ).toBe(true);
});

test('the garage does not jump while each vehicle’s status loads (layout shift under 0.1)', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'only Chromium reports layout shifts');
  await addVehicle(page);
  for (const model of ['Second', 'Third']) {
    await page.goto('/#/');
    await page.getByRole('button', { name: /add/i }).first().click();
    await page.getByLabel('Make').fill('Example Motors');
    await page.getByLabel('Model').fill(model);
    await page.getByLabel('Year').fill('2020');
    await page.getByLabel(/odometer now/i).fill('42000');
    await page.getByRole('button', { name: 'Add to garage' }).click();
    await expect(page.getByRole('heading', { name: "What's due next" })).toBeVisible();
  }
  await page.goto('/#/');
  await page.reload();
  const shift = await page.evaluate(
    () =>
      new Promise<number>((resolve) => {
        let total = 0;
        new PerformanceObserver((list) =>
          list.getEntries().forEach((e) => (total += (e as unknown as { value: number }).value)),
        ).observe({ type: 'layout-shift', buffered: true });
        setTimeout(() => resolve(total), 2000);
      }),
  );
  expect(shift).toBeLessThan(0.1);
});

test('normal use never triggers a Content Security Policy violation (no eval, no inline code)', async ({
  page,
}) => {
  await page.addInitScript(() => {
    (window as unknown as { __csp: string[] }).__csp = [];
    document.addEventListener('securitypolicyviolation', (e) =>
      (window as unknown as { __csp: string[] }).__csp.push(
        `${e.violatedDirective} ${e.blockedURI}`,
      ),
    );
  });
  const screens = await seedAllScreens(page);
  const violations: string[] = [];
  for (const [name, url] of screens) {
    await openScreen(page, url);
    const found = await page.evaluate(() => (window as unknown as { __csp: string[] }).__csp);
    violations.push(...found.map((v) => `${name}: ${v}`));
  }
  expect(violations).toEqual([]);
});

test('reflows at 320 CSS pixels even with a wide system font and larger text (WCAG 1.4.10, 1.4.12)', async ({
  page,
}) => {
  // Linux and some phones use wider fonts than the test machine; this simulates them.
  const screens = await seedAllScreens(page);
  await page.setViewportSize({ width: 320, height: 640 });
  for (const [name, url] of screens) {
    await openScreen(page, url);
    for (const font of ['Verdana', 'Courier New']) {
      await page.evaluate((font) => {
        document.documentElement.style.fontFamily = font;
        document.body.style.fontFamily = font;
        document.documentElement.style.fontSize = '18px';
      }, font);
      await test.step(`${name} in ${font}`, () => expectNoSideScroll(page));
    }
  }
});
