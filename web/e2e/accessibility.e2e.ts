import { expect, test, type Page } from '@playwright/test';
import { expectNoViolations } from './accessibility';
import { expectTapTargets } from './tapTargets';
import { answerBody, answerGoal, answerTraining, moveDaysSoTodayIsTraining, next, onboardBeginner, openDayForm, openLog, openProfile, setTimeToday, signUp, uniqueEmail, createPlanAndSeeToday, deleteTodaysLog } from './journey';

const THEMES = ['light', 'dark'] as const;
const MAX_TABS = 80;

async function useTheme(page: Page, theme: (typeof THEMES)[number]) {
  await page.addInitScript((wanted) => localStorage.setItem('pft.theme', wanted), theme);
}

/** A11Y-1 and ORG-11a for the screen as it is now. */
async function checkScreen(page: Page, screen: string) {
  await expectNoViolations(page, screen);
  await expectTapTargets(page, screen);
}

/** ORG-5a: the page behind each Profile row. */
const PROFILE_PAGES = [
  'Goal and pace',
  'Body data',
  'Food I eat',
  'Health',
  'Language',
  'Appearance',
  'Step sync',
  'Dinner ideas on Today',
  'Download my data',
  'Privacy and legal',
  'Delete account',
];

async function openTab(page: Page, name: string) {
  await page.getByRole('navigation', { name: 'Main' }).getByRole('button', { name, exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name })).toBeFocused();
}

