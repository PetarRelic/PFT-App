import { expect, test } from '@playwright/test';
import {
  answerBody,
  answerFoodAndHealth,
  answerGoal,
  answerTraining,
  createPlanAndSeeToday,
  logIn,
  signUp,
  uniqueEmail,
} from './journey';

test('E2E-1: a new user signs up, answers all six steps, sees the CAL-A targets and lands on Today', async ({ page }) => {
  await signUp(page, uniqueEmail('journey'));
  await expect(page.getByRole('progressbar', { name: 'Step 1 of 6' })).toBeVisible();

  await answerBody(page);
  await answerGoal(page);
  await answerTraining(page);
  await answerFoodAndHealth(page);
  await createPlanAndSeeToday(page);

  await page.reload();
  await expect(page.getByRole('heading', { name: 'Your daily targets' })).toBeVisible();
});

test('E2E-2: a journey stopped after step 3 continues at step 4 after a new login, with steps 1 to 3 kept', async ({
  page,
  context,
}) => {
  const email = uniqueEmail('resume');
  await signUp(page, email);
  await answerBody(page);
  await answerGoal(page);
  await answerTraining(page);

  await context.clearCookies();
  await logIn(page, email);

  await expect(page.getByRole('progressbar', { name: 'Step 4 of 6' })).toBeVisible();
  await page.getByRole('button', { name: 'Back' }).click();
  await expect(page.getByLabel('4', { exact: true })).toBeChecked();
  await page.getByRole('button', { name: 'Back' }).click();
  await expect(page.getByLabel('Goal weight')).toHaveValue('85');
  await page.getByRole('button', { name: 'Back' }).click();
  await expect(page.getByLabel('Height')).toHaveValue('180');
});
