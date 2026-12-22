/* eslint-disable max-lines-per-function, complexity -- a straight-line measurement script, not app code */
/**
 * Performance check on the production build, mobile profile (Lighthouse-like throttling:
 * 4x slower CPU, 150 ms round trip, 1.6 Mbps down). Measures first and largest contentful
 * paint, layout shift and long tasks on a cold load, then the same screens with 10 vehicles
 * and 2,000 records. Needs `npm run build -w @tsugi/web` first. Run with `npm run perf`.
 *
 * Set PLAYWRIGHT_CHANNEL=msedge or chrome to use an installed browser.
 */
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { type Page, chromium } from '@playwright/test';
import { createExport, parseExport } from '@tsugi/schema';

const root = fileURLToPath(new URL('..', import.meta.url));
const PORT = 4176;
const URL_BASE = `http://127.0.0.1:${PORT}/`;

function bigData() {
  const vehicles = [],
    serviceItems = [],
    serviceRecords = [],
    registerEntries = [],
    issues = [],
    odometerReadings = [];
  for (let v = 0; v < 10; v++) {
    const vehicleId = `v${v}`;
    vehicles.push({
      id: vehicleId,
      type: v % 3 ? 'car' : 'motorcycle',
      make: 'Example Motors',
      model: `Model ${v}`,
      year: 2000 + v,
      baseline: { date: '2016-01-01', odometerKm: 10_000 },
    });
    for (let i = 0; i < 10; i++)
      serviceItems.push({
        id: `${vehicleId}-i${i}`,
        vehicleId,
        name: `Item ${i}`,
        category: 'engine',
        intervalKm: 5000 * (i + 1),
        intervalMonths: 6 * (i + 1),
      });
    for (let r = 0; r < 100; r++)
      serviceRecords.push({
        id: `${vehicleId}-r${r}`,
        vehicleId,
        itemId: `${vehicleId}-i${r % 10}`,
        date: day(r),
        odometerKm: 10_000 + r * 900,
        cost: 50 + r,
        currency: 'USD',
        notes: `Service note ${r}`,
      });
    for (let e = 0; e < 50; e++)
      registerEntries.push({
        id: `${vehicleId}-e${e}`,
        vehicleId,
        category: 'brake-fluid',
        spec: e % 2 ? 'DOT 4' : 'DOT 3',
        date: day(e * 2),
        odometerKm: 10_000 + e * 1800,
      });
    for (let k = 0; k < 20; k++)
      issues.push({
        id: `${vehicleId}-k${k}`,
        vehicleId,
        title: `Noise ${k}`,
        symptoms: 'Squeak from the wipers when it rains',
        createdAt: `${day(k * 5)}T08:00:00Z`,
        redFlags: { kind: 'none' },
        status: k % 3 ? 'resolved' : 'open',
      });
    for (let o = 0; o < 30; o++)
      odometerReadings.push({
        id: `${vehicleId}-o${o}`,
        vehicleId,
        date: day(o * 3),
        odometerKm: 10_000 + o * 3000,
      });
  }
  const envelope = createExport(
    {
      vehicles,
      serviceItems,
      serviceRecords,
      registerEntries,
      issues,
      odometerReadings,
      weeklyChecks: [],
      photos: [],
    } as never,
    { includePrivateDetails: true, includePhotos: false, now: new Date('2026-12-22T00:00:00Z') },
  );
  const json = JSON.stringify(envelope);
  const check = parseExport(json);
  if (!check.ok)
    throw new Error(`generated data is invalid: ${check.errors.slice(0, 3).join('; ')}`);
  const records =
    serviceRecords.length + registerEntries.length + issues.length + odometerReadings.length;
  return { json, records };
}

function day(n: number): string {
  return new Date(Date.UTC(2016, 0, 2) + n * 86_400_000 * 3).toISOString().slice(0, 10);
}

async function throttle(page: Page) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', {
    offline: false,
    latency: 150,
    downloadThroughput: (1.6 * 1024 * 1024) / 8,
    uploadThroughput: (750 * 1024) / 8,
  });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
}

