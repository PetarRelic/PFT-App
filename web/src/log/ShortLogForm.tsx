import { useTranslation } from 'react-i18next';
import type { DayLog, DayLogRequest, Progress } from '../api/progressTypes';
import { EMPTY_ENTRY, entryOf, isFilled, todaysLog, type DayLogEntry } from '../progress/dayLogEntry';
import type { LogErrors } from '../progress/logErrors';
import { SleepWeightFields } from '../progress/SleepWeightFields';
import { useDayLogForm } from '../progress/useDayLogForm';
import { Button } from '../ui/Button';
import { FormProblem, NumberField } from '../ui/fields';
import type { ShortForm } from './logSteps';

interface ShortLogFormProps {
  form: ShortForm;
  progress: Progress;
  change: (date: string, log: DayLogRequest) => Promise<DayLog>;
  onSaved: () => void;
  onAnotherDay: () => void;
}

/** ORG-7e: today's sleep and weight, waist or steps. The day's other values stay as they are (LOG-6). */
export function ShortLogForm({ form, progress, change, onSaved, onAnotherDay }: ShortLogFormProps) {
  const { t, i18n } = useTranslation();
  const initial = partOf(form, entryOf(todaysLog(progress), i18n.language));
  const { entry, setEntry, errors, busy, submit } = useDayLogForm({ date: progress.today, initial, change, onSaved });

  return (
    <form onSubmit={submit} className="flex flex-col gap-3.5">
      <Fields form={form} entry={entry} errors={errors} latestWeightKg={progress.latestWeightKg} onChange={(values) => setEntry({ ...entry, ...values })} />
      <FormProblem message={errors.form} />
      <Button type="submit" disabled={busy || !(isFilled(entry) || isFilled(initial))}>
        {t('common.save')}
      </Button>
      <button type="button" onClick={onAnotherDay} className="min-h-12 self-center px-4 text-sm font-semibold text-link">
        {t('log.anotherDay')}
      </button>
    </form>
  );
}

/** Only the values this form shows, so it never sends another one. */
function partOf(form: ShortForm, { weightKg, waistCm, steps, sleepHours, sleepQuality }: DayLogEntry): DayLogEntry {
  switch (form) {
    case 'sleepWeight':
      return { ...EMPTY_ENTRY, weightKg, sleepHours, sleepQuality };
    case 'waist':
      return { ...EMPTY_ENTRY, waistCm };
    case 'steps':
      return { ...EMPTY_ENTRY, steps };
  }
}

interface FieldsProps {
  form: ShortForm;
  entry: DayLogEntry;
  errors: LogErrors;
  latestWeightKg?: number;
  onChange: (values: Partial<DayLogEntry>) => void;
}

function Fields({ form, entry, errors, latestWeightKg, onChange }: FieldsProps) {
  const { t } = useTranslation();
  switch (form) {
    case 'sleepWeight':
      return <SleepWeightFields entry={entry} errors={errors} latestWeightKg={latestWeightKg} onChange={onChange} />;
    case 'waist':
      return (
        <>
          <p className="text-sm text-muted">{t('progress.waistCard.howTo')}</p>
          <NumberField label={t('log.waist')} unit={t('common.cm')} value={entry.waistCm} onChange={(waistCm) => onChange({ waistCm })} error={errors.waistCm} />
        </>
      );
    case 'steps':
      return <NumberField label={t('log.steps')} unit="" decimal={false} value={entry.steps} onChange={(steps) => onChange({ steps })} error={errors.steps} />;
  }
}
