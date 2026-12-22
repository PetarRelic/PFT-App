import { useTranslation } from 'react-i18next';
import { SOURCES_PATH } from '../sources/sourcesPath';

/** PRIV-02a: the sections of the notice, in reading order. Each has a title and a body in the translation files. */
const SECTIONS = ['stored', 'why', 'where', 'who', 'howLong', 'rights', 'trackers', 'stepSync', 'scanning', 'aiFoodLogging'] as const;

/** PRIV-02: what the app stores about me, where, who sees it and for how long, in plain words. Opens without login. */
export function PrivacyPage() {
  const { t } = useTranslation();
  return (
    <article className="flex flex-col gap-5" aria-labelledby="privacy-title">
      <a href="/" className="self-start text-sm font-semibold text-link underline">
        {t('privacy.back')}
      </a>
      <header className="flex flex-col gap-1">
        <h1 id="privacy-title" className="font-display text-3xl font-bold tracking-tight">
          {t('privacy.title')}
        </h1>
        <p className="text-sm text-muted">{t('privacy.updated')}</p>
      </header>
      <p>{t('privacy.intro')}</p>
      {SECTIONS.map((section) => (
        <section key={section} className="flex flex-col gap-2">
          <h2 className="font-display text-xl font-bold">{t(`privacy.${section}.title`)}</h2>
          <p className="text-[15px] leading-relaxed">{t(`privacy.${section}.body`)}</p>
        </section>
      ))}
      <a href={SOURCES_PATH} className="self-start text-sm font-semibold text-link underline">
        {t('privacy.sourcesLink')}
      </a>
    </article>
  );
}
