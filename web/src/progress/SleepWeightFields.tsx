import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { FieldMessage } from '../ui/fields';
import { toInputText } from '../ui/numbers';
import type { DayLogEntry } from './dayLogEntry';
import type { LogErrors } from './logErrors';
import { SleepQualityField } from './SleepQualityField';

interface SleepWeightFieldsProps {
  entry: DayLogEntry;
  errors: LogErrors;
  latestWeightKg?: number;
  onChange: (values: Partial<DayLogEntry>) => void;
}

/** ORG-1b: hours slept and morning weight side by side, and the sleep quality below. */
export function SleepWeightFields({ entry, errors, latestWeightKg, onChange }: SleepWeightFieldsProps) {
  const { t, i18n } = useTranslation();
  return (
    <>
      <div className="grid grid-cols-2 gap-2.5">
        <ShortField label={t('today.morning.sleep')} unit={t('common.hours')} value={entry.sleepHours} onChange={(sleepHours) => onChange({ sleepHours })} error={errors.sleepHours} />
        <ShortField
          label={t('today.morning.weight')}
          unit={t('common.kg')}
          value={entry.weightKg}
          placeholder={toInputText(latestWeightKg, i18n.language)}
          onChange={(weightKg) => onChange({ weightKg })}
          error={errors.weightKg}
        />
      </div>
      <SleepQualityField value={entry.sleepQuality} onChange={(sleepQuality) => onChange({ sleepQuality })} error={errors.sleepQuality} />
    </>
  );
}

interface ShortFieldProps {
  label: string;
  unit: string;
  value: string;
  onChange: (text: string) => void;
  placeholder?: string;
  error?: string;
}

function ShortField({ label, unit, value, onChange, placeholder, error }: ShortFieldProps) {
  const id = useId();
  const messageId = `${id}-message`;
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={id} className="text-[13px] text-muted">
        {label}
      </label>
      <div className="flex h-13 items-center gap-1.5 rounded-control bg-surface-2 px-3.5 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-focus">
        <input
          id={id}
          inputMode="decimal"
          autoComplete="off"
          value={value}
          placeholder={placeholder}
          onChange={(event) => onChange(event.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? messageId : undefined}
          className="h-full w-0 min-w-0 flex-1 border-0 bg-transparent font-display text-[22px] font-bold text-ink outline-none placeholder:text-muted"
        />
        <span className="text-sm text-muted">{unit}</span>
      </div>
      <FieldMessage id={messageId} message={error} />
    </div>
  );
}
