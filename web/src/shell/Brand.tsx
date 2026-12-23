import { useTranslation } from 'react-i18next';
import { LogoMark } from './LogoMark';

/** BRAND-3, ORG-5f: the logo and the app's name, at the top when signed out and at the bottom of Profile. */
export function Brand() {
  const { t } = useTranslation();
  return (
    <span data-brand className="flex min-w-0 items-center gap-2 font-display text-lg font-bold tracking-tight">
      <LogoMark />
      <span className="text-base leading-tight text-balance sm:text-lg">{t('app.name')}</span>
    </span>
  );
}
