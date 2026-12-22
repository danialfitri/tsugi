import { type PlaywrightTestProject, defineConfig, devices } from '@playwright/test';

/**
 * End-to-end tests run against the production build (so the Content Security Policy and service
 * worker are real).
 *
 * Browsers: set E2E_BROWSERS to a comma list of chromium, firefox and webkit (default chromium).
 * CI runs each in its own job. Set PLAYWRIGHT_CHANNEL=msedge or chrome to run the Chromium
 * projects in an installed browser instead of Playwright's own Chromium.
 *
 * Sizes: every browser runs the flows at four sizes. The heavier checks (accessibility, photos,
 * offline and update, data safety, security) run once per browser, at large-phone size.
 */
const channel = process.env.PLAYWRIGHT_CHANNEL;
const browsers = (process.env.E2E_BROWSERS ?? 'chromium').split(',').map((b) => b.trim());

const SIZES = {
  'small-phone': { width: 320, height: 640 },
  'large-phone': { width: 430, height: 932 },
  tablet: { width: 820, height: 1180 },
  desktop: { width: 1280, height: 800 },
} as const;
const HEAVY = /(photos|offline|a11y|standards|data)\.spec\.ts/;

const base = {
  chromium: devices['Desktop Chrome'],
  firefox: devices['Desktop Firefox'],
  webkit: devices['Desktop Safari'],
} as const;

function project(browser: keyof typeof base, size: keyof typeof SIZES): PlaywrightTestProject {
  const touch = size !== 'desktop';
  return {
    name: `${browser}-${size}`,
    ...(size !== 'large-phone' && { testIgnore: HEAVY }),
    use: {
      ...base[browser],
      viewport: SIZES[size],
      hasTouch: touch,
      // Firefox has no mobile emulation; it still gets the phone size and touch.
      ...(touch && browser !== 'firefox' && { isMobile: true }),
      ...(browser === 'chromium' && channel && { channel }),
    },
  };
}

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
  },
  projects: browsers.flatMap((b) =>
    (Object.keys(SIZES) as (keyof typeof SIZES)[]).map((s) => project(b as keyof typeof base, s)),
  ),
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
