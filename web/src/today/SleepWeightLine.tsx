import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import type { DayLog, Progress } from '../api/progressTypes';
import { formatNumber } from '../ui/numbers';
import { todaysLog } from './morningCardRules';

/** SLP-01a: 7.25 has two decimals. */
const QUARTER_HOUR_DIGITS = 2;

interface SleepWeightLineProps {
  progress: Progress;
  /** Opens the full log form, which also has waist and steps. */
  onOpen: () => void;
  /** PWA-5: offline nothing can be saved. */
  readOnly?: boolean;
}

/** ORG-1c: today's sleep and weight in one line, with Edit, or that they are missing, with Add. */
export function SleepWeightLine({ progress, onOpen, readOnly = false }: SleepWeightLineProps) {
  const { t, i18n } = useTranslation();
  const logged = loggedText(todaysLog(progress), t, i18n.language);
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

/** "Slept 7.5 h, 92.4 kg". The quality stands in for the hours when only it is logged. */
function loggedText(day: DayLog | undefined, t: TFunction, language: string): string | undefined {
  const parts: string[] = [];
  if (day?.sleepHours !== undefined) {
    parts.push(t('today.line.slept', { hours: formatNumber(day.sleepHours, language, QUARTER_HOUR_DIGITS) }));
  } else if (day?.sleepQuality !== undefined) {
    parts.push(t('today.line.quality', { quality: day.sleepQuality }));
  }
  if (day?.weightKg !== undefined) {
    parts.push(t('today.line.weight', { kg: formatNumber(day.weightKg, language) }));
  }
  const text = parts.join(', ');
  return text === '' ? undefined : text.charAt(0).toLocaleUpperCase(language) + text.slice(1);
}
