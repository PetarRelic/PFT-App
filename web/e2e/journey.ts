import { expect, type Locator, type Page } from '@playwright/test';

/** Shared steps of the Playwright journeys. */

/** The CAL-A person: male, 35, 180 cm, 95 kg, moderate activity, goal 85 kg at 0.75% a week. */
const PASSWORD = 'squat-every-day';

export function uniqueEmail(testName: string): string {
  return `e2e-${testName}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@pft.test`;
}

/** A birth date that keeps the CAL-A person 35 whatever day the test runs. */
export function birthDateAged35(): string {
  const date = new Date();
  date.setFullYear(date.getFullYear() - 35);
  date.setMonth(date.getMonth() - 6);
  return date.toISOString().slice(0, 10);
}

export async function signUp(page: Page, email: string) {
  await page.goto('/');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Create account' }).last().click();
}

export async function logIn(page: Page, email: string) {
  await page.goto('/');
  await page.getByRole('tab', { name: 'Log in' }).click();
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Log in' }).click();
}

export async function next(page: Page, step: number) {
  await page.getByRole('button', { name: 'Next' }).click();
  await expect(page.getByRole('progressbar', { name: `Step ${step} of 6` })).toBeVisible();
}

export async function answerBody(page: Page) {
  await page.getByLabel('Male', { exact: true }).check();
  await page.getByLabel('Birth date').fill(birthDateAged35());
  await page.getByLabel('Height').fill('180');
  await page.getByLabel('Current weight').fill('95');
  await page.getByLabel(/Moderate/).check();
  await next(page, 2);
}

export async function answerGoal(page: Page) {
  await page.getByLabel('Goal weight').fill('85');
  await page.getByLabel(/Faster, 0.75%/).check();
  await expect(page.getByText('2,210 kcal')).toBeVisible();
  await next(page, 3);
}

export async function answerTraining(page: Page, daysPerWeek = '4') {
  await page.getByLabel(daysPerWeek, { exact: true }).check();
  await page.getByLabel(/Beginner/).check();
  await next(page, 4);
}

export async function answerFoodAndHealth(page: Page) {
  await next(page, 5);
  await page.getByLabel('I have read and accept this').check();
  await next(page, 6);
}

/** A beginner with the given training days who has finished onboarding and sees Today. */
export async function onboardBeginner(page: Page, email: string, daysPerWeek = '4') {
  await signUp(page, email);
  await answerBody(page);
  await answerGoal(page);
  await answerTraining(page, daysPerWeek);
  await answerFoodAndHealth(page);
  await createPlanAndSeeToday(page);
}