for (const theme of THEMES) {
  test(`E2E-14, A11Y-1, ORG-11a: every screen has 48 px targets and passes the WCAG AA checks in the ${theme} theme`, async ({ page }) => {
    test.setTimeout(180_000);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await useTheme(page, theme);
    await page.goto('/');
    await expect(page.getByRole('button', { name: 'Create account' }).last()).toBeVisible();
    await checkScreen(page, 'sign-up');
    await page.getByRole('tab', { name: 'Log in' }).click();
    await checkScreen(page, 'log in');

    await signUp(page, uniqueEmail(`a11y-${theme}`));
    await checkScreen(page, 'onboarding step 1');
    await answerBody(page);
    await checkScreen(page, 'onboarding step 2');
    await answerGoal(page);
    await checkScreen(page, 'onboarding step 3');
    await answerTraining(page, '3');
    await checkScreen(page, 'onboarding step 4');
    await next(page, 5);
    await checkScreen(page, 'onboarding step 5');
    await page.getByLabel('I have read and accept this').check();
    await next(page, 6);
    await checkScreen(page, 'onboarding summary');
    await createPlanAndSeeToday(page);
    await moveDaysSoTodayIsTraining(page);
    await checkScreen(page, 'Training');
    await page.getByRole('list', { name: /^Week/ }).getByRole('button', { name: /Exercises: \d/ }).first().click();
    await checkScreen(page, 'Training with a day open');
    await page.getByRole('button', { name: 'Training settings' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Training settings' })).toBeVisible();
    await checkScreen(page, 'Training settings');

    await setTimeToday(page, '18:00');
    await openTab(page, 'Today');
    await expect(page.getByRole('list', { name: 'Dinners' })).toBeVisible();
    await checkScreen(page, 'Today in the evening');
    await setTimeToday(page, '07:00');
    await page.reload();
    await deleteTodaysLog(page);
    await expect(page.getByRole('region', { name: 'Calories today' })).toBeVisible();
    await page.getByRole('button', { name: 'Show exercises' }).click();
    await checkScreen(page, 'Today in the morning');

    await page.getByRole('button', { name: 'Start' }).click();
    await expect(page.getByRole('button', { name: 'Finish' }).or(page.getByRole('button', { name: 'Next exercise' }))).toBeVisible();
    await checkScreen(page, 'Workout');
    await page.getByRole('textbox', { name: 'Set 1 weight in kg' }).fill('40');
    await page.getByRole('button', { name: 'Mark set 1 done' }).click();
    await expect(page.getByRole('region', { name: 'Rest timer' })).toBeVisible();
    await checkScreen(page, 'Workout with the rest timer');
    await page.getByRole('button', { name: /^How to: / }).first().click();
    const howTo = page.getByRole('dialog', { name: /^How to: / });
    await expect(howTo).toBeVisible();
    await checkScreen(page, 'How to');
    await howTo.getByRole('button', { name: 'Close' }).click();
    await expect(howTo).toBeHidden();
    await page.getByRole('button', { name: 'Back', exact: true }).click();
    await page.getByRole('dialog', { name: 'Leave this workout?' }).getByRole('button', { name: 'Discard' }).click();

    await openTab(page, 'Food');
    await checkScreen(page, 'Meals');
    await page.getByRole('button', { name: 'Search' }).click();
    await expect(page.getByRole('dialog', { name: 'Log a food' })).toBeVisible();
    await checkScreen(page, 'Meals with a sheet open');
    await page.keyboard.press('Escape');
    await page.getByRole('tab', { name: 'Dinner' }).click();
    await expect(page.getByRole('list', { name: 'Dinners' })).toBeVisible();
    await checkScreen(page, 'Meals, dinner');
    await page.getByRole('button', { name: 'Saved', exact: true }).click();
    for (const name of ['My foods', 'My meals', 'Day templates']) {
      await page.getByRole('tab', { name }).click();
      await checkScreen(page, `Saved, ${name}`);
    }

    await openTab(page, 'Progress');
    await checkScreen(page, 'Progress');
    await page.getByRole('button', { name: 'Log', exact: true }).click();
    await expect(page.getByRole('dialog', { name: 'What do you want to log?' })).toBeVisible();
    await checkScreen(page, 'Log');
    await page.keyboard.press('Escape');
    for (const row of ['Sleep and weight', 'Waist', 'Steps'] as const) {
      await openLog(page, row);
      await expect(page.getByRole('button', { name: 'Another day' })).toBeVisible();
      await checkScreen(page, `Log, ${row}`);
      await page.keyboard.press('Escape');
    }
    const dayForm = await openDayForm(page);
    await expect(dayForm).toBeVisible();
    await checkScreen(page, 'Log, another day');
    await page.keyboard.press('Escape');
    await openProfile(page);
    await expect(page.getByRole('heading', { name: 'My targets' })).toBeVisible();
    await checkScreen(page, 'Profile');
    for (const name of PROFILE_PAGES) {
      await page.getByRole('button', { name: new RegExp(`^${name}`) }).click();
      await expect(page.getByRole('heading', { level: 1, name })).toBeFocused();
      await checkScreen(page, `Profile, ${name}`);
      await page.getByRole('button', { name: 'Back', exact: true }).click();
    }
  });
}

test('E2E-14, A11Y-9: on the Workout screen the step bar never covers the control that has focus', async ({ page }) => {
  await onboardBeginner(page, uniqueEmail('step-bar'), '3');
  await moveDaysSoTodayIsTraining(page);
  await openTab(page, 'Today');
  await page.getByRole('button', { name: 'Start' }).click();
  const nextExercise = page.getByRole('button', { name: 'Next exercise' });
  await expect(nextExercise).toBeVisible();
  const stepBar = nextExercise.locator('..');

  for (let presses = 0; presses < MAX_TABS; presses++) {
    await page.keyboard.press('Tab');
    const focused = page.locator(':focus');
    if (await stepBar.evaluate((bar, element) => bar.contains(element), await focused.elementHandle())) {
      return;
    }
    const control = await focused.boundingBox();
    const bar = await stepBar.boundingBox();
    if (!control || !bar) {
      throw new Error('The focused control or the step bar is not on screen');
    }
    expect(control.y + control.height, `"${await focused.textContent()}" ends above the step bar`).toBeLessThanOrEqual(bar.y);
  }
  throw new Error('Tab never reached the step bar');
});
