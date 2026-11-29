import type { i18n } from 'i18next';
import { useCallback, useEffect, useState } from 'react';
import { preferences } from '../preferences/preferences';
import { isLanguage, otherLanguage, type Language } from './language';

/** SKL-08: switches the UI language, keeps the page's lang attribute in step and remembers the choice. */
export function useLanguage(i18nInstance: i18n) {
  const [language, setLanguage] = useState<Language>(() =>
    isLanguage(i18nInstance.language) ? i18nInstance.language : 'en',
  );

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const switchLanguage = useCallback(async () => {
    const next = otherLanguage(language);
    await i18nInstance.changeLanguage(next);
    preferences.saveLanguage(next);
    setLanguage(next);
  }, [i18nInstance, language]);

  return { nextLanguage: otherLanguage(language), switchLanguage };
}
