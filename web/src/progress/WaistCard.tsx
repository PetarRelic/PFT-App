import { useTranslation } from 'react-i18next';

/** PROG-05b, ORG-9c: the weekly waist reminder, one row on Today. */
export function WaistCard({ onLog }: { onLog: () => void }) {
  const { t } = useTranslation();
  return (
    <section aria-label={t('progress.waistCard.title')} className="flex items-center gap-3 rounded-card bg-surface py-3 pr-4 pl-5">
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-[15px] font-semibold">{t('progress.waistCard.title')}</span>
        <span className="text-[13px] text-muted">{t('progress.waistCard.hint')}</span>
      </span>
      <button type="button" aria-label={t('progress.waistCard.action')} onClick={onLog} className="min-h-12 rounded-pill bg-surface-2 px-5 text-sm font-semibold">
        {t('progress.waistCard.log')}
      </button>
    </section>
  );
}
