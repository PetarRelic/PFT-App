import { expect, test, type Page } from '@playwright/test';
import { logEverySet, moveDaysSoTodayIsTraining, onboardBeginner, uniqueEmail } from './journey';

/** The first row of the plan, this week or next, with a planned session of this name (GYM-01b). */
async function nextPlannedSession(page: Page, sessionName: string) {
  const planned = page.getByRole('listitem').filter({ has: page.getByText(sessionName, { exact: true }) }).filter({ hasText: 'Planned ·' });
  if ((await planned.count()) === 0) {
    await page.getByRole('button', { name: 'Next week' }).click();
    await expect(page.getByText(/^Week \d+$/)).toBeVisible();
  }
  return planned.first();
}

test('E2E-3, E2E-4: a beginner logs today\'s session offline, it syncs when back online, and the next session suggests more weight', async ({
  page,
  context,
}) => {
  await onboardBeginner(page, uniqueEmail('gym'), '3');
  await moveDaysSoTodayIsTraining(page);

  await page.getByRole('button', { name: 'Today', exact: true }).click();
  const workoutCard = page.getByRole('region', { name: 'Training day' });
  const sessionName = (await workoutCard.getByRole('heading', { level: 2 }).textContent()) ?? '';
  await workoutCard.getByRole('button', { name: 'Start' }).click();
  await expect(page.getByRole('heading', { name: sessionName, level: 1 })).toBeVisible();

  await context.setOffline(true);
  await logEverySet(page, '40');
  await page.getByRole('button', { name: 'Finish' }).click();
  await expect(page.getByText('Saved on this phone, will sync')).toBeVisible();

  await context.setOffline(false);
  await expect(page.getByText('Saved', { exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Back to Today' }).click();
  await expect(page.getByText(/, done today$/)).toBeVisible();
  await page.reload();
  await expect(page.getByText(/, done today$/)).toBeVisible();

  await page.getByRole('button', { name: 'Plan', exact: true }).click();
  const nextSession = await nextPlannedSession(page, sessionName);
  await nextSession.getByText('Planned ·').click();
  await expect(nextSession.getByRole('listitem').first()).toContainText(/· (?!40 kg)\d+(\.\d+)? kg/);
});

test('E2E-5, GYM-03g: an own workout logged 2 days back, with a catalogue and an own exercise, is copied into a new own workout', async ({ page }) => {
  await onboardBeginner(page, uniqueEmail('own'));

  await page.getByRole('button', { name: 'Log my own workout' }).click();
  await page.getByRole('combobox', { name: 'Date' }).selectOption({ index: 2 });
  await page.getByRole('button', { name: 'Add exercise' }).click();
  await page.getByRole('searchbox', { name: 'Search exercises' }).fill('barbell bench');
  await page.getByRole('button', { name: 'Barbell bench press' }).click();
  await page.getByRole('textbox', { name: 'Set 1 weight in kg' }).fill('60');
  await page.getByRole('textbox', { name: 'Set 1 reps' }).fill('10');

  await page.getByRole('button', { name: 'Add exercise' }).click();
  await page.getByRole('searchbox', { name: 'Search exercises' }).fill('Sled push');
  await page.getByRole('button', { name: 'Add "Sled push" as my own exercise' }).click();
  await page.getByRole('textbox', { name: 'Set 1 weight in kg' }).fill('50');
  await page.getByRole('textbox', { name: 'Set 1 reps' }).fill('12');
  await page.getByRole('button', { name: 'Finish' }).click();
  await expect(page.getByText('Saved', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Back to Today' }).click();

  await page.getByRole('button', { name: 'Log my own workout' }).click();
  await page.getByRole('button', { name: 'Copy an earlier workout' }).click();
  await page.getByRole('button', { name: /Barbell bench press, Sled push/ }).click();

  await expect(page.getByText('Exercise 1 of 2')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Barbell bench press' })).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Set 1 weight in kg' })).toHaveValue('60');
  await page.getByRole('list', { name: 'All exercises' }).getByRole('button', { name: /Sled push/ }).click();
  await expect(page.getByRole('textbox', { name: 'Set 1 weight in kg' })).toHaveValue('50');
  await expect(page.getByRole('textbox', { name: 'Set 1 reps' })).toHaveValue('12');
});
