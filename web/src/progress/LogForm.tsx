import { useId, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import type { ChartDay, DayLog, DayLogRequest } from '../api/progressTypes';
import { useBack } from '../navigation/useBack';
import { Button } from '../ui/Button';
import { NumberField } from '../ui/fields';
import { formatDate, parseDecimal, toInputText } from '../ui/numbers';
import { errorsFrom, type LogErrors as Errors } from './logErrors';
import { daysBack } from './progressText';
import { SleepQualityField } from './SleepQualityField';

/** PROG-01b. */
const DAYS_BACK = 30;
/** SLP-01a: 7.25 has two decimals. */
const QUARTER_HOUR_DIGITS = 2;
type Texts = Record<'weightKg' | 'waistCm' | 'steps' | 'sleepHours', string>;
/** What the form holds: the typed texts and the chosen sleep quality. */
type Entry = Texts & { sleepQuality?: number };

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
  const [entry, setEntry] = useState<Entry>(() => entryFor(today, days, latestWeightKg, i18n.language));
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const existing = days.some((day) => day.date === date);

  useBack(onCancel);

  function chooseDate(next: string) {
    setDate(next);
    setEntry(entryFor(next, days, latestWeightKg, i18n.language));
    setErrors({});
  }

  function change(values: Partial<Entry>) {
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
    <form onSubmit={submit} aria-label={t('progress.form.title')} className="flex flex-col gap-3 rounded-card border border-line p-4">
      <h2 className="font-display text-xl font-bold">{t('progress.form.title')}</h2>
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
      {errors.form && (
        <p role="alert" className="text-sm font-medium text-link">
          {errors.form}
        </p>
      )}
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
function entryFor(date: string, days: ChartDay[], latestWeightKg: number | undefined, language: string): Entry {
  const day = days.find((logged) => logged.date === date);
  return {
    weightKg: toInputText(day ? day.weightKg : latestWeightKg, language),
    waistCm: toInputText(day?.waistCm, language),
    steps: day?.steps === undefined ? '' : String(day.steps),
    sleepHours: toInputText(day?.sleepHours, language, QUARTER_HOUR_DIGITS),
    sleepQuality: day?.sleepQuality,
  };
}

function requestOf(entry: Entry): DayLogRequest {
  const request: DayLogRequest = {};
  const weightKg = parseDecimal(entry.weightKg);
  const waistCm = parseDecimal(entry.waistCm);
  const steps = parseDecimal(entry.steps);
  const sleepHours = parseDecimal(entry.sleepHours);
  if (weightKg !== undefined) request.weightKg = weightKg;
  if (waistCm !== undefined) request.waistCm = waistCm;
  if (steps !== undefined) request.steps = Math.round(steps);
  if (sleepHours !== undefined) request.sleepHours = sleepHours;
  if (entry.sleepQuality !== undefined) request.sleepQuality = entry.sleepQuality;
  return request;
}
