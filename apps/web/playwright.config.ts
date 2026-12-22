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
    baseURL: 'http://127.0.0.1:4173',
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
    command: 'npm run build && npm run preview',
    cwd: '.',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
