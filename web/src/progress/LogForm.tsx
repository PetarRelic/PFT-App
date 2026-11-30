import type { TFunction } from 'i18next';
import { useId, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { ApiError } from '../api/ApiError';
import type { ChartDay, DayLog, DayLogRequest } from '../api/progressTypes';
import { Button } from '../ui/Button';
import { NumberField } from '../ui/fields';
import { formatDate, parseDecimal, toInputText } from '../ui/numbers';
import { daysBack } from './progressText';

/** PROG-01b. */
const DAYS_BACK = 30;
const FIELDS = ['weightKg', 'waistCm', 'steps'] as const;
type Field = (typeof FIELDS)[number];
type Texts = Record<Field, string>;
type Errors = Partial<Record<Field | 'form', string>>;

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

/** UI-2: one day's weight, waist and steps, for today or up to 30 days back (PROG-01, PROG-05a, LOG-1, LOG-2). */
export function LogForm({ today, days, latestWeightKg, save, remove, onDone, onCancel }: LogFormProps) {
  const { t, i18n } = useTranslation();
  const dateId = useId();
  const [date, setDate] = useState(today);
  const [texts, setTexts] = useState<Texts>(() => textsFor(today, days, latestWeightKg, i18n.language));
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const existing = days.some((day) => day.date === date);

  function chooseDate(next: string) {
    setDate(next);
    setTexts(textsFor(next, days, latestWeightKg, i18n.language));
    setErrors({});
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
    const log = requestOf(texts);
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
          className="min-h-11 rounded-control bg-surface-2 px-3 text-base font-semibold"
        >
          {daysBack(today, DAYS_BACK).map((day) => (
            <option key={day} value={day}>
              {formatDate(day, i18n.language)}
            </option>
          ))}
        </select>
      </div>
      <NumberField label={t('progress.form.weight')} unit={t('common.kg')} value={texts.weightKg} onChange={(text) => setTexts({ ...texts, weightKg: text })} error={errors.weightKg} />
      <NumberField
        label={t('progress.form.waist')}
        hint={t('progress.form.waistHint')}
        unit={t('common.cm')}
        value={texts.waistCm}
        onChange={(text) => setTexts({ ...texts, waistCm: text })}
        error={errors.waistCm}
      />
      <NumberField label={t('progress.form.steps')} unit="" decimal={false} value={texts.steps} onChange={(text) => setTexts({ ...texts, steps: text })} error={errors.steps} />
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
function textsFor(date: string, days: ChartDay[], latestWeightKg: number | undefined, language: string): Texts {
  const day = days.find((logged) => logged.date === date);
  return {
    weightKg: toInputText(day ? day.weightKg : latestWeightKg, language),
    waistCm: toInputText(day?.waistCm, language),
    steps: day?.steps === undefined ? '' : String(day.steps),
  };
}

function requestOf(texts: Texts): DayLogRequest {
  const request: DayLogRequest = {};
  const weightKg = parseDecimal(texts.weightKg);
  const waistCm = parseDecimal(texts.waistCm);
  const steps = parseDecimal(texts.steps);
  if (weightKg !== undefined) request.weightKg = weightKg;
  if (waistCm !== undefined) request.waistCm = waistCm;
  if (steps !== undefined) request.steps = Math.round(steps);
  return request;
}

function errorsFrom(error: unknown, t: TFunction): Errors {
  if (!(error instanceof ApiError)) {
    return { form: t('common.unknownError') };
  }
  if (error.code === 'NETWORK') {
    return { form: t('common.networkError') };
  }
  const errors: Errors = {};
  for (const problem of error.errors) {
    if (problem.rule === 'OUT_OF_RANGE' && FIELDS.includes(problem.field as Field)) {
      errors[problem.field as Field] = t('progress.form.range', { min: problem.min, max: problem.max });
    } else if (problem.rule === 'DATE_OUT_OF_RANGE') {
      errors.form = t('progress.form.tooOld');
    } else if (problem.rule === 'NOTHING_TO_SAVE') {
      errors.form = t('progress.form.nothing');
    }
  }
  return Object.keys(errors).length > 0 ? errors : { form: t('common.unknownError') };
}
