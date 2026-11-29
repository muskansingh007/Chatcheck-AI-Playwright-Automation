import { defineConfig, devices } from '@playwright/test';
import 'dotenv/config';
import type { ChatCheckOptions } from './fixtures/chatbot.fixture';
import { BASE_URL } from './utils/env';

const isCI = !!process.env.CI;

// Tests that need no browser: API, security-API and pure-logic (unit) tests.
const NO_BROWSER = ['tests/api/**/*.spec.ts', 'tests/**/*.api.spec.ts', 'tests/**/*.unit.spec.ts'];

export default defineConfig<ChatCheckOptions>({
  testDir: './tests',
  outputDir: './reports/test-results',
  fullyParallel: true,
  forbidOnly: isCI, // fail CI if someone leaves test.only in the code
  retries: isCI ? 2 : 0, // retries expose flaky tests; failOnFlakyTests makes them visible
  failOnFlakyTests: isCI,
  workers: isCI ? 2 : undefined,
  timeout: 30_000,
  expect: { timeout: 7_000 },

  reporter: [
    ['list'],
    ['html', { outputFolder: 'reports/html', open: 'never' }],
    ['json', { outputFile: 'reports/playwright.json' }],
    ['junit', { outputFile: 'reports/junit.xml' }],
    ['./reporters/results-reporter.ts', { outputDir: 'reports' }], // feeds the dashboard
    ...(isCI ? ([['github']] as const) : []),
  ],

  use: {
    baseURL: BASE_URL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    minScore: Number(process.env.MIN_SCORE ?? 1),
  },

  projects: [
    { name: 'api', testMatch: NO_BROWSER },
    { name: 'chromium', use: { ...devices['Desktop Chrome'] }, testIgnore: NO_BROWSER },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] }, testIgnore: NO_BROWSER },
    { name: 'webkit', use: { ...devices['Desktop Safari'] }, testIgnore: NO_BROWSER },
    {
      name: 'mobile-chrome',
      use: { ...devices['Pixel 7'] },
      testMatch: 'tests/ui/**/*.spec.ts',
      testIgnore: NO_BROWSER,
    },
  ],

  // Starts the demo chatbot automatically (re-uses it locally if already running).
  webServer: {
    command: 'node chatbot-app/server.js',
    url: `${BASE_URL}/api/health`,
    reuseExistingServer: !isCI,
    timeout: 20_000,
  },
});
