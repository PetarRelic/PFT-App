import { useId, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import type { DayLog, DayLogRequest } from '../api/progressTypes';
import { errorsFrom, type LogErrors } from '../progress/logErrors';
import { SleepQualityField } from '../progress/SleepQualityField';
import { parseDecimal } from '../ui/numbers';

interface QuickSleepProps {
  today: string;
  /** LOG-6: keeps the day's weight, waist and steps. */
  change: (date: string, log: DayLogRequest) => Promise<DayLog>;
  onSaved: () => void;
}

/** SLP-02a: last night's hours and quality on Today. */
export function QuickSleep({ today, change, onSaved }: QuickSleepProps) {
  const { t } = useTranslation();
  const id = useId();
  const messageId = `${id}-message`;
  const [hours, setHours] = useState('');
  const [quality, setQuality] = useState<number>();
  const [errors, setErrors] = useState<LogErrors>({});
  const [busy, setBusy] = useState(false);
  const message = errors.sleepHours ?? errors.form;

  async function submit(event: FormEvent) {
    event.preventDefault();
    const sleepHours = parseDecimal(hours);
    if (sleepHours === undefined && quality === undefined) {
      setErrors({ form: t('progress.form.nothing') });
      return;
    }
    setBusy(true);
    try {
      await change(today, { ...(sleepHours !== undefined && { sleepHours }), ...(quality !== undefined && { sleepQuality: quality }) });
      onSaved();
    } catch (error) {
      setErrors(errorsFrom(error, t));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={(event) => void submit(event)} aria-labelledby={`${id}-title`} className="flex flex-col gap-3 rounded-card bg-surface py-3.5 pr-4 pl-5">
      <div className="flex items-center gap-2">
        <div className="flex min-w-0 flex-1 flex-col">
          <h2 id={`${id}-title`} className="text-[15px] font-semibold">
            {t('today.sleep.title')}
          </h2>
          <label htmlFor={id} className="text-sm text-muted">
            {t('progress.sleep.hours')}
          </label>
        </div>
        <div className="flex h-12 items-center gap-1.5 rounded-control bg-surface-2 px-3.5 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-focus">
          <input
            id={id}
            inputMode="decimal"
            autoComplete="off"
            value={hours}
            onChange={(event) => setHours(event.target.value)}
            aria-invalid={errors.sleepHours ? true : undefined}
            aria-describedby={message ? messageId : undefined}
            className="w-12 border-0 bg-transparent text-right font-display text-lg font-bold text-ink outline-none"
          />
          <span className="text-sm text-muted">{t('common.hours')}</span>
        </div>
        <button type="submit" disabled={busy} className="motion-press h-12 rounded-control bg-ink px-4.5 text-[15px] font-semibold text-bg disabled:opacity-50">
          {t('common.save')}
        </button>
      </div>
      {message && (
        <span id={messageId} role="alert" className="text-sm font-medium text-link">
          {message}
        </span>
      )}
      <SleepQualityField value={quality} onChange={setQuality} error={errors.sleepQuality} />
    </form>
  );
}
