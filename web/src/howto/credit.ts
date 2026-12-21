import type { Picture } from './howtoCatalogue';

/** MED-4a: the parts of the short credit line under the pictures, each listed once in file order. */
export interface CreditParts {
  authors: string;
  licences: string;
  sources: string;
}

function unique(values: string[]): string {
  return [...new Set(values.filter((value) => value !== ''))].join(', ');
}

/** The site a source link points to, without "www.", for "via wger.de". */
export function sourceSite(source: string): string {
  try {
    return new URL(source).hostname.replace(/^www\./, '');
  } catch {
    return source;
  }
}

export function creditParts(pictures: Picture[]): CreditParts {
  return {
    authors: unique(pictures.map((picture) => picture.author)),
    licences: unique(pictures.map((picture) => picture.licence)),
    sources: unique(pictures.map((picture) => sourceSite(picture.source))),
  };
}

const LICENCE_PAGES: Record<string, string> = {
  CC0: 'https://creativecommons.org/publicdomain/zero/1.0/',
  PD: 'https://creativecommons.org/publicdomain/mark/1.0/',
};

/** MED-4: the licence text a credit links to, for CC0, public domain and every CC BY or CC BY-SA version. */
export function licenceUrl(licence: string): string | undefined {
  const creativeCommons = /^CC (BY(?:-SA)?) (\d\.\d)$/.exec(licence);
  if (creativeCommons) {
    const [, kind = '', version = ''] = creativeCommons;
    return `https://creativecommons.org/licenses/${kind.toLowerCase()}/${version}/`;
  }
  return LICENCE_PAGES[licence];
}
