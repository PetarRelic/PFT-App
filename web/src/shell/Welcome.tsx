import { useTranslation } from 'react-i18next';
import { ProgressRing } from './icons';

export function Welcome() {
  const { t } = useTranslation();

  return (
    <section className="flex flex-col gap-5 rounded-card bg-ink p-6 text-bg sm:flex-row sm:items-center">
      <ProgressRing />
      <div className="flex flex-col gap-2">
        <span className="text-xs font-semibold tracking-widest uppercase opacity-75">{t('shell.eyebrow')}</span>
        <h1 className="font-display text-3xl leading-tight font-bold tracking-tight sm:text-4xl">{t('shell.headline')}</h1>
        <p className="text-base opacity-80">{t('shell.body')}</p>
      </div>
    </section>
  );
}
