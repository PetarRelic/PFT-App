import { expect, test, type Page } from '@playwright/test';
import { moveDaysSoTodayIsTraining, onboardBeginner, uniqueEmail } from './journey';

/** PWA-3: the service worker has installed and controls the page, so the app works without a network. */
async function waitForServiceWorker(page: Page) {
  await page.waitForFunction('navigator.serviceWorker.controller !== null');
}

/** MED-5: all 10 pictures of the opened workout (5 exercises, 2 each) are in the picture cache. */
async function waitForCachedPictures(page: Page) {
  const cachedPictures = () => page.evaluate<number>("caches.open('pft-media-v1').then((cache) => cache.keys()).then((keys) => keys.length)");
  await expect.poll(cachedPictures).toBe(10);
}

test('E2E-20, TMR-1 to TMR-3, HOW-1, HOW-2, MED-5: offline, a ticked set starts the rest, Go shows the next set, and How to opens with its picture', async ({
  page,
  context,
}) => {
  await page.clock.install();
  await onboardBeginner(page, uniqueEmail('rest'), '3');
  await moveDaysSoTodayIsTraining(page);
  await page.getByRole('navigation', { name: 'Main' }).getByRole('button', { name: 'Today', exact: true }).click();
  await waitForServiceWorker(page);
  await page.getByRole('region', { name: 'Training day' }).getByRole('button', { name: 'Start' }).click();
  await waitForCachedPictures(page);

  await context.setOffline(true);
  await page.getByRole('textbox', { name: /weight in kg/ }).first().fill('40');
  await page.getByRole('button', { name: 'Mark set 1 done' }).first().click();
  const timer = page.getByRole('region', { name: 'Rest timer' });
  await expect(timer.getByRole('paragraph')).toHaveText('Rest 2:00');
  await expect(timer.getByText('2:00', { exact: true })).toBeVisible();
  await expect(timer.getByText('Next: set 2 of 4')).toBeVisible();

  await page.clock.fastForward('02:01');
  await expect(timer.getByRole('paragraph')).toHaveText('Go: set 2 of 4');
  await expect(timer.locator('span', { hasText: 'Go: set 2 of 4' })).toBeVisible();
  await timer.getByRole('button', { name: 'Close' }).click();
  await expect(timer).toBeHidden();

  await page.getByRole('button', { name: /^How to: / }).first().click();
  const sheet = page.getByRole('dialog', { name: /^How to: / });
  await expect(sheet.getByRole('list', { name: 'Steps' }).getByRole('listitem')).toHaveCount(4);
  await expect(sheet.getByRole('list', { name: 'Works' }).getByText('(main)')).toBeAttached();
  const picture = sheet.getByRole('img', { name: /picture 1 of 2$/ });
  await expect(picture).toBeVisible();
  await expect.poll(() => picture.evaluate((image: { complete: boolean; naturalWidth: number }) => image.complete && image.naturalWidth > 0)).toBe(true);
});
