// U21 (BR132.2, NFR7.213, cicd-pipeline.md risk item M-1): the shell navigation starts
// COLLAPSED below 1600px, and the e2e default viewport (1280) is inside that band - so every
// test that uses a link inside [data-testid="shell-navigation"] opens the drawer first through
// this helper (already-open navigation is left alone). The default viewport is NOT raised: the
// 1280 band itself stays what the tests exercise.
import type { Page } from '@playwright/test';

/** Cloudscape AppLayout's navigation open trigger (the [≡] button; hashed class, stable prefix). */
const NAVIGATION_TOGGLE = 'button[class*="awsui_navigation-toggle_"]';

/** Opens the shell navigation when it is collapsed; does nothing when it is already open. */
export async function ensureNavigationOpen(page: Page): Promise<void> {
  const navigation = page.getByTestId('shell-navigation');
  if (await navigation.isVisible()) return;
  await page.locator(NAVIGATION_TOGGLE).click();
  await navigation.waitFor({ state: 'visible' });
}
