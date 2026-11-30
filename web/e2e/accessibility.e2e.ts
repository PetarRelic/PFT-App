import { expect, test, type Page } from '@playwright/test';
import { expectNoViolations } from './accessibility';
import { answerBody, answerGoal, answerTraining, moveDaysSoTodayIsTraining, next, signUp, uniqueEmail, createPlanAndSeeToday } from './journey';

const THEMES = ['light', 'dark'] as const;

async function useTheme(page: Page, theme: (typeof THEMES)[number]) {
  await page.addInitScript((wanted) => localStorage.setItem('pft.theme', wanted), theme);
}

async function openTab(page: Page, name: string) {
  await page.getByRole('navigation', { name: 'Main' }).getByRole('button', { name, exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name })).toBeFocused();
}

for (const theme of THEMES) {
  test(`E2E-14, A11Y-1: every screen passes the WCAG AA checks in the ${theme} theme`, async ({ page }) => {
    test.setTimeout(120_000);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await useTheme(page, theme);
    await page.goto('/');
    await expect(page.getByRole('button', { name: 'Create account' }).last()).toBeVisible();
    await expectNoViolations(page, 'sign-up');
    await page.getByRole('tab', { name: 'Log in' }).click();
    await expectNoViolations(page, 'log in');

    await signUp(page, uniqueEmail(`a11y-${theme}`));
    await expectNoViolations(page, 'onboarding step 1');
    await answerBody(page);
    await expectNoViolations(page, 'onboarding step 2');
    await answerGoal(page);
    await expectNoViolations(page, 'onboarding step 3');
    await answerTraining(page, '3');
    await expectNoViolations(page, 'onboarding step 4');
    await next(page, 5);
    await expectNoViolations(page, 'onboarding step 5');
    await page.getByLabel('I have read and accept this').check();
    await next(page, 6);
    await expectNoViolations(page, 'onboarding summary');
    await createPlanAndSeeToday(page);
    await moveDaysSoTodayIsTraining(page);
    await expectNoViolations(page, 'Plan');

    await openTab(page, 'Today');
    await expect(page.getByRole('region', { name: 'Calories today' })).toBeVisible();
    await expectNoViolations(page, 'Today');

    await page.getByRole('button', { name: 'Start' }).click();
    await expect(page.getByRole('button', { name: 'Finish' }).or(page.getByRole('button', { name: 'Next exercise' }))).toBeVisible();
    await expectNoViolations(page, 'Workout');
    await page.getByRole('button', { name: 'Back', exact: true }).click();

    await openTab(page, 'Meals');
    await expectNoViolations(page, 'Meals');
    await page.getByRole('button', { name: 'Log other food' }).click();
    await expect(page.getByRole('dialog', { name: 'Log other food' })).toBeVisible();
    await expectNoViolations(page, 'Meals with a sheet open');
    await page.keyboard.press('Escape');

    await openTab(page, 'Progress');
    await expectNoViolations(page, 'Progress');
    await openTab(page, 'Profile');
    await expect(page.getByRole('heading', { name: 'Your targets' })).toBeVisible();
    await expectNoViolations(page, 'Profile');
  });
}
