import { expect, test, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { expectNoViolations } from './accessibility';
import { logEverySet, moveDaysSoTodayIsTraining, onboardBeginner, uniqueEmail } from './journey';

const APP_ORIGIN = 'http://localhost:4173';

async function openTab(page: Page, name: string) {
  await page.getByRole('navigation', { name: 'Main' }).getByRole('button', { name, exact: true }).click();
}

/** PRIV-03: every request the page makes, and every message the browser logs about a blocked one. */
function watchRequests(page: Page) {
  const hosts = new Set<string>();
  const blocked: string[] = [];
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (url.protocol.startsWith('http')) {
      hosts.add(url.origin);
    }
  });
  page.on('console', (message) => {
    if (/Content Security Policy/i.test(message.text())) {
      blocked.push(message.text());
    }
  });
  return { hosts, blocked };
}

test('E2E-16, PRIV-01: after logging a workout, a weight and a meal, the downloaded file holds all three and my email', async ({
  page,
}) => {
  test.setTimeout(120_000);
  const email = uniqueEmail('export');
  await onboardBeginner(page, email, '3');
  await moveDaysSoTodayIsTraining(page);

  await openTab(page, 'Today');
  const workoutCard = page.getByRole('region', { name: 'Training day' });
  await workoutCard.getByRole('button', { name: 'Start' }).click();
  await logEverySet(page, '40');
  await page.getByRole('button', { name: 'Finish' }).click();
  await expect(page.getByText('Saved', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Back to Today' }).click();

  await page.getByLabel('Morning weight').fill('94.6');
  await page.getByRole('form', { name: 'Quick weight entry' }).getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Saved' })).toBeVisible();

  await page.getByRole('button', { name: 'Pick Breakfast' }).click();
  await page.getByRole('button', { name: /^Add .* to breakfast$/ }).first().click();
  await expect(page.getByRole('button', { name: 'Mark eaten' })).toBeVisible();

  await openTab(page, 'Profile');
  const downloading = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download my data' }).click();
  const download = await downloading;

  expect(download.suggestedFilename()).toMatch(/^pft-export-\d{4}-\d{2}-\d{2}\.json$/);
  const exported = JSON.parse(await readFile(await download.path(), 'utf8')) as {
    account: { email: string };
    workouts: unknown[];
    dailyLogs: { weightKg?: number }[];
    foodEntries: { mealType: string }[];
  };
  expect(exported.account.email).toBe(email);
  expect(exported.workouts).toHaveLength(1);
  expect(exported.dailyLogs.map((log) => log.weightKg)).toContain(94.6);
  expect(exported.foodEntries.map((entry) => entry.mealType)).toContain('BREAKFAST');
});

test('E2E-17, PRIV-02b: the privacy notice is linked from sign-up and Profile, opens without login and passes the WCAG AA checks', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'privacy notice' }).click();
  await expect(page).toHaveURL(/\/privacy$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Privacy' })).toBeVisible();
  await expectNoViolations(page, 'privacy notice');

  await page.getByRole('link', { name: 'Back to the app' }).click();
  await onboardBeginner(page, uniqueEmail('privacy'));
  await openTab(page, 'Profile');
  await page.getByRole('link', { name: 'Privacy notice' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Privacy' })).toBeVisible();
});

test('E2E-18, PRIV-03, PROD-6: the app talks only to its own address, is served with the security headers and nothing is blocked', async ({
  page,
}) => {
  const { hosts, blocked } = watchRequests(page);

  const response = await page.goto('/');
  const headers = response?.headers() ?? {};
  expect(headers['content-security-policy']).toContain("default-src 'self'");
  expect(headers['x-content-type-options']).toBe('nosniff');
  expect(headers['x-frame-options']).toBe('DENY');
  expect(headers['referrer-policy']).toBe('same-origin');

  await onboardBeginner(page, uniqueEmail('trackers'));
  await openTab(page, 'Profile');
  await expect(page.getByRole('heading', { name: 'Your data' })).toBeVisible();

  expect([...hosts]).toEqual([APP_ORIGIN]);
  expect(blocked).toEqual([]);
});
