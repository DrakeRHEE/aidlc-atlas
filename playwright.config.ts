import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { defineConfig, devices } from '@playwright/test';

export const E2E_PORT = 4781;
/**
 * U2: the app data folder of the end-to-end server - a temporary folder outside the
 * repository, emptied before every run, so the real app data folder is never touched.
 */
export const E2E_DATA_DIR = join(tmpdir(), 'aidlc-atlas-e2e-data');

// The web server is the real production path: build, then `npm run serve` on 127.0.0.1.
// The live "self" source is switched off so the tests read only the fixed demo records (BR3.3).
export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: false,
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report' }]],
  use: {
    baseURL: `http://127.0.0.1:${E2E_PORT}`,
    viewport: { width: 1280, height: 720 },
    locale: 'ko-KR',
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command:
      `rm -rf "${E2E_DATA_DIR}" && npm run build && ` +
      `ATLAS_DATA_DIR="${E2E_DATA_DIR}" ATLAS_DEMO_SELF=off ATLAS_PORT=${E2E_PORT} npm run serve`,
    url: `http://127.0.0.1:${E2E_PORT}/api/v1/health`,
    reuseExistingServer: false,
    timeout: 180_000,
    stdout: 'pipe',
    stderr: 'pipe',
  },
});
