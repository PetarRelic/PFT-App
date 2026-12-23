import { expect, test, type Page } from '@playwright/test';
import { answerBody, answerGoal, answerTraining, createPlanAndSeeToday, next, signUp, uniqueEmail } from './journey';

/** A low-carb CAL-A person with four meals a day. */
async function onboardLowCarb(page: Page, email: string) {
  await signUp(page, email);
  await answerBody(page);
  await answerGoal(page);
  await answerTraining(page);
  await page.getByLabel(/^Low carb/).check();
  await next(page, 5);
  await page.getByLabel('I have read and accept this').check();
  await next(page, 6);
  await createPlanAndSeeToday(page);
}

async function openMeals(page: Page) {
  await page.getByRole('button', { name: 'Meals', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Calories left' })).toBeVisible();
}

async function planFirstBreakfast(page: Page) {
  await page.getByRole('tab', { name: 'Breakfast' }).click();
  await page.getByRole('button', { name: /^Add .* to breakfast$/ }).first().click();
  await expect(page.getByRole('list', { name: 'In this meal' }).getByRole('listitem')).toHaveCount(1);
}

/**
 * A lunch of 50 g olive oil, logged as eaten (442 kcal, no protein, no carbs): it leaves a large protein gap whatever
 * the day kind, so the suggested dinners come with a protein top-up (DIN-6).
 */
async function eatOliveOilForLunch(page: Page) {
  await page.getByRole('tab', { name: 'Lunch' }).click();
  await page.getByRole('button', { name: 'Search' }).click();
  const sheet = page.getByRole('dialog', { name: 'Log a food' });
  await sheet.getByLabel('Find a food').fill('olive');
  await sheet.getByRole('button', { name: /^Olive oil/ }).click();
  await sheet.getByLabel('Amount').fill('50');
  await sheet.getByRole('button', { name: 'Add as eaten' }).click();
  await expect(sheet).toBeHidden();
}

function kcalLeft(page: Page) {
  return page.getByRole('region', { name: 'Calories left' }).locator('span').first().innerText();
}

/**
 * E2E-19: works on any weekday, so the day can be a training or a rest day (weekday-dependent CI failures, 12 Dec 2026).
 * Lunch is logged as eaten, so the dinner row on Today opens at any time of day (DIN-10a).
 */
test('E2E-19: a low-carb user with breakfast planned and lunch eaten adds a suggested dinner with its top-up from Today', async ({ page }) => {
  await onboardLowCarb(page, uniqueEmail('dinner'));
  await openMeals(page);
  await planFirstBreakfast(page);
  await eatOliveOilForLunch(page);
  await expect(page.getByRole('list', { name: 'In this meal' }).getByRole('listitem')).toHaveCount(1);
  const before = await kcalLeft(page);

  await page.getByRole('button', { name: 'Today', exact: true }).click();
  const names = () => page.getByRole('list', { name: 'Dinners' }).getByRole('heading').allInnerTexts();
  await expect(page.getByRole('list', { name: 'Dinners' })).toBeVisible();
  const onToday = await names();

  await page.getByRole('button', { name: 'See all dinners' }).click();
  await expect(page.getByRole('tab', { name: 'Dinner' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('list', { name: 'Dinners' })).toBeVisible();
  expect(await names()).toEqual(onToday);

  const withTopUp = page.getByRole('list', { name: 'Dinners' }).getByRole('listitem').filter({ hasText: /With \d+ g / }).first();
  await withTopUp.getByRole('button', { name: /^Add .* to dinner$/ }).click();
  await expect(page.getByText('Dinner planned')).toBeVisible();
  await expect(page.getByRole('list', { name: 'In this meal' }).getByRole('listitem')).toHaveCount(2);
  expect(await kcalLeft(page)).not.toBe(before);
});
