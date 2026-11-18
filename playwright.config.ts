import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { defineConfig, devices } from '@playwright/test';

export const E2E_PORT = 4781;
/**
 * U2: the app data folder of the end-to-end server - a temporary folder outside the
 * repository, emptied before every run, so the real app data folder is never touched.
 */
export const E2E_DATA_DIR = join(tmpdir(), 'aidlc-atlas-e2e-data');
/**
 * U33 (BR337.2, reliability-design.md section 7, infrastructure-specification.md section 4): the
 * second end-to-end server, the only one with the test-only fake briefing switch. It serves the
 * dist/ the first server built, from its own temporary app data folder, in sample mode.
 * U36 (BR368.8, infrastructure-specification.md section 4): the first server is sample mode (the
 * fixed sample briefings, no outside call); the second one simulates the real-mode controls (off
 * by default, consent, preview, count) over the fake port. The specs that use it switch the
 * simulation on and off around each test (tests/e2e/helpers/briefing.ts).
 */
export const E2E_BRIEFING_PORT = 4782;
export const E2E_BRIEFING_DATA_DIR = join(tmpdir(), 'aidlc-atlas-e2e-briefing-data');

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
  // Playwright starts the servers of the list one after the other (the first one's health answer
  // comes before the second command runs), so the second one finds the first one's build.
  webServer: [
    {
      command:
        `rm -rf "${E2E_DATA_DIR}" && npm run build && ` +
        `ATLAS_DATA_DIR="${E2E_DATA_DIR}" ATLAS_DEMO_SELF=off ATLAS_PORT=${E2E_PORT} npm run serve`,
      url: `http://127.0.0.1:${E2E_PORT}/api/v1/health`,
      reuseExistingServer: false,
      timeout: 180_000,
      stdout: 'pipe',
      stderr: 'pipe',
    },
    {
      command:
        `rm -rf "${E2E_BRIEFING_DATA_DIR}" && ATLAS_DATA_DIR="${E2E_BRIEFING_DATA_DIR}" ` +
        `ATLAS_DEMO_SELF=off ATLAS_PORT=${E2E_BRIEFING_PORT} ATLAS_E2E_FAKE_BRIEFING=1 npm run serve`,
      url: `http://127.0.0.1:${E2E_BRIEFING_PORT}/api/v1/health`,
      reuseExistingServer: false,
      timeout: 60_000,
      stdout: 'pipe',
      stderr: 'pipe',
    },
  ],
});
