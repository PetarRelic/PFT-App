import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { FieldMessage } from '../ui/fields';

const QUALITIES = [1, 2, 3, 4, 5] as const;

interface SleepQualityFieldProps {
  value: number | undefined;
  onChange: (quality: number | undefined) => void;
  error?: string;
}

/** SLP-01e: five buttons from very bad to very good; tapping the chosen one again clears it. */
export function SleepQualityField({ value, onChange, error }: SleepQualityFieldProps) {
  const { t } = useTranslation();
  const id = useId();
  return (
    <div role="group" aria-labelledby={id} className="flex flex-col gap-2">
      <span id={id} className="text-sm text-muted">
        {t('progress.sleep.quality')}
      </span>
      <div className="grid grid-cols-5 gap-2">
        {QUALITIES.map((quality) => (
          <button
            key={quality}
            type="button"
            aria-pressed={quality === value}
            aria-label={t(`progress.sleep.qualities.${quality}`)}
            onClick={() => onChange(quality === value ? undefined : quality)}
            className="motion-press min-h-11 rounded-control bg-surface-2 font-display text-lg font-bold text-ink aria-pressed:bg-accent aria-pressed:text-accent-ink"
          >
            {quality}
          </button>
        ))}
      </div>
      <div aria-hidden="true" className="flex justify-between text-xs text-muted">
        <span>{t('progress.sleep.veryBad')}</span>
        <span>{t('progress.sleep.veryGood')}</span>
      </div>
      <FieldMessage id={`${id}-message`} message={error} />
    </div>
  );
}
