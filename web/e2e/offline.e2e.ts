import { expect, test, type Page } from '@playwright/test';
import { logEverySet, moveDaysSoTodayIsTraining, onboardBeginner, uniqueEmail } from './journey';

/** PWA-3: the service worker has installed and controls the page, so a reload works without a network. */
async function waitForServiceWorker(page: Page) {
  await page.waitForFunction('navigator.serviceWorker.controller !== null');
}

test('E2E-13, PWA-3, PWA-5, PWA-7: Today opens offline from the last copy, a set is logged, and it is sent when back online', async ({
  page,
  context,
}) => {
  await onboardBeginner(page, uniqueEmail('offline'), '3');
  await moveDaysSoTodayIsTraining(page);
  await page.getByRole('navigation', { name: 'Main' }).getByRole('button', { name: 'Today', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Calories today' })).toBeVisible();
  await waitForServiceWorker(page);

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('status').filter({ hasText: /^Offline, showing data from \d{2}:\d{2}$/ })).toBeVisible();
  await expect(page.getByRole('form', { name: 'Quick weight entry' }).getByRole('button', { name: 'Save' })).toBeDisabled();

  const workoutCard = page.getByRole('region', { name: 'Training day' });
  await workoutCard.getByRole('button', { name: 'Start' }).click();
  await logEverySet(page, '40');
  await page.getByRole('button', { name: 'Finish' }).click();
  await expect(page.getByText('Saved on this phone, will sync')).toBeVisible();

  await context.setOffline(false);
  await expect(page.getByText('Saved', { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByText('Done today')).toBeVisible();
});
