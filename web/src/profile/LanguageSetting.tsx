import { useTranslation } from 'react-i18next';
import { LANGUAGES } from '../i18n/language';
import { chooseLanguage, languageOf } from '../i18n/useLanguage';
import { ChoiceList } from '../ui/fields';

/** ORG-5c, SKL-08: the language of the app; a tap applies and remembers it. */
export function LanguageSetting() {
  const { t, i18n } = useTranslation();
  return (
    <ChoiceList
      legend={t('language.label')}
      hideLegend
      value={languageOf(i18n)}
      onChange={(language) => void chooseLanguage(i18n, language)}
      choices={LANGUAGES.map((value) => ({ value, label: t(`language.names.${value}`) }))}
    />
  );
}
