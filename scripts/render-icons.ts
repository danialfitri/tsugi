/**
 * Renders the PNG app icons from our own SVG files with a headless browser, so the PNGs can be
 * rebuilt at any time: `npm run icons`. Set PLAYWRIGHT_CHANNEL=msedge to use an installed browser.
 */
import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const PUBLIC = 'apps/web/public';
const OUTPUTS = [
  { svg: 'icon.svg', file: 'icons/icon-192.png', size: 192 },
  { svg: 'icon.svg', file: 'icons/icon-512.png', size: 512 },
  { svg: 'icon-maskable.svg', file: 'icons/icon-maskable-512.png', size: 512 },
  { svg: 'icon-maskable.svg', file: 'icons/apple-touch-icon.png', size: 180 },
];

const channel = process.env.PLAYWRIGHT_CHANNEL;
const browser = await chromium.launch(channel ? { channel } : {});
for (const { svg, file, size } of OUTPUTS) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  const markup = readFileSync(`${PUBLIC}/${svg}`, 'utf8');
  await page.setContent(
    `<style>html,body{margin:0;background:transparent}svg{display:block;width:${size}px;height:${size}px}</style>${markup}`,
  );
  await page.screenshot({ path: `${PUBLIC}/${file}`, omitBackground: true });
  await page.close();
  console.log(`${file} (${size}px)`);
}
await browser.close();
