import type { i18n } from 'i18next';
import { useEffect, useState } from 'react';
import { preferences } from '../preferences/preferences';
import { isLanguage, type Language } from './language';

export function languageOf(i18nInstance: i18n): Language {
  return isLanguage(i18nInstance.language) ? i18nInstance.language : 'en';
}

/** SKL-08: switches all text and remembers the choice. */
export async function chooseLanguage(i18nInstance: i18n, language: Language): Promise<void> {
  await i18nInstance.changeLanguage(language);
  preferences.saveLanguage(language);
}

/** SKL-08: the UI language, whoever switches it, with the page's lang attribute kept in step. */
export function useLanguage(i18nInstance: i18n): Language {
  const [language, setLanguage] = useState(() => languageOf(i18nInstance));

  useEffect(() => {
    const follow = () => setLanguage(languageOf(i18nInstance));
    i18nInstance.on('languageChanged', follow);
    return () => i18nInstance.off('languageChanged', follow);
  }, [i18nInstance]);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  return language;
}
