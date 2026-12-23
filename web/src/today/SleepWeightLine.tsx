import { useTranslation } from 'react-i18next';
import type { Progress } from '../api/progressTypes';
import { todaysLog } from '../progress/dayLogEntry';
import { sleepWeightText } from '../progress/sleepWeightText';

interface SleepWeightLineProps {
  progress: Progress;
  /** ORG-7e: opens the short form. */
  onOpen: () => void;
  /** PWA-5: offline nothing can be saved. */
  readOnly?: boolean;
}

/** ORG-1c: today's sleep and weight in one line, with Edit, or that they are missing, with Add. */
export function SleepWeightLine({ progress, onOpen, readOnly = false }: SleepWeightLineProps) {
  const { t, i18n } = useTranslation();
  const text = sleepWeightText(todaysLog(progress), t, i18n.language);
  const logged = text && text.charAt(0).toLocaleUpperCase(i18n.language) + text.slice(1);
  return (
    <section aria-label={t('today.line.label')} className="flex min-h-12 items-center gap-3 px-1.5 text-sm text-muted">
      <span className="min-w-0 flex-1">{logged ?? t('today.line.none')}</span>
      {readOnly ? (
        <span>{t('offline.needsConnection')}</span>
      ) : (
        <button type="button" aria-label={t(logged ? 'today.line.editLabel' : 'today.line.addLabel')} onClick={onOpen} className="min-h-12 px-2 font-semibold text-link">
          {t(logged ? 'common.edit' : 'today.line.add')}
        </button>
      )}
    </section>
  );
}
