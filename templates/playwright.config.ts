import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  timeout:  30_000,
  retries:  process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',

  use: {
    baseURL:       process.env.TEST_BASE_URL || '{{STAGING_URL}}',
    extraHTTPHeaders: {
      'Accept': 'application/json',
    },
    ignoreHTTPSErrors: true,
  },

  projects: [
    {
      name: 'unit',
      testMatch: '**/tests/unit/**/*.spec.ts',
      use: { /* no browser needed for unit tests */ },
    },
    {
      name: 'e2e',
      testMatch: '**/tests/e2e/**/*.spec.ts',
      use: { /* API-only tests — no browser needed */ },
    },
  ],
});
