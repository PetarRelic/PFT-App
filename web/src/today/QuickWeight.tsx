import { useId, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import type { DayLog, DayLogRequest, Progress } from '../api/progressTypes';
import { errorsFrom, type LogErrors } from '../progress/logErrors';
import { parseDecimal, toInputText } from '../ui/numbers';

interface QuickWeightProps {
  progress: Progress;
  /** LOG-6: keeps the day's waist, steps and sleep. */
  change: (date: string, log: DayLogRequest) => Promise<DayLog>;
  onSaved: () => void;
  /** Opens the full log form for steps, waist and sleep (SLP-02b). */
  onMore: () => void;
  /** PWA-5: offline the weight can't be saved. */
  readOnly?: boolean;
}

/** HOME-01f: today's morning weight in one row, with the PROG-01 rules and errors. */
export function QuickWeight({ progress, change, onSaved, onMore, readOnly = false }: QuickWeightProps) {
  const { t, i18n } = useTranslation();
  const id = useId();
  const messageId = `${id}-message`;
  const logged = progress.days.find((day) => day.date === progress.today)?.weightKg;
  const [text, setText] = useState(() => toInputText(logged, i18n.language));
  const [errors, setErrors] = useState<LogErrors>({});
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const message = errors.weightKg ?? errors.form;

  async function submit(event: FormEvent) {
    event.preventDefault();
    const weightKg = parseDecimal(text);
    if (weightKg === undefined) {
      setErrors({ form: t('progress.form.nothing') });
      return;
    }
    setBusy(true);
    try {
      await change(progress.today, { weightKg });
      setErrors({});
      setSaved(true);
      onSaved();
    } catch (error) {
      setSaved(false);
      setErrors(errorsFrom(error, t));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={(event) => void submit(event)} aria-label={t('today.weight.entry')} className="flex flex-col gap-2 rounded-card bg-surface py-3.5 pr-4 pl-5">
      <div className="flex items-center gap-2">
        <div className="flex min-w-0 flex-1 flex-col">
          <label htmlFor={id} className="text-[15px] font-semibold whitespace-nowrap">
            {t('today.weight.label')}
          </label>
          {readOnly ? (
            <span className="text-sm text-muted">{t('offline.needsConnection')}</span>
          ) : (
            <button type="button" onClick={onMore} className="min-h-11 self-start text-left text-sm font-semibold text-link">
              {t('today.weight.more')}
            </button>
          )}
        </div>
        <div className="flex h-12 items-center gap-1.5 rounded-control bg-surface-2 px-3.5 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-focus">
          <input
            id={id}
            inputMode="decimal"
            autoComplete="off"
            value={text}
            readOnly={readOnly}
            placeholder={toInputText(progress.latestWeightKg, i18n.language)}
            onChange={(event) => {
              setText(event.target.value);
              setSaved(false);
            }}
            aria-invalid={errors.weightKg ? true : undefined}
            aria-describedby={message ? messageId : undefined}
            className="w-12 border-0 bg-transparent text-right font-display text-lg font-bold text-ink outline-none placeholder:text-muted"
          />
          <span className="text-sm text-muted">{t('common.kg')}</span>
        </div>
        <button type="submit" disabled={busy || readOnly} className="motion-press h-12 rounded-control bg-ink px-4.5 text-[15px] font-semibold text-bg disabled:opacity-50">
          {t('common.save')}
        </button>
      </div>
      {message && (
        <span id={messageId} className="text-sm font-medium text-link">
          {message}
        </span>
      )}
      <span role="status" className="text-sm font-semibold text-good empty:hidden">
        {saved ? t('today.weight.saved') : ''}
      </span>
    </form>
  );
}
