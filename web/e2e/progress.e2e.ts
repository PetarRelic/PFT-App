import { expect, test, type Page } from '@playwright/test';
import { onboardBeginner, uniqueEmail } from './journey';

const DAY_MS = 24 * 60 * 60 * 1000;
const WEIGH_IN_DAYS = 4;

/** Today in Belgrade as an ISO date (PROG-01b counts days in the user's time zone). */
function todayInBelgrade(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Belgrade' }).format(new Date());
}

function addDays(isoDate: string, days: number): string {
  return new Date(Date.parse(`${isoDate}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

/** CHK-1: the Mondays of the 3 finished weeks the check-in compares, oldest first. */
function lastThreeFinishedMondays(): string[] {
  const today = todayInBelgrade();
  const weekday = (new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7;
  const lastFinished = addDays(today, -weekday - 7);
  return [addDays(lastFinished, -14), addDays(lastFinished, -7), lastFinished];
}

async function openProgress(page: Page) {
  await page.getByRole('button', { name: 'Progress', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Progress', level: 1 })).toBeVisible();
}

async function logDay(page: Page, date: string, values: { weightKg?: string; waistCm?: string }) {
  await page.getByRole('button', { name: 'Log', exact: true }).click();
  const form = page.getByRole('form', { name: 'Log a day' });
  await form.getByLabel('Date').selectOption(date);
  if (values.weightKg) {
    await form.getByLabel('Weight').fill(values.weightKg);
  }
  if (values.waistCm) {
    await form.getByLabel('Waist').fill(values.waistCm);
  }
  await form.getByRole('button', { name: 'Save' }).click();
  await expect(form).toBeHidden();
}

/** 4 weigh-ins in each of the 3 finished weeks, one weight per week (CHK-2 needs 4). */
async function logThreeWeeks(page: Page, weeklyWeightsKg: string[]) {
  const mondays = lastThreeFinishedMondays();
  for (const [week, monday] of mondays.entries()) {
    for (let day = 0; day < WEIGH_IN_DAYS; day++) {
      await logDay(page, addDays(monday, day), { weightKg: weeklyWeightsKg[week] ?? '' });
    }
  }
}

test('E2E-6: backdated weights that barely move give the chart, the tiles and the log-food-first check-in', async ({ page }) => {
  await onboardBeginner(page, uniqueEmail('progress-flat'));
  await openProgress(page);

  await logThreeWeeks(page, ['95.2', '95.1', '95']);

  await expect(page.getByRole('img', { name: /Weight trend/ })).toBeVisible();
  await expect(page.getByText('Since start')).toBeVisible();
  await expect(page.getByText('Rate', { exact: true })).toBeVisible();
  await expect(page.getByText('Log your food for a week first').first()).toBeVisible();
});

test('E2E-7: weights falling more than 1% a week give +100 kcal, which Today shows once accepted', async ({ page }) => {
  await onboardBeginner(page, uniqueEmail('progress-fast'));
  await openProgress(page);

  await logThreeWeeks(page, ['97', '95.9', '94.8']);
  await expect(page.getByText('Eat 100 kcal more: 2,310 kcal a day.').first()).toBeVisible();
  await page.getByRole('button', { name: 'Accept' }).click();
  await expect(page.getByText('New target saved: 2,310 kcal a day.')).toBeVisible();

  await page.getByRole('button', { name: 'Today', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Your daily targets' })).toBeVisible();
  await expect(page.getByText(/2,310/).first()).toBeVisible();
});

test('E2E-8: logging a waist puts the waist reminder away', async ({ page }) => {
  await onboardBeginner(page, uniqueEmail('progress-waist'));
  await openProgress(page);
  const reminder = page.getByRole('region', { name: 'Measure your waist this week' });
  await expect(reminder).toBeVisible();

  await logDay(page, todayInBelgrade(), { waistCm: '100' });

  await expect(reminder).toBeHidden();
});
