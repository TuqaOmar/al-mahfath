import { defineConfig, devices } from '@playwright/test';

// E2E + accessibility suite for المحفظ.
// Default target is the live Vercel site; set BASE_URL=http://localhost:3000 to test a local `npm run dev`.
// Authenticated tests need TEST_USER_EMAIL / TEST_USER_PASSWORD (a dedicated test account, never a real student's).

const isCI = !!process.env.CI;
const baseURL = process.env.BASE_URL ?? 'https://al-mahfath.vercel.app';
const hasCreds = !!(process.env.TEST_USER_EMAIL && process.env.TEST_USER_PASSWORD);

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 2 : 0,
  workers: isCI ? '50%' : undefined,
  reporter: isCI
    ? [['blob'], ['github']]
    : [['html', { open: 'on-failure' }]],
  use: {
    baseURL,
    locale: 'ar',
    trace: isCI ? 'on-first-retry' : 'retain-on-failure',
    screenshot: 'only-on-failure',
    navigationTimeout: 30_000,
  },
  projects: [
    // Public pages and API: no login needed.
    { name: 'public', testMatch: 'tests/public/**/*.spec.ts', use: { ...devices['Desktop Chrome'] } },
    { name: 'public-mobile', testMatch: 'tests/public/**/*.spec.ts', use: { ...devices['Pixel 7'] } },

    // Signed-in tests run only when credentials are provided.
    ...(hasCreds
      ? [
          { name: 'setup', testMatch: 'setup/auth.setup.ts' },
          {
            name: 'app',
            testMatch: 'tests/app/**/*.spec.ts',
            use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 }, storageState: '.auth/user.json' },
            dependencies: ['setup'],
          },
        ]
      : []),
  ],
  webServer: baseURL.startsWith('http://localhost')
    ? { command: 'npm run dev', url: baseURL, reuseExistingServer: !isCI, timeout: 120_000 }
    : undefined,
});
