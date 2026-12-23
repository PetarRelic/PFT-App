import { expect, test, type Page } from '@playwright/test';
import { expectNoViolations } from './accessibility';
import { deleteTodaysLog, onboardBeginner, openTab, setTimeToday, uniqueEmail } from './journey';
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
    await page.goBack();
    await expect(title(page, 'Today')).toBeVisible();
    await dinners(page).getByRole('button', { name: /^Add .* to dinner$/ }).first().click();
    await expect(page.getByText('Dinner · planned')).toBeVisible();
  });

  await test.step('ORG-3: Describe after Allow, and Back closes only the sheet', async () => {
    await openTab(page, 'Meals');
    await page.getByRole('button', { name: 'Describe', exact: true }).click();
    await page.getByRole('button', { name: 'Allow' }).click();
    await page.getByRole('textbox', { name: 'Describe your meal' }).fill('2 jaja i parče hleba');
    await page.getByRole('button', { name: 'Calculate' }).click();
    await expect(page.getByRole('dialog', { name: 'Check your meal' })).toBeVisible();
    await page.goBack();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(title(page, 'Meals')).toBeVisible();
  });

  await test.step('ORG-5: the appearance is changed on its own page', async () => {
    await openTab(page, 'Profile');
    await page.getByRole('button', { name: /^Appearance/ }).click();
    await page.getByRole('radio', { name: 'Dark' }).check();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expectNoViolations(page, 'Appearance');
  });

  await test.step('ORG-6: Back from the page to Profile, then to Today, also after a reload', async () => {
    await page.goBack();
    await expect(page.getByRole('button', { name: 'Appearance Dark' })).toBeVisible();
    await page.goBack();
    await expect(title(page, 'Today')).toBeVisible();
    await openTab(page, 'Progress');
    await expect(title(page, 'Progress')).toBeVisible();
    await page.reload();
    await expect(title(page, 'Today')).toBeVisible();
    await openTab(page, 'Meals');
    await expect(title(page, 'Meals')).toBeVisible();
    await page.goBack();
    await expect(title(page, 'Today')).toBeVisible();
  });
});
