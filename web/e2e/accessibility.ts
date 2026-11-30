import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';

/** A11Y-1: the WCAG 2.0, 2.1 and 2.2 A and AA rules. */
const WCAG_AA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22a', 'wcag22aa'];

/** Runs in the page: waits until every running animation has ended. */
const FINISH_ANIMATIONS = 'Promise.all(document.getAnimations().map((animation) => animation.finished.catch(() => undefined)))';

/** A11Y-1: the page as it is now has no axe violations. Animations are finished first, so colours are final. */
export async function expectNoViolations(page: Page, screen: string) {
  await page.evaluate(FINISH_ANIMATIONS);
  const results = await new AxeBuilder({ page }).withTags(WCAG_AA).analyze();
  const found = results.violations.map((violation) => `${violation.id}: ${violation.nodes.map((node) => node.target.join(' ')).join(', ')}`);
  expect(found, `axe violations on ${screen}`).toEqual([]);
}
