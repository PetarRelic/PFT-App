import { useTranslation } from 'react-i18next';
import { useAppearance } from '../theme/AppearanceContext';
import { APPEARANCES } from '../theme/theme';
import { ChoiceList } from '../ui/fields';

/** ORG-5d: Light, Dark or Same as phone; a tap applies and remembers it. */
export function AppearanceSetting() {
  const { t } = useTranslation();
  const { appearance, chooseAppearance } = useAppearance();
  return (
    <ChoiceList
      legend={t('theme.label')}
      hideLegend
      value={appearance}
      onChange={chooseAppearance}
      choices={APPEARANCES.map((value) => ({ value, label: t(`theme.names.${value}`) }))}
    />
  );
}
