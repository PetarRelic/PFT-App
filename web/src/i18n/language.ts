export const LANGUAGES = ['en', 'sr-Latn'] as const;

export type Language = (typeof LANGUAGES)[number];

export function isLanguage(value: unknown): value is Language {
  return LANGUAGES.includes(value as Language);
}

export function otherLanguage(language: Language): Language {
  return language === 'en' ? 'sr-Latn' : 'en';
}
