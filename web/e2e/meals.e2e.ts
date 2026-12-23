import { expect, test, type Page } from '@playwright/test';
import { answerBody, answerGoal, answerTraining, createPlanAndSeeToday, next, signUp, uniqueEmail } from './journey';

const DAYS_TO_SAME_WEEKDAY = 7;

/** PRF-04e, PRF-04f: fish is disliked, but canned tuna in water is still eaten. */
async function onboardNoFishButTuna(page: Page, email: string) {
  await signUp(page, email);
  await answerBody(page);
  await answerGoal(page);
  await answerTraining(page);
  await page.getByRole('group', { name: 'Food groups you dislike' }).getByLabel('Fish').check();
  await page.getByLabel('Add a food you still eat, like canned tuna').fill('tuna');
  await page.getByRole('button', { name: /Canned tuna in water/ }).click();
  await expect(page.getByRole('button', { name: 'Remove Canned tuna in water' })).toBeVisible();
  await next(page, 5);
  await page.getByLabel('I have read and accept this').check();
  await next(page, 6);
  await createPlanAndSeeToday(page);
}

async function openMeals(page: Page) {
  await page.getByRole('button', { name: 'Food', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Calories left' })).toBeVisible();
}

function kcalLeft(page: Page) {
  return page.getByRole('region', { name: 'Calories left' }).locator('span').first().innerText();
}

test('E2E-9: with fish disliked and canned tuna allowed, lunch shows the tuna salad and not hake', async ({ page }) => {
  await onboardNoFishButTuna(page, uniqueEmail('meals-tuna'));
  await openMeals(page);

  await page.getByRole('tab', { name: 'Lunch' }).click();
  await expect(page.getByText('Filtered for you: no fish except canned tuna in water')).toBeVisible();
  await page.getByRole('button', { name: /Show all/ }).click();

  await expect(page.getByRole('heading', { name: 'Canned tuna and white bean salad' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Hake with Swiss chard and potatoes' })).toHaveCount(0);
});

test('E2E-10: a day is planned, eaten, saved as a template and fills the same day next week', async ({ page }) => {
  await onboardNoFishButTuna(page, uniqueEmail('meals-day'));
  await openMeals(page);
  const before = await kcalLeft(page);

  await page.getByRole('tab', { name: 'Lunch' }).click();
  await page.getByRole('button', { name: /^Add .* to lunch$/ }).first().click();
  await expect(page.getByRole('list', { name: 'In this meal' }).getByRole('listitem')).toHaveCount(1);
  await page.getByRole('tab', { name: 'Dinner' }).click();
  // ORG-2b: past the best dinners, which can come with a top-up as a second entry.
  await page.getByRole('region', { name: 'Suggestions' }).getByRole('button', { name: /^Add .* to dinner$/ }).first().click();
  await expect(page.getByRole('list', { name: 'In this meal' }).getByRole('listitem')).toHaveCount(1);
  expect(await kcalLeft(page)).not.toBe(before);

  await page.getByRole('button', { name: 'Mark eaten' }).click();
  await expect(page.getByRole('button', { name: 'Eaten', exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Search' }).click();
  const sheet = page.getByRole('dialog', { name: 'Log a food' });
  await sheet.getByLabel('Find a food').fill('egg');
  await sheet.getByRole('button', { name: /^Egg Jaje/ }).click();
  await sheet.getByLabel('Amount').fill('150');
  await sheet.getByRole('button', { name: 'Add as eaten' }).click();
  await expect(sheet).toBeHidden();
  await expect(page.getByRole('list', { name: 'In this meal' }).getByRole('listitem')).toHaveCount(2);

  await page.getByRole('button', { name: 'Saved', exact: true }).click();
  await page.getByRole('tab', { name: 'Day templates' }).click();
  const save = page.getByRole('button', { name: /^Save this day as my (training|rest) day$/ });
  const kind = (await save.innerText()).includes('training') ? 'training day' : 'rest day';
  await save.click();
  await expect(page.getByText(`Saved. Your next ${kind} starts with these meals.`)).toBeVisible();
  await page.getByRole('button', { name: 'Back', exact: true }).click();

  for (let day = 0; day < DAYS_TO_SAME_WEEKDAY; day++) {
    await page.getByRole('button', { name: 'Next day' }).click();
  }
  await expect(page.getByText(new RegExp(`Filled from your ${kind} template`, 'i'))).toBeVisible();
});
