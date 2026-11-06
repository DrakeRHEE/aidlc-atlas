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

/** Opens the menu and chooses the item with this test id. */
export async function chooseSetting(page: Page, testId: string): Promise<void> {
  await openSettings(page);
  await page.getByTestId(testId).click();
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
