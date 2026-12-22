import { defineConfig, devices } from '@playwright/test';

/**
 * End-to-end tests run against the production build (so the Content Security Policy and service
 * worker are real). Set PLAYWRIGHT_CHANNEL=msedge or chrome to use an installed browser instead
 * of Playwright's own Chromium.
 */
const channel = process.env.PLAYWRIGHT_CHANNEL;

export default defineConfig({
  testDir: './e2e',
  outputDir: './test-results',
  fullyParallel: false,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list']],
  use: {
    baseURL: 'http://127.0.0.1:4174',
    trace: 'off',
    screenshot: 'only-on-failure',
    ...(channel && { channel }),
  },
  projects: [
    { name: 'phone', use: { ...devices['Pixel 7'], ...(channel && { channel }) } },
    {
      name: 'desktop',
      // The main flows again at desktop size; photo, offline and axe checks run once, on phone.
      testIgnore: /(photos|offline|a11y)\.spec\.ts/,
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1280, height: 800 },
        ...(channel && { channel }),
      },
    },
  ],
  webServer: {
    // Its own build folder and port, so a preview you left running on 4173 is never tested
    // (or overwritten) by mistake.
    command:
      'npx vite build --outDir dist-e2e --emptyOutDir && npx vite preview --outDir dist-e2e --port 4174 --strictPort --bypass-lock',
    cwd: '.',
    url: 'http://127.0.0.1:4174',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
