import { expect, test, type Page } from '@playwright/test';
import { expectNoViolations } from './accessibility';
import { deleteTodaysLog, expectOpenPages, goBackFrom, moveDaysSoTodayIsTraining, onboardBeginner, openLog, openProfile, openTab, setTimeToday, uniqueEmail } from './journey';
import { allowAiFoodLogging } from './support/entitlements';

const dinners = (page: Page) => page.getByRole('list', { name: 'Dinners' });
const title = (page: Page, name: string) => page.getByRole('heading', { level: 1, name, exact: true });

/** ORG-1e: the phone was locked for a while and the app is on screen again. */
async function comeBackAt(page: Page, utcTime: '12:00' | '18:00') {
  await setTimeToday(page, utcTime);
  await page.evaluate("document.dispatchEvent(new Event('visibilitychange'))");
}

test('E2E-30: a day with the tidied-up app, from the morning card to dinner, Describe, Appearance and Back to Today', async ({ page }) => {
  test.setTimeout(90_000);
  const email = uniqueEmail('redesign');
  await setTimeToday(page, '07:00');
  await onboardBeginner(page, email);
  await allowAiFoodLogging(email);
  await page.reload();
  await deleteTodaysLog(page);

  await test.step('ORG-1: sleep and weight with one Save', async () => {
    const morning = page.getByRole('form', { name: 'Good morning' });
    await morning.getByLabel('Hours slept').fill('7.5');
    await morning.getByLabel('Morning weight').fill('94.6');
    await morning.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByText('Slept 7.5 h, 94.6 kg')).toBeVisible();
  });

  await test.step('ORG-1e, ORG-2: in the evening the dinner row is open, with the same dinners as Meals', async () => {
    await expect(dinners(page)).toHaveCount(0);
    await comeBackAt(page, '18:00');
    await expect(dinners(page)).toBeVisible();
    const onToday = await dinners(page).getByRole('heading').allInnerTexts();
    await page.getByRole('button', { name: 'See all dinners' }).click();
    await expect(dinners(page)).toBeVisible();
    expect(await dinners(page).getByRole('heading').allInnerTexts()).toEqual(onToday);
    await goBackFrom(page, 1);
    await expect(title(page, 'Today')).toBeVisible();
    await dinners(page).getByRole('button', { name: /^Add .* to dinner$/ }).first().click();
    await expect(page.getByText('Dinner · planned')).toBeVisible();
  });

  await test.step('ORG-3: Describe after Allow, and Back closes only the sheet', async () => {
    await openTab(page, 'Food');
    await page.getByRole('button', { name: 'Describe', exact: true }).click();
    await page.getByRole('button', { name: 'Allow' }).click();
    await page.getByRole('textbox', { name: 'Describe your meal' }).fill('2 jaja i parče hleba');
    await page.getByRole('button', { name: 'Calculate' }).click();
    await expect(page.getByRole('dialog', { name: 'Check your meal' })).toBeVisible();
    await goBackFrom(page, 2);
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(title(page, 'Food')).toBeVisible();
  });

  await test.step('ORG-5: the appearance is changed on its own page', async () => {
    await openTab(page, 'Today');
    await openProfile(page);
    await page.getByRole('button', { name: /^Appearance/ }).click();
    await page.getByRole('radio', { name: 'Dark' }).check();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expectNoViolations(page, 'Appearance');
  });

  await test.step('ORG-6: Back from the page to Profile, then to Today, also after a reload', async () => {
    await goBackFrom(page, 2);
    await expect(page.getByRole('button', { name: 'Appearance Dark' })).toBeVisible();
    await goBackFrom(page, 1);
    await expect(title(page, 'Today')).toBeVisible();
    await openTab(page, 'Progress');
    await expect(title(page, 'Progress')).toBeVisible();
    await page.reload();
    await expect(title(page, 'Today')).toBeVisible();
    await openTab(page, 'Food');
    await expect(title(page, 'Food')).toBeVisible();
    await goBackFrom(page, 1);
    await expect(title(page, 'Today')).toBeVisible();
  });
});

test('E2E-31: waist and food from the Log button, the training days, Saved, and Profile back to the tab it was opened from', async ({ page }) => {
  test.setTimeout(90_000);
  await setTimeToday(page, '12:00');
  await onboardBeginner(page, uniqueEmail('four-tabs'));

  await test.step('ORG-7e, ORG-9c: the waist from the Log button puts the reminder away', async () => {
    const reminder = page.getByRole('region', { name: 'Measure your waist' });
    await expect(reminder).toBeVisible();
    await openLog(page, 'Waist');
    const form = page.getByRole('dialog', { name: 'Waist' });
    await form.getByRole('textbox', { name: 'Waist' }).fill('100');
    await form.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByRole('status').filter({ hasText: 'Saved' })).toBeVisible();
    await expect(reminder).toBeHidden();
    await expect(page.getByRole('region', { name: 'Sleep and weight' }).getByText(/95/)).toBeVisible();
  });

  await test.step('ORG-7d: a food goes to the meal I choose, from any tab', async () => {
    await openTab(page, 'Progress');
    await openLog(page, 'Search');
    const sheet = page.getByRole('dialog', { name: 'Log a food' });
    await sheet.getByLabel('Find a food').fill('egg');
    await sheet.getByRole('button', { name: /^Egg Jaje/ }).click();
    await expect(sheet.getByRole('combobox', { name: 'Meal' })).toHaveValue('BREAKFAST');
    await sheet.getByRole('combobox', { name: 'Meal' }).selectOption('LUNCH');
    await sheet.getByRole('button', { name: 'Add as eaten' }).click();
    await expect(sheet).toBeHidden();
    await openTab(page, 'Today');
    await expect(page.getByText('Lunch · eaten')).toBeVisible();
  });

  await test.step('ORG-8c: the number of days and the weekdays are saved together', async () => {
    await moveDaysSoTodayIsTraining(page);
    await expect(page.getByRole('button', { name: 'Start' })).toBeVisible();
    await page.reload();
    await openTab(page, 'Training');
    await page.getByRole('button', { name: 'Change training days' }).click();
    await expect(title(page, 'Training settings')).toBeVisible();
    await expect(page.getByRole('group', { name: 'Which days' }).getByRole('button', { pressed: true })).toHaveCount(3);
  });

  await test.step('ORG-10a: Saved has my foods, my meals and the day templates', async () => {
    await openTab(page, 'Food');
    await expectOpenPages(page, 1);
    await page.getByRole('button', { name: 'Saved', exact: true }).click();
    await expect(page.getByRole('tab')).toHaveText(['My foods', 'My meals', 'Day templates']);
    await goBackFrom(page, 2);
    await expect(title(page, 'Food')).toBeVisible();
  });

  await test.step('ORG-7a: Profile returns to the tab it was opened from', async () => {
    await openProfile(page);
    await expect(page.getByRole('button', { name: 'Log', exact: true })).toHaveCount(0);
    await page.getByRole('button', { name: 'Back', exact: true }).click();
    await expect(title(page, 'Food')).toBeVisible();
  });
});
