import { useTranslation } from 'react-i18next';

/** AIL-13: the foods left out because their numbers don't add up. */
export function CouldNotWorkOut({ names }: { names: string[] }) {
  const { t } = useTranslation();
  return names.map((name) => (
    <p key={name} className="text-sm font-semibold text-link">
      {t('aiFood.couldNotWorkOut', { name })}
    </p>
  ));
}
