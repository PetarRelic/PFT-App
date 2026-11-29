import { useTranslation } from 'react-i18next';

const PARAGRAPHS = ['p1', 'p2', 'p3', 'p4', 'p5'] as const;

/** PRF-06b: the disclaimer text, version 1, in the chosen language. */
export function DisclaimerText() {
  const { t } = useTranslation();
  return (
    <article aria-labelledby="disclaimer-title" className="flex flex-col gap-3 rounded-card bg-surface p-5 text-[15px] leading-relaxed">
      <h2 id="disclaimer-title" className="font-display text-xl font-bold">
        {t('disclaimer.title')}
      </h2>
      {PARAGRAPHS.map((key) => (
        <p key={key}>{t(`disclaimer.${key}`)}</p>
      ))}
    </article>
  );
}
