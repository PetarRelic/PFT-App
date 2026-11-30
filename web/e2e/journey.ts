import { expect, type Page } from '@playwright/test';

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
  await expect(page.getByRole('heading', { name: 'Your daily targets' })).toBeVisible();
}
