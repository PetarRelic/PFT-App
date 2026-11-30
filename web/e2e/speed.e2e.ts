import { chromium, expect, test, type Page, type TestInfo } from '@playwright/test';
import lighthouse from 'lighthouse';
import { writeFile } from 'node:fs/promises';
import { moveDaysSoTodayIsTraining, onboardBeginner, uniqueEmail } from './journey';

/**
 * E2E-15: speed, run after the journeys so nothing else competes for the machine (playwright.config.ts).
 * PERF-3 times Today on a throttled phone; PERF-1 and PERF-2 run Lighthouse on the login page and on Today.
 */

const TODAY_WITHIN_MS = 2000;
const MIN_SCORE = 0.9;
const LCP_UNDER_MS = 2500;
const TBT_UNDER_MS = 200;
const CLS_UNDER = 0.1;
const DEBUGGING_PORT = 9223;
const MBPS = (1024 * 1024) / 8;

/** PERF-3: a 4G phone, 9 Mbps down and 150 ms round trip, with a CPU four times slower than this machine's. */
async function throttleLikeAPhone(page: Page) {
  const session = await page.context().newCDPSession(page);
  await session.send('Network.enable');
  await session.send('Network.emulateNetworkConditions', {
    offline: false,
    latency: 150,
    downloadThroughput: 9 * MBPS,
    uploadThroughput: 1.5 * MBPS,
  });
  await session.send('Emulation.setCPUThrottlingRate', { rate: 4 });
}

async function expectTodayWithRealData(page: Page) {
  await expect(page.getByRole('img', { name: /kcal eaten/ })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Training day' }).getByRole('button', { name: 'Start' })).toBeVisible();
  await expect(page.getByRole('listitem', { name: 'Breakfast' })).toBeVisible();
}

test('PERF-3: Today shows real data within 2 seconds on a throttled 4G phone', async ({ page }) => {
  await onboardBeginner(page, uniqueEmail('speed'), '3');
  await moveDaysSoTodayIsTraining(page);
  await page.waitForFunction('navigator.serviceWorker.controller !== null');
  await throttleLikeAPhone(page);

  const opened = Date.now();
  await page.reload({ waitUntil: 'commit' });
  await expectTodayWithRealData(page);

  expect(Date.now() - opened).toBeLessThan(TODAY_WITHIN_MS);
});

test('PERF-1, PERF-2: Lighthouse on a phone scores 90 or more on the login page and on Today', async ({ baseURL }, testInfo) => {
  test.setTimeout(240_000);
  // Lighthouse drives the browser's own (default) context, so the sign-in below is shared with it.
  const context = await chromium.launchPersistentContext(testInfo.outputPath('profile'), {
    args: [`--remote-debugging-port=${DEBUGGING_PORT}`],
    viewport: { width: 390, height: 844 },
    locale: 'en-US',
  });
  try {
    const url = `${baseURL}/`;
    await audit(url, 'login', { disableStorageReset: false }, testInfo);

    const page = await context.newPage();
    await page.goto(url);
    await onboardBeginner(page, uniqueEmail('lighthouse'), '3');
    await page.close();
    await audit(url, 'today', { disableStorageReset: true }, testInfo);
  } finally {
    await context.close();
  }
});

async function audit(url: string, name: string, flags: { disableStorageReset: boolean }, testInfo: TestInfo) {
  const result = await lighthouse(url, {
    port: DEBUGGING_PORT,
    output: 'html',
    logLevel: 'error',
    onlyCategories: ['performance', 'accessibility', 'best-practices'],
    ...flags,
  });
  if (!result) {
    throw new Error(`Lighthouse returned nothing for ${name}`);
  }
  const { lhr, report } = result;
  const reportFile = testInfo.outputPath(`lighthouse-${name}.html`);
  await writeFile(reportFile, String(report));
  await testInfo.attach(`lighthouse-${name}`, { path: reportFile, contentType: 'text/html' });

  const scores = Object.fromEntries(Object.values(lhr.categories).map((category) => [category.id, category.score ?? 0]));
  const metric = (id: string) => lhr.audits[id]?.numericValue ?? Number.POSITIVE_INFINITY;
  const summary = { page: name, ...scores, lcp: metric('largest-contentful-paint'), tbt: metric('total-blocking-time'), cls: metric('cumulative-layout-shift') };
  console.log(JSON.stringify(summary));

  for (const [id, score] of Object.entries(scores)) {
    expect.soft(score, `${name}: ${id}`).toBeGreaterThanOrEqual(MIN_SCORE);
  }
  expect.soft(summary.lcp, `${name}: Largest Contentful Paint (ms)`).toBeLessThan(LCP_UNDER_MS);
  expect.soft(summary.tbt, `${name}: Total Blocking Time (ms)`).toBeLessThan(TBT_UNDER_MS);
  expect.soft(summary.cls, `${name}: Cumulative Layout Shift`).toBeLessThan(CLS_UNDER);
}
