import { useId, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import type { ChartDay, DayLog, DayLogRequest } from '../api/progressTypes';
import { Button } from '../ui/Button';
import { FormProblem, NumberField } from '../ui/fields';
import { formatDate } from '../ui/numbers';
import { entryOf, requestOf, type DayLogEntry } from './dayLogEntry';
import { errorsFrom, type LogErrors as Errors } from './logErrors';
import { daysBack } from './progressText';
import { SleepQualityField } from './SleepQualityField';

/** PROG-01b. */
const DAYS_BACK = 30;

interface LogFormProps {
  today: string;
  /** Days already logged, to start a day with its values (PROG-01c). */
  days: ChartDay[];
  latestWeightKg?: number;
  save: (date: string, log: DayLogRequest) => Promise<DayLog>;
  remove: (date: string) => Promise<void>;
  onDone: () => void;
  onCancel: () => void;
}

/** UI-2: one day's weight, waist, steps and sleep, for today or up to 30 days back (PROG-01, PROG-05a, LOG-1, LOG-2, SLP-01). */
export function LogForm({ today, days, latestWeightKg, save, remove, onDone, onCancel }: LogFormProps) {
  const { t, i18n } = useTranslation();
  const dateId = useId();
  const [date, setDate] = useState(today);
  const [entry, setEntry] = useState<DayLogEntry>(() => startOf(today, days, latestWeightKg, i18n.language));
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const existing = days.some((day) => day.date === date);

  function chooseDate(next: string) {
    setDate(next);
    setEntry(startOf(next, days, latestWeightKg, i18n.language));
    setErrors({});
  }

  function change(values: Partial<DayLogEntry>) {
    setEntry({ ...entry, ...values });
  }

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    try {
      await action();
      onDone();
    } catch (error) {
      setErrors(errorsFrom(error, t));
    } finally {
      setBusy(false);
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const log = requestOf(entry);
    if (Object.keys(log).length === 0) {
      setErrors({ form: t('progress.form.nothing') });
      return;
    }
    void run(() => save(date, log));
  }

  return (
    <form onSubmit={submit} aria-label={t('progress.form.title')} className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3 rounded-card bg-surface px-5 py-4">
        <label htmlFor={dateId} className="text-[15px] font-semibold">
          {t('progress.form.date')}
        </label>
        <select
          id={dateId}
          value={date}
          onChange={(event) => chooseDate(event.target.value)}
          className="min-h-12 rounded-control bg-surface-2 px-3 text-base font-semibold"
        >
          {daysBack(today, DAYS_BACK).map((day) => (
            <option key={day} value={day}>
              {formatDate(day, i18n.language)}
            </option>
          ))}
        </select>
      </div>
      <NumberField label={t('progress.form.weight')} unit={t('common.kg')} value={entry.weightKg} onChange={(text) => change({ weightKg: text })} error={errors.weightKg} />
      <NumberField
        label={t('progress.form.waist')}
        hint={t('progress.form.waistHint')}
        unit={t('common.cm')}
        value={entry.waistCm}
        onChange={(text) => change({ waistCm: text })}
        error={errors.waistCm}
      />
      <NumberField label={t('progress.form.steps')} unit="" decimal={false} value={entry.steps} onChange={(text) => change({ steps: text })} error={errors.steps} />
      <NumberField
        label={t('progress.sleep.hours')}
        hint={t('progress.sleep.hoursHint')}
        unit={t('common.hours')}
        value={entry.sleepHours}
        onChange={(text) => change({ sleepHours: text })}
        error={errors.sleepHours}
      />
      <div className="rounded-card bg-surface px-5 py-4">
        <SleepQualityField value={entry.sleepQuality} onChange={(sleepQuality) => change({ sleepQuality })} error={errors.sleepQuality} />
      </div>
      <FormProblem message={errors.form} />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={busy}>
          {t('common.save')}
        </Button>
        <Button variant="secondary" onClick={onCancel} disabled={busy}>
          {t('common.cancel')}
        </Button>
        {existing && (
          <Button variant="danger" onClick={() => void run(() => remove(date))} disabled={busy}>
            {t('progress.form.delete')}
          </Button>
        )}
      </div>
    </form>
  );
}

/** A logged day starts with its values; a new day starts with the latest weight (UI-2). */
function startOf(date: string, days: ChartDay[], latestWeightKg: number | undefined, language: string): DayLogEntry {
  const day = days.find((logged) => logged.date === date);
  return entryOf(day ?? { date, weightKg: latestWeightKg }, language);
}
