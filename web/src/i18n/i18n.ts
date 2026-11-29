import i18next, { type i18n } from 'i18next';
import { initReactI18next } from 'react-i18next';
import type { Language } from './language';
import en from './locales/en.json';
import srLatn from './locales/sr-Latn.json';

export async function createI18n(language: Language): Promise<i18n> {
  const instance = i18next.createInstance();
  await instance.use(initReactI18next).init({
    lng: language,
    fallbackLng: false,
    resources: {
      en: { translation: en },
      'sr-Latn': { translation: srLatn },
    },
    interpolation: { escapeValue: false },
  });
  return instance;
}