async function vitals(page: Page) {
  return page.evaluate(
    () =>
      new Promise<{ fcp: number; lcp: number; cls: number; tbt: number }>((resolve) => {
        let lcp = 0,
          cls = 0,
          tbt = 0;
        new PerformanceObserver((l) => l.getEntries().forEach((e) => (lcp = e.startTime))).observe({
          type: 'largest-contentful-paint',
          buffered: true,
        });
        new PerformanceObserver((l) =>
          l.getEntries().forEach((e) => (cls += (e as unknown as { value: number }).value)),
        ).observe({ type: 'layout-shift', buffered: true });
        new PerformanceObserver((l) =>
          l.getEntries().forEach((e) => (tbt += Math.max(0, e.duration - 50))),
        ).observe({ type: 'longtask', buffered: true });
        setTimeout(() => {
          const fcp = performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? 0;
          resolve({ fcp, lcp, cls, tbt });
        }, 3000);
      }),
  );
}

async function timed(page: Page, url: string, ready: () => Promise<unknown>) {
  const start = Date.now();
  await page.goto(url);
  await ready();
  return Date.now() - start;
}

async function main() {
  const server = spawn(
    'npx',
    ['vite', 'preview', '--port', String(PORT), '--strictPort', '--bypass-lock'],
    { cwd: `${root}apps/web`, shell: true, stdio: 'ignore' },
  );
  await new Promise((r) => setTimeout(r, 4000));
  const channel = process.env.PLAYWRIGHT_CHANNEL;
  const browser = await chromium.launch(channel ? { channel } : {});
  const out: string[] = [];
  try {
    const context = await browser.newContext({
      viewport: { width: 412, height: 823 },
      deviceScaleFactor: 1.75,
      isMobile: true,
      hasTouch: true,
    });
    const page = await context.newPage();
    await throttle(page);
    let bytes = 0;
    page.on(
      'response',
      (r) =>
        void r
          .body()
          .then((b) => (bytes += b.length))
          .catch(() => undefined),
    );
    await page.goto(URL_BASE);
    const cold = await vitals(page);
    out.push(
      `Cold load, empty garage: FCP ${cold.fcp.toFixed(0)} ms, LCP ${cold.lcp.toFixed(0)} ms, CLS ${cold.cls.toFixed(3)}, TBT ${cold.tbt.toFixed(0)} ms, ${(bytes / 1024).toFixed(0)} KB transferred`,
    );

    const { json, records } = bigData();
    const file = join(root, 'apps/web/test-results/perf-export.json');
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, json);
    await page.goto(`${URL_BASE}#/settings`);
    page.once('dialog', (d) => void d.accept());
    const importStart = Date.now();
    await page.getByLabel('Export file to import').setInputFiles(file);
    await page
      .getByRole('status')
      .filter({ hasText: 'Imported 10 vehicles' })
      .waitFor({ timeout: 120_000 });
    out.push(
      `Import of 10 vehicles and ${records} records (${(json.length / 1024).toFixed(0)} KB): ${Date.now() - importStart} ms`,
    );

    await page.goto(URL_BASE);
    await page.reload();
    const warm = await vitals(page);
    out.push(
      `Reload with that data, garage: FCP ${warm.fcp.toFixed(0)} ms, LCP ${warm.lcp.toFixed(0)} ms, CLS ${warm.cls.toFixed(3)}, TBT ${warm.tbt.toFixed(0)} ms`,
    );
    const screens: [string, string, string][] = [
      ['garage', '#/', 'Model 9'],
      ['vehicle page', '#/vehicle/v0', "What's due next"],
      ['service history (100 records)', '#/vehicle/v0', 'Service history'],
      ['fluids & parts (50 entries)', '#/vehicle/v0/register', 'Fluids & parts'],
      ['issues (20)', '#/vehicle/v0/issues', 'Noise 0'],
      ['settings', '#/settings', 'Export data'],
    ];
    for (const [name, hash, text] of screens) {
      await page.goto('about:blank');
      const ms = await timed(page, `${URL_BASE}${hash}`, () =>
        page.getByText(text).first().waitFor({ timeout: 60_000 }),
      );
      out.push(`Open ${name}: ${ms} ms`);
    }
    await page.goto(`${URL_BASE}#/vehicle/v0`);
    await page.getByRole('button', { name: 'Log service' }).first().waitFor();
    const tap = Date.now();
    await page.getByRole('button', { name: 'Log service' }).first().click();
    await page.getByRole('dialog').waitFor();
    out.push(`Tap "Log service" to sheet open: ${Date.now() - tap} ms`);
  } finally {
    await browser.close();
    server.kill();
    if (process.platform === 'win32' && server.pid)
      spawn('taskkill', ['/pid', String(server.pid), '/T', '/F'], { stdio: 'ignore' });
  }
  process.stdout.write(`${out.join('\n')}\n`);
}

await main();
