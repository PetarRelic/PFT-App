import type { Language } from './language';

const SERBIAN_TAG = /^sr(-|$)/i;

/** SKL-07: Serbian (Latin) when the browser's first language is any Serbian variant, English otherwise. */
export function detectLanguage(browserLanguages: readonly string[]): Language {
  const [preferred] = browserLanguages;
  return preferred !== undefined && SERBIAN_TAG.test(preferred) ? 'sr-Latn' : 'en';
}
