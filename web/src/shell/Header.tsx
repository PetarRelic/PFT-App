import { useTranslation } from 'react-i18next';
import type { Language } from '../i18n/language';
import type { Theme } from '../theme/theme';
import { MoonIcon, SunIcon } from './icons';
import { LogoMark } from './LogoMark';

interface HeaderProps {
  nextLanguage: Language;
  onSwitchLanguage: () => void;
  theme: Theme;
  onSwitchTheme: () => void;
}

const controlClass =
  'inline-flex h-11 min-w-11 items-center justify-center rounded-pill border border-line bg-surface px-4 text-sm font-semibold text-ink transition-colors hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';

/** LOOK-2, BRAND-3: a slim bar with the logo and the language and theme switches; each screen brings its own title. */
export function Header({ nextLanguage, onSwitchLanguage, theme, onSwitchTheme }: HeaderProps) {
  const { t } = useTranslation();
  const themeLabel = theme === 'light' ? t('theme.switchToDark') : t('theme.switchToLight');

  return (
    <header className="flex items-center justify-between gap-3">
      <span data-brand className="flex min-w-0 items-center gap-2 font-display text-lg font-bold tracking-tight">
        <LogoMark />
        <span className="text-base leading-tight text-balance sm:text-lg">{t('app.name')}</span>
      </span>
      <div className="flex shrink-0 items-center gap-2">
        <button type="button" className={controlClass} lang={nextLanguage} onClick={onSwitchLanguage}>
          {t('language.switch')}
        </button>
        <button type="button" className={`${controlClass} px-0`} aria-label={themeLabel} onClick={onSwitchTheme}>
          {theme === 'light' ? <MoonIcon /> : <SunIcon />}
        </button>
      </div>
    </header>
  );
}
