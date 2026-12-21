import { useTranslation } from 'react-i18next';
import { DATA_CREDITS, SOFTWARE_CREDITS, type Credit } from './credits';
import { ExercisePictureCredits } from './ExercisePictureCredits';

/** SRC-1, SRC-2, MED-4: where the food data, the scanning software and the exercise pictures come from. Opens without login. */
export function SourcesPage() {
  const { t } = useTranslation();
  return (
    <article className="flex flex-col gap-5" aria-labelledby="sources-title">
      <a href="/" className="self-start text-sm font-semibold text-link underline">
        {t('privacy.back')}
      </a>
      <h1 id="sources-title" className="font-display text-3xl font-bold tracking-tight">
        {t('sources.title')}
      </h1>
      <p>{t('sources.intro')}</p>
      <section className="flex flex-col gap-3">
        <h2 className="font-display text-xl font-bold">{t('sources.data.title')}</h2>
        <CreditList credits={DATA_CREDITS} group="data" />
      </section>
      <section className="flex flex-col gap-3">
        <h2 className="font-display text-xl font-bold">{t('sources.software.title')}</h2>
        <p className="text-[15px]">{t('sources.software.intro')}</p>
        <CreditList credits={SOFTWARE_CREDITS} group="software" showLicence />
      </section>
      <ExercisePictureCredits />
    </article>
  );
}

function CreditList({ credits, group, showLicence = false }: { credits: readonly Credit[]; group: 'data' | 'software'; showLicence?: boolean }) {
  const { t } = useTranslation();
  return (
    <ul className="flex flex-col gap-3">
      {credits.map((credit) => (
        <li key={credit.key} className="flex flex-col gap-1 rounded-card bg-surface p-4">
          <a href={credit.url} target="_blank" rel="noopener noreferrer" className="self-start text-[15px] font-semibold text-link underline">
            {credit.name}
          </a>
          <span className="text-sm">{t(`sources.${group}.${credit.key}`)}</span>
          {showLicence && <span className="text-xs text-muted">{t('sources.licence', { licence: credit.licence })}</span>}
        </li>
      ))}
    </ul>
  );
}