export async function createPlanAndSeeToday(page: Page) {
  await expect(page.getByText(/2,210/).first()).toBeVisible();
  await expect(page.getByText('162 g').first()).toBeVisible();
  await page.getByRole('button', { name: 'Create my plan' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Today' })).toBeVisible();
}

const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

/** GYM-02e: the weekday of today in Belgrade, 0 for Monday. */
function todayInBelgrade(): number {
  const name = new Intl.DateTimeFormat('en-US', { weekday: 'long', timeZone: 'Europe/Belgrade' }).format(new Date());
  return WEEKDAYS.indexOf(name);
}

const TRAINING_DAY_OFFSETS = [0, 2, 4];

/** Today and two days apart after it, so no two full-body days follow each other (SPL-3). */
function trainingDaysWithToday(): string[] {
  const today = todayInBelgrade();
  return TRAINING_DAY_OFFSETS.map((offset) => WEEKDAYS[(today + offset) % 7] ?? 'Monday');
}

/** DAT-1: today's place among the moved training days of its Monday-first week, so Saturday is 3 of 3. */
export function todaysSessionOfWeek(): number {
  const today = todayInBelgrade();
  const earlierInWeek = TRAINING_DAY_OFFSETS.filter((offset) => (today + offset) % 7 < today);
  return earlierInWeek.length + 1;
}

/** ORG-8c: picks three training days, today one of them, whatever weekday the test runs. */
export async function moveDaysSoTodayIsTraining(page: Page) {
  await openTab(page, 'Training');
  await page.getByRole('button', { name: 'Training settings' }).click();
  const wanted = trainingDaysWithToday();
  await page.getByRole('group', { name: 'Days a week' }).getByRole('button', { name: String(wanted.length) }).click();
  for (const day of WEEKDAYS) {
    await setPressed(page.getByRole('group', { name: 'Which days' }).getByRole('button', { name: day }), wanted.includes(day));
  }
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Saved. Your new daily target is' })).toBeVisible();
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await expect(page.getByRole('list', { name: /^Week/ })).toBeVisible();
}

async function setPressed(toggle: Locator, wanted: boolean) {
  if (((await toggle.getAttribute('aria-pressed')) === 'true') !== wanted) {
    await toggle.click();
  }
}

/** Fills every set's weight, exercise by exercise, until the last one (where Finish is). */
export async function logEverySet(page: Page, weightKg: string) {
  for (;;) {
    const weights = page.getByRole('textbox', { name: /weight in kg/ });
    await expect(weights.first()).toBeVisible();
    for (const weight of await weights.all()) {
      await weight.fill(weightKg);
    }
    const nextExercise = page.getByRole('button', { name: 'Next exercise' });
    if (!(await nextExercise.isVisible())) {
      return;
    }
    await nextExercise.click();
  }
}

/** ORG-1a: a fixed time today, in UTC; Belgrade is one or two hours ahead, so 07:00 is morning and 18:00 is evening. */
export async function setTimeToday(page: Page, utcTime: '07:00' | '12:00' | '18:00') {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Belgrade' }).format(new Date());
  await page.clock.setFixedTime(new Date(`${today}T${utcTime}:00Z`));
}

export async function openTab(page: Page, name: string) {
  await page.getByRole('navigation', { name: 'Main' }).getByRole('button', { name, exact: true }).click();
}

/** ORG-6a: the browser's history catches up a moment after a tab, a page on it or a sheet opens or closes. */
export async function expectOpenPages(page: Page, count: number) {
  await expect.poll(() => page.evaluate('history.state?.pftBack ?? 0')).toBe(count);
}

/** Goes Back as a person does: after the screen and the history have settled. */
export async function goBackFrom(page: Page, openPages: number) {
  await expectOpenPages(page, openPages);
  await page.goBack();
}

/** ORG-7a: opens Profile from the icon at the top of the tab. */
export async function openProfile(page: Page) {
  await page.getByRole('button', { name: 'Profile', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Profile' })).toBeFocused();
}

/** ORG-5a: opens one page of Profile, from the tab I am on. */
export async function openProfilePage(page: Page, row: string) {
  await openProfile(page);
  await page.getByRole('button', { name: new RegExp(`^${row}`) }).click();
  await expect(page.getByRole('heading', { level: 1, name: row })).toBeFocused();
}

/** ORG-7c: opens one row of the Log button's sheet. */
export async function openLog(page: Page, row: 'Describe' | 'Scan' | 'Search' | 'Sleep and weight' | 'Waist' | 'Steps' | 'My own workout') {
  await page.getByRole('button', { name: 'Log', exact: true }).click();
  await page.getByRole('dialog', { name: 'What do you want to log?' }).getByRole('button', { name: new RegExp(`^${row}`) }).click();
}

/** ORG-7e: opens the full log form, for any of the last 30 days. */
export async function openDayForm(page: Page): Promise<Locator> {
  await openLog(page, 'Sleep and weight');
  await page.getByRole('button', { name: 'Another day' }).click();
  return page.getByRole('form', { name: 'Log a day' });
}

/** ORG-1a: the weight from the questionnaire counts for the day of sign-up. Without it the morning card shows. */
export async function deleteTodaysLog(page: Page) {
  await openTab(page, 'Today');
  await page.getByRole('button', { name: 'Edit sleep and weight' }).click();
  await page.getByRole('button', { name: 'Another day' }).click();
  await page.getByRole('form', { name: 'Log a day' }).getByRole('button', { name: 'Delete' }).click();
  await expect(page.getByRole('form', { name: 'Good morning' })).toBeVisible();
}
