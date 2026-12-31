import { defineConfig, devices } from '@playwright/test';

// Not the port of `pnpm dev`, so the tests never check another running server.
const port = '5273';
const url = `http://localhost:${port}`;

export default defineConfig({
  testDir: 'e2e',
  // The HTML reporter waits after a failure; `list` lets the command end.
  reporter: 'list',
  use: { baseURL: url },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'phone', use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    command: `pnpm dev:mock --port ${port} --strictPort`,
    url,
    reuseExistingServer: false,
  },
});
