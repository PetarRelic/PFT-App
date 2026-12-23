import { expect, type Page } from '@playwright/test';

/** ORG-11a: buttons, fields and rows that can be tapped are at least this high. */
const MIN_HEIGHT_PX = 48;

interface Target {
  name: string;
  height: number;
}

/**
 * Runs in the page: every visible tap target with its height. A checkbox, a radio button or a switch counts with its
 * label. Links and text buttons inside a sentence are left out, as WCAG 2.5.8 does.
 */
const TARGETS_ON_SCREEN = `[...document.querySelectorAll('button, a[href], input, select, textarea, summary')]
  .filter((element) => element.checkVisibility({ visibilityProperty: true }) && getComputedStyle(element).display !== 'inline' && !element.closest('p'))
  .map((element) => (element.matches('input[type=checkbox], input[type=radio]') && element.closest('label')) || element)
  .map((element) => ({
    name: element.getAttribute('aria-label') || element.textContent.trim().slice(0, 40) || element.tagName,
    height: element.getBoundingClientRect().height,
  }))`;

/** Links that only show for the keyboard, such as the skip link, are 1 px until they have focus. */
const HIDDEN_PX = 2;
const ROUNDING_PX = 0.5;

/** ORG-11a: every tap target on the page as it is now is high enough. */
export async function expectTapTargets(page: Page, screen: string) {
  const targets: Target[] = await page.evaluate(TARGETS_ON_SCREEN);
  const tooLow = targets
    .filter(({ height }) => height > HIDDEN_PX && height < MIN_HEIGHT_PX - ROUNDING_PX)
    .map(({ name, height }) => `${name}: ${Math.round(height)} px`);
  expect.soft(tooLow, `targets lower than ${MIN_HEIGHT_PX} px on ${screen}`).toEqual([]);
}
