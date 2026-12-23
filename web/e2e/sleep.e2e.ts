import { expect, test, type Page } from '@playwright/test';
import { expectNoViolations } from './accessibility';
import { deleteTodaysLog, onboardBeginner, openTab, setTimeToday, uniqueEmail } from './journey';

const DAY_MS = 24 * 60 * 60 * 1000;

function todayInBelgrade(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Belgrade' }).format(new Date());
}

function addDays(isoDate: string, days: number): string {
  return new Date(Date.parse(`${isoDate}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

function lastFinishedMonday(): string {
  const today = todayInBelgrade();
  const weekday = (new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7;
  return addDays(today, -weekday - 7);
}

async function logSleep(page: Page, date: string, hours: string, quality: string) {
  await page.getByRole('button', { name: 'Log', exact: true }).click();
  const form = page.getByRole('form', { name: 'Log a day' });
  await form.getByLabel('Date').selectOption(date);
  await form.getByLabel('Weight').fill('');
  await form.getByLabel('Hours slept').fill(hours);
  await form.getByRole('button', { name: quality }).click();
  await form.getByRole('button', { name: 'Save' }).click();
  await expect(form).toBeHidden();
}

test('E2E-25, ORG-1b: last night and the weight are logged on Today with one Save, and past nights are averaged in the weekly summary', async ({ page }) => {
  await onboardBeginner(page, uniqueEmail('sleep'));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await setTimeToday(page, '07:00');
  await page.reload();
  await deleteTodaysLog(page);

  const card = page.getByRole('form', { name: 'Good morning' });
  await card.getByLabel('Hours slept').fill('7.25');
  await card.getByRole('button', { name: '4, good' }).click();
  await card.getByLabel('Morning weight').fill('94.6');
  await expectNoViolations(page, 'Today with the morning card');
  await card.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Slept 7.25 h, 94.6 kg')).toBeVisible();
  await expect(card).toBeHidden();

  await openTab(page, 'Progress');
  await page.getByRole('button', { name: 'Log', exact: true }).click();
  const form = page.getByRole('form', { name: 'Log a day' });
  await expect(form.getByLabel('Weight')).toHaveValue('94.6');
  await expect(form.getByLabel('Hours slept')).toHaveValue('7.25');
  await expect(form.getByRole('button', { name: '4, good' })).toHaveAttribute('aria-pressed', 'true');
  await expectNoViolations(page, 'the log form with sleep');
  await form.getByRole('button', { name: 'Cancel' }).click();

  const monday = lastFinishedMonday();
  await logSleep(page, monday, '7.5', '4, good');
  await logSleep(page, addDays(monday, 1), '6.5', '3, okay');

  await expect(page.getByText('7 h a night, quality 3.5 (2 of 7 nights)')).toBeVisible();
});
