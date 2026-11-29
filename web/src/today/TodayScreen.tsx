import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Targets } from '../api/types';
import { TargetsCard } from './TargetsCard';

/** Today, a placeholder with the daily targets until milestone 7 (PRF-00f). */
export function TodayScreen({ loadTargets }: { loadTargets: () => Promise<Targets> }) {
  const { t } = useTranslation();
  const [targets, setTargets] = useState<Targets>();

  useEffect(() => {
    let active = true;
    void loadTargets().then((result) => active && setTargets(result));
    return () => {
      active = false;
    };
  }, [loadTargets]);

  return (
    <section className="flex flex-col gap-5" aria-labelledby="today-title">
      <div className="flex flex-col gap-2">
        <span className="text-sm font-semibold tracking-wider text-link uppercase">{t('today.eyebrow')}</span>
        <h1 id="today-title" className="font-display text-3xl leading-tight font-bold tracking-tight">
          {t('today.title')}
        </h1>
      </div>
      {targets ? <TargetsCard targets={targets} /> : <p className="text-muted">{t('common.loading')}</p>}
      <p className="rounded-card border border-dashed border-line p-5 text-sm text-muted">{t('today.comingSoon')}</p>
    </section>
  );
}
