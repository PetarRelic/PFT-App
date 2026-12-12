import { expect, test, type Page } from '@playwright/test';
import { expectNoViolations } from './accessibility';
import { onboardBeginner, uniqueEmail } from './journey';

const SYNC_URL = '/api/sync/steps';

async function openTab(page: Page, name: string) {
  await page.getByRole('navigation', { name: 'Main' }).getByRole('button', { name, exact: true }).click();
}

test('E2E-27: a step sync key from Profile sends steps like the iPhone shortcut; after Revoke it no longer works', async ({
  page,
  request,
}) => {
  await onboardBeginner(page, uniqueEmail('step-sync'));
  await openTab(page, 'Profile');

  await page.getByRole('button', { name: 'Create step sync key' }).click();
  const dialog = page.getByRole('dialog', { name: 'Your step sync key' });
  const key = (await dialog.locator('code').textContent()) ?? '';
  expect(key).toMatch(/^pft_steps_[A-Za-z0-9_-]{43}$/);
  await dialog.getByRole('button', { name: 'Done' }).click();
  await expect(page.getByText('Last sync: never')).toBeVisible();

  const synced = await request.post(SYNC_URL, { headers: { Authorization: `Bearer ${key}` }, data: { steps: 8123 } });
  expect(synced.status()).toBe(200);
  expect(await synced.json()).toMatchObject({ steps: 8123 });

  await openTab(page, 'Progress');
  await page.getByRole('button', { name: 'Log', exact: true }).click();
  await expect(page.getByRole('form', { name: 'Log a day' }).getByLabel('Steps')).toHaveValue('8123');
  await page.keyboard.press('Escape');

  await openTab(page, 'Profile');
  await expect(page.getByText(/^Last sync: today, \d{2}:\d{2}$/)).toBeVisible();
  await page.getByRole('button', { name: 'Revoke' }).click();
  await page.getByRole('button', { name: 'Yes, revoke' }).click();
  await expect(page.getByRole('button', { name: 'Create step sync key' })).toBeVisible();

  const refused = await request.post(SYNC_URL, { headers: { Authorization: `Bearer ${key}` }, data: { steps: 9000 } });
  expect(refused.status()).toBe(401);
});

test('E2E-27, SYNC-13: the setup guide opens without login, from the card, and passes the WCAG AA checks', async ({ page }) => {
  await page.goto('/help/step-sync');

  await expect(page.getByRole('heading', { level: 1, name: 'Step sync on iPhone' })).toBeVisible();
  await expect(page.getByText('http://localhost:4173/api/sync/steps')).toBeVisible();
  await expectNoViolations(page, 'Step sync guide');
});
