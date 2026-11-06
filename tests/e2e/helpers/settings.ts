// U14 (BR99.1): the language, the dark theme and [다시 읽기] are items of the [⚙ 설정] menu in
// the top bar (one Cloudscape ButtonDropdown); the item test ids are the earlier button ids.
// The end-to-end tests that pressed those buttons open the menu first through these helpers.
import type { Page } from '@playwright/test';

/** The [⚙ 설정] button. */
export const settingsButton = (page: Page) =>
  page.getByTestId('top-bar-settings').getByRole('button');

/** Opens the menu with the pointer. */
export async function openSettings(page: Page): Promise<void> {
  await settingsButton(page).click();
}

/** The items whose choice is saved to the server settings (language, theme). */
const SAVED_ITEMS = new Set(['top-bar-lang-ko', 'top-bar-lang-en', 'top-bar-theme']);

/**
 * Opens the menu and chooses the item with this test id. For a saved item it waits for the
 * settings save to answer, so a following page.goto reads the new value (without the wait a
 * fast reload could load the old theme - seen once on CI Node 24).
 */
export async function chooseSetting(page: Page, testId: string): Promise<void> {
  await openSettings(page);
  if (!SAVED_ITEMS.has(testId)) {
    await page.getByTestId(testId).click();
    return;
  }
  const saved = page.waitForResponse(
    (res) => res.request().method() !== 'GET' && new URL(res.url()).pathname === '/api/v1/settings',
  );
  await page.getByTestId(testId).click();
  await saved;
}

/**
 * With the focus on [⚙ 설정]: Enter opens the menu (the focus goes to the first item), the
 * arrow keys reach the item with this test id, Enter chooses it.
 */
export async function chooseSettingWithKeyboard(page: Page, testId: string): Promise<void> {
  await page.keyboard.press('Enter');
  for (let i = 0; i < 8; i += 1) {
    const there = await page.evaluate(
      (id) => document.activeElement?.closest(`[data-testid="${id}"]`) !== null,
      testId,
    );
    if (there) break;
    await page.keyboard.press('ArrowDown');
  }
  await page.keyboard.press('Enter');
}
