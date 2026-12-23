import { expect, test, type Locator, type Page } from '@playwright/test';
import { deleteTodaysLog, moveDaysSoTodayIsTraining, onboardBeginner, setTimeToday, todaysSessionOfWeek, uniqueEmail } from './journey';

const MAX_TABS = 80;

/** A11Y-3: presses Tab until the target has focus, so the test proves it can be reached by keyboard. */
async function tabTo(page: Page, target: Locator) {
  for (let presses = 0; presses < MAX_TABS; presses++) {
    if (await target.evaluate((element) => element === element.ownerDocument.activeElement)) {
      return;
    }
    await page.keyboard.press('Tab');
  }
  throw new Error(`Could not reach ${target} with Tab`);
}

/** In the morning, so the morning card shows whatever time the test runs (ORG-1a). */
async function onboardedOnATrainingDay(page: Page, name: string) {
  await setTimeToday(page, '07:00');
  await onboardBeginner(page, uniqueEmail(name), '3');
  await moveDaysSoTodayIsTraining(page);
  await deleteTodaysLog(page);
  await expect(page.getByRole('region', { name: 'Calories today' })).toBeVisible();
}

test('E2E-12, HOME-01: Today shows an eaten breakfast in the ring, bars and meals list, and saves the morning weight', async ({ page }) => {
  await onboardedOnATrainingDay(page, 'today');
  await expect(page.getByText(/· Week 1$/)).toBeVisible();
  await expect(page.getByText(`Training day · ${todaysSessionOfWeek()} of 3`, { exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Pick Breakfast' }).click();
  await expect(page.getByRole('tab', { name: 'Breakfast' })).toHaveAttribute('aria-selected', 'true');
  await page.getByRole('button', { name: /^Add .* to breakfast$/ }).first().click();
  await page.getByRole('button', { name: 'Mark eaten' }).click();
  await expect(page.getByRole('button', { name: 'Eaten', exact: true })).toBeVisible();

  await page.getByRole('navigation', { name: 'Main' }).getByRole('button', { name: 'Today', exact: true }).click();
  await expect(page.getByRole('img', { name: /^[\d,]+ of 2,\d{3} kcal eaten, [\d,]+ left$/ })).not.toHaveAccessibleName(/^0 of/);
  await expect(page.getByRole('meter', { name: 'Protein' })).not.toHaveAttribute('aria-valuenow', '0');
  await expect(page.getByText('Breakfast · eaten')).toBeVisible();

  await page.getByLabel('Morning weight').fill('94.6');
  await page.getByRole('form', { name: 'Good morning' }).getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Saved' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('region', { name: 'Sleep and weight' }).getByText('94.6 kg')).toBeVisible();
});

test('E2E-14, A11Y-3: the morning routine works with the keyboard alone', async ({ page }) => {
  await onboardedOnATrainingDay(page, 'keyboard');
  await page.locator('body').focus();

  await tabTo(page, page.getByLabel('Morning weight'));
  await page.keyboard.type('94.8');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('status').filter({ hasText: 'Saved' })).toBeVisible();

  await tabTo(page, page.getByRole('navigation', { name: 'Main' }).getByRole('button', { name: 'Meals', exact: true }));
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { level: 1, name: 'Meals' })).toBeFocused();
  await tabTo(page, page.getByRole('button', { name: /^Add .* to breakfast$/ }).first());
  await page.keyboard.press('Enter');
  await expect(page.getByRole('tab', { name: 'Lunch' })).toHaveAttribute('aria-selected', 'true');
  await tabTo(page, page.getByRole('tab', { name: 'Breakfast' }));
  await page.keyboard.press('Enter');
  await tabTo(page, page.getByRole('button', { name: 'Mark eaten' }));
  await page.keyboard.press('Space');
  await expect(page.getByRole('button', { name: 'Eaten', exact: true })).toBeVisible();

  await tabTo(page, page.getByRole('navigation', { name: 'Main' }).getByRole('button', { name: 'Today', exact: true }));
  await page.keyboard.press('Enter');
  await tabTo(page, page.getByRole('button', { name: 'Start' }));
  await page.keyboard.press('Enter');
  await tabTo(page, page.getByRole('textbox', { name: 'Set 1 weight in kg' }));
  await page.keyboard.type('40');
  await tabTo(page, page.getByRole('button', { name: 'Mark set 1 done' }));
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: /Set 1 done|set 1/i, pressed: true })).toBeVisible();
});
