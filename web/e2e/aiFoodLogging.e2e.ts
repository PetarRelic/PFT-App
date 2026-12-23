import { expect, test, type Locator, type Page } from '@playwright/test';
import { expectNoViolations } from './accessibility';
import { onboardBeginner, openTab, uniqueEmail } from './journey';
import { allowAiFoodLogging } from './support/entitlements';

const TEXT = '2 jaja i parče hleba za doručak';

async function kcalLeft(page: Page): Promise<number> {
  const text = await page.getByRole('region', { name: 'Calories left' }).locator('span').first().innerText();
  return Number(text.replace(/[^\d]/g, ''));
}

async function openMeals(page: Page) {
  await openTab(page, 'Meals');
  await expect(page.getByRole('region', { name: 'Calories left' })).toBeVisible();
}

/**
 * A11Y-6: iPhone Safari gives a native select or date field its own size (padding outside the width, 28 px high),
 * so the date ran off the screen. Only a field without the native look keeps ours. Chromium can't show the overflow.
 */
async function expectOwnFieldSize(field: Locator) {
  await expect(field).toHaveCSS('appearance', 'none');
  const height = (await field.boundingBox())?.height ?? 0;
  expect(height).toBeGreaterThanOrEqual(48);
}

test('E2E-28: a meal in words becomes a draft, is edited, confirmed, counted today and saved as my meal', async ({ page }) => {
  test.setTimeout(90_000);
  const email = uniqueEmail('ai-food');
  await onboardBeginner(page, email);
  await test.step('ORG-3d: without AI logging there is only Scan and Search', async () => {
    await openMeals(page);
    await expect(page.getByRole('button', { name: 'Scan', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Describe', exact: true })).toHaveCount(0);
  });
  await allowAiFoodLogging(email);
  await page.reload();

  await openMeals(page);
  const before = await kcalLeft(page);
  await page.getByRole('button', { name: 'Describe', exact: true }).click();
  await expectNoViolations(page, 'Allow for the AI');
  await page.getByRole('dialog', { name: 'Describe a meal with AI' }).getByRole('button', { name: 'Allow' }).click();
  const sheet = page.getByRole('dialog', { name: 'Describe your meal' });
  await sheet.getByRole('textbox', { name: 'Describe your meal' }).fill(TEXT);
  await expectNoViolations(page, 'describe a meal');
  await sheet.getByRole('button', { name: 'Calculate' }).click();

  const draft = page.getByRole('dialog', { name: 'Check your meal' });
  await expect(draft.getByRole('listitem', { name: 'Jaja' }).getByText('AI estimate')).toBeVisible();
  await expect(draft.getByRole('combobox', { name: 'Meal' })).toHaveValue('BREAKFAST');
  await expectOwnFieldSize(draft.getByRole('combobox', { name: 'Meal' }));
  await expectOwnFieldSize(draft.getByLabel('Day'));
  await expectNoViolations(page, 'meal draft');
  await draft.getByLabel('Grams of Jaja').fill('200');
  await expect(draft.getByRole('region', { name: 'Total' }).getByText('366 kcal')).toBeVisible();
  await draft.getByRole('button', { name: 'Edit values of Beli hleb' }).click();
  await expectNoViolations(page, 'meal draft, values open');
  await draft.getByRole('button', { name: 'Edit values of Beli hleb' }).click();
  await draft.getByRole('button', { name: 'Confirm' }).click();

  await expect(draft.getByText('Logged to breakfast.')).toBeVisible();
  // The day reloads behind the sheet and its rows fade in; axe would report the half-faded colours.
  await expect(page.locator('ul[aria-label="In this meal"]').getByText('Jaja')).toBeVisible();
  await expectNoViolations(page, 'meal logged');
  await draft.getByLabel('Name').fill('Jaja i hleb');
  await draft.getByRole('button', { name: 'Save as my meal' }).click();
  await expect(draft.getByText('Saved to my meals')).toBeVisible();
  await draft.getByRole('button', { name: 'Done' }).click();
  expect(Math.abs((await kcalLeft(page)) - (before - 366))).toBeLessThanOrEqual(1);
  await expect(page.getByRole('list', { name: 'In this meal' }).getByText('Jaja')).toBeVisible();

  await page.getByRole('button', { name: 'My meals' }).click();
  await expect(page.getByText('Jaja i hleb')).toBeVisible();
  await page.getByRole('button', { name: 'Back to meals' }).click();
  await page.getByRole('button', { name: 'My foods' }).click();
  await expect(page.getByRole('list', { name: 'My foods' }).getByText('AI estimate')).toHaveCount(2);
});
