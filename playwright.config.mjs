import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './browser',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  use: { browserName: 'chromium', headless: true, viewport: { width: 1280, height: 900 }, trace: 'retain-on-failure' }
});
