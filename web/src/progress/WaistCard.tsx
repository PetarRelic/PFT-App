import { useTranslation } from 'react-i18next';
import { Button } from '../ui/Button';

/** PROG-05b: the weekly waist reminder, on Progress and on Today (HOME-01g). */
export function WaistCard({ onLog }: { onLog: () => void }) {
  const { t } = useTranslation();
  return (
    <section aria-label={t('progress.waistCard.title')} className="flex flex-col gap-2 rounded-card bg-surface p-5">
      <h2 className="text-[15px] font-semibold">{t('progress.waistCard.title')}</h2>
      <p className="text-sm text-muted">{t('progress.waistCard.howTo')}</p>
      <Button variant="secondary" onClick={onLog} className="self-start">
        {t('progress.waistCard.action')}
      </Button>
    </section>
  );
}
