import { expect, test, type Page } from '@playwright/test';
import { fileURLToPath } from 'node:url';
import { expectNoViolations } from './accessibility';
import { onboardBeginner, uniqueEmail } from './journey';
import { writeBarcodeVideo } from './support/barcodeVideo';

/** An EAN-13 with a valid check digit that the Open Food Facts stub does not know. */
const BARCODE = '8600043003055';
const CAMERA_VIDEO = writeBarcodeVideo(BARCODE, fileURLToPath(new URL('../test-results/fake-camera/barcode.y4m', import.meta.url)));
const LABEL_READ_TIMEOUT_MS = 90_000;

test.use({
  permissions: ['camera'],
  launchOptions: { args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-video-capture=${CAMERA_VIDEO}`] },
});

/** SCN-a as a printed nutrition table, in the middle of the photo where the default crop box is. */
const SCN_A_LABEL = `
  <div style="padding:120px 140px;background:#fff;font:600 40px/1.5 Arial,sans-serif;color:#000;width:900px">
    <div style="font-size:44px;margin-bottom:12px">Nutritivna vrednost na 100 g</div>
    <div>Energetska vrednost 1046 kJ / 250 kcal</div>
    <div>Masti 12 g</div>
    <div>od kojih zasićene masne kiseline 7,5 g</div>
    <div>Ugljeni hidrati 3,2 g</div>
    <div>od kojih šećeri 3,2 g</div>
    <div>Proteini 32 g</div>
    <div>So 1,1 g</div>
  </div>`;

async function photoOfLabel(page: Page): Promise<Buffer> {
  const camera = await page.context().newPage();
  await camera.setContent(SCN_A_LABEL);
  const photo = await camera.locator('div').first().screenshot({ type: 'png' });
  await camera.close();
  return photo;
}

/** The Check form's fields; the Meals day behind the Scan screen is hidden but still in the page. */
function field(page: Page, name: string) {
  return page.getByRole('textbox', { name, exact: true });
}

async function kcalLeft(page: Page): Promise<number> {
  const text = await page.getByRole('region', { name: 'Calories left' }).locator('span').first().innerText();
  return Number(text.replace(/[^\d]/g, ''));
}

async function openScanFromLogOtherFood(page: Page) {
  await page.getByRole('button', { name: 'Log other food' }).click();
  await page.getByRole('dialog', { name: 'Log other food' }).getByRole('button', { name: 'Scan' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Scan a food' })).toBeVisible();
}

test('E2E-22: a barcode nobody knows, then the label read on the phone, saved, logged, and found again by the next scan', async ({ page }) => {
  test.setTimeout(180_000);
  await onboardBeginner(page, uniqueEmail('scanning'));
  await page.getByRole('navigation', { name: 'Main' }).getByRole('button', { name: 'Meals', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Calories left' })).toBeVisible();
  const before = await kcalLeft(page);

  await openScanFromLogOtherFood(page);
  await expect(page.getByText(`${BARCODE} is not in Open Food Facts yet. Take a photo of the nutrition table instead.`)).toBeVisible({ timeout: 20_000 });
  await page.getByLabel('Pick from gallery').setInputFiles({ name: 'label.png', mimeType: 'image/png', buffer: await photoOfLabel(page) });
  await expect(page.getByText('Read on your phone. The photo is not uploaded.')).toBeVisible();
  await expectNoViolations(page, 'scan label photo');
  await page.getByRole('button', { name: 'Read the table' }).click();

  await expect(field(page, 'Energy')).toHaveValue('250', { timeout: LABEL_READ_TIMEOUT_MS });
  await expect(field(page, 'Protein')).toHaveValue('32');
  await expect(field(page, 'Fat')).toHaveValue('12');
  await expect(field(page, 'Carbohydrate')).toHaveValue('3.2');
  await field(page, 'Name').fill('Protein tortilla');
  await expect(page.getByText(`Barcode ${BARCODE} is saved with it, so the next scan finds it.`)).toBeVisible();
  await expectNoViolations(page, 'scan check');
  await page.getByRole('button', { name: 'Save to my foods' }).click();

  const sheet = page.getByRole('dialog', { name: 'Log other food' });
  await expect(sheet.getByText('Protein tortilla')).toBeVisible();
  await sheet.getByLabel('Amount').fill('50');
  await sheet.getByRole('button', { name: 'Add as eaten' }).click();
  await expect.poll(() => kcalLeft(page)).toBe(before - 125);

  await openScanFromLogOtherFood(page);
  await expect(page.getByRole('dialog', { name: 'Log other food' }).getByText('Protein tortilla')).toBeVisible({ timeout: 20_000 });
});

test('SRC-1, A11Y-1: the sources and licences page opens without logging in', async ({ page }) => {
  await page.goto('/sources');

  await expect(page.getByRole('heading', { level: 1, name: 'Sources and licences' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Open Food Facts' })).toBeVisible();
  await expectNoViolations(page, 'sources');
});
