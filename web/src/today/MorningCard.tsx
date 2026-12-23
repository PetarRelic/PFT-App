import { useId, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import type { DayLog, DayLogRequest, Progress } from '../api/progressTypes';
import { errorsFrom, type LogErrors } from '../progress/logErrors';
import { SleepQualityField } from '../progress/SleepQualityField';
import { Button } from '../ui/Button';
import { FieldMessage } from '../ui/fields';
import { parseDecimal, toInputText } from '../ui/numbers';

interface MorningCardProps {
  progress: Progress;
  /** LOG-6: keeps the day's waist and steps. */
  change: (date: string, log: DayLogRequest) => Promise<DayLog>;
  onSaved: () => void;
  /** ORG-1e: true while something is filled in, so the card is not taken away under my hands. */
  onTyping: (typing: boolean) => void;
}

interface Entry {
  sleepHours: string;
  weightKg: string;
  sleepQuality?: number;
}

const EMPTY: Entry = { sleepHours: '', weightKg: '' };
const NUMBERS = ['sleepHours', 'weightKg'] as const;

const isFilled = (entry: Entry) => NUMBERS.some((field) => entry[field].trim() !== '') || entry.sleepQuality !== undefined;

/** ORG-1a, ORG-1b: last night's sleep and this morning's weight, saved together with one Save. */
export function MorningCard({ progress, change, onSaved, onTyping }: MorningCardProps) {
  const { t, i18n } = useTranslation();
  const titleId = useId();
  const [entry, setEntry] = useState<Entry>(EMPTY);
  const [errors, setErrors] = useState<LogErrors>({});
  const [busy, setBusy] = useState(false);

  function fill(values: Partial<Entry>) {
    const next = { ...entry, ...values };
    setEntry(next);
    onTyping(isFilled(next));
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    const notNumbers = NUMBERS.filter((field) => entry[field].trim() !== '' && parseDecimal(entry[field]) === undefined);
    if (notNumbers.length > 0) {
      setErrors(Object.fromEntries(notNumbers.map((field) => [field, t('today.morning.notNumber')])));
      return;
    }
    setBusy(true);
    try {
      await change(progress.today, requestOf(entry));
      onTyping(false);
      onSaved();
    } catch (error) {
      setErrors(errorsFrom(error, t));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={(event) => void submit(event)} aria-labelledby={titleId} className="flex flex-col gap-3.5 rounded-card bg-surface px-5 py-4">
      <h2 id={titleId} className="font-display text-lg font-bold">
        {t('today.morning.title')}
      </h2>
      <div className="grid grid-cols-2 gap-2.5">
        <MorningField label={t('today.morning.sleep')} unit={t('common.hours')} value={entry.sleepHours} onChange={(sleepHours) => fill({ sleepHours })} error={errors.sleepHours} />
        <MorningField
          label={t('today.morning.weight')}
          unit={t('common.kg')}
          value={entry.weightKg}
          placeholder={toInputText(progress.latestWeightKg, i18n.language)}
          onChange={(weightKg) => fill({ weightKg })}
          error={errors.weightKg}
        />
      </div>
      <SleepQualityField value={entry.sleepQuality} onChange={(sleepQuality) => fill({ sleepQuality })} error={errors.sleepQuality} />
      {errors.form && (
        <p role="alert" className="text-sm font-medium text-link">
          {errors.form}
        </p>
      )}
      <Button type="submit" className="motion-press" disabled={busy || !isFilled(entry)}>
        {t('common.save')}
      </Button>
    </form>
  );
}

function requestOf({ sleepHours, weightKg, sleepQuality }: Entry): DayLogRequest {
  const hours = parseDecimal(sleepHours);
  const weight = parseDecimal(weightKg);
  return {
    ...(hours !== undefined && { sleepHours: hours }),
    ...(weight !== undefined && { weightKg: weight }),
    ...(sleepQuality !== undefined && { sleepQuality }),
  };
}

interface MorningFieldProps {
  label: string;
  unit: string;
  value: string;
  onChange: (text: string) => void;
  placeholder?: string;
  error?: string;
}

function MorningField({ label, unit, value, onChange, placeholder, error }: MorningFieldProps) {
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
