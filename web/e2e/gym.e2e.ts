import { expect, test, type Page } from '@playwright/test';
import { onboardBeginner, uniqueEmail } from './journey';

const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

/** GYM-02e: the weekday of today in Belgrade, 0 for Monday. */
function todayInBelgrade(): number {
  const name = new Intl.DateTimeFormat('en-US', { weekday: 'long', timeZone: 'Europe/Belgrade' }).format(new Date());
  return WEEKDAYS.indexOf(name);
}

/** Today and two days apart after it, so no two full-body days follow each other (SPL-3). */
function trainingDaysWithToday(): string[] {
  const today = todayInBelgrade();
  return [0, 2, 4].map((offset) => WEEKDAYS[(today + offset) % 7] ?? 'Monday');
}

async function moveDaysSoTodayIsTraining(page: Page) {
  await page.getByRole('button', { name: 'Plan', exact: true }).click();
  await page.getByRole('button', { name: 'Move days' }).click();
  const form = page.getByRole('group', { name: 'Move days' });
  const wanted = trainingDaysWithToday();
  for (const day of WEEKDAYS) {
    await form.getByRole('checkbox', { name: day }).setChecked(wanted.includes(day));
  }
  await form.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Training days moved.')).toBeVisible();
}

async function logEverySet(page: Page, weightKg: string) {
  for (;;) {
    const weights = page.getByRole('textbox', { name: /weight in kg/ });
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
  await page.reload();
  await expect(page.getByText('Done today')).toBeVisible();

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
