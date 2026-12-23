import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import type { DayLog, DayLogRequest, Progress } from '../api/progressTypes';
import { EMPTY_ENTRY, isFilled, type DayLogEntry } from '../progress/dayLogEntry';
import { SleepWeightFields } from '../progress/SleepWeightFields';
import { useDayLogForm } from '../progress/useDayLogForm';
import { Button } from '../ui/Button';
import { FormProblem } from '../ui/fields';

interface MorningCardProps {
  progress: Progress;
  /** LOG-6: keeps the day's waist and steps. */
  change: (date: string, log: DayLogRequest) => Promise<DayLog>;
  onSaved: () => void;
  /** ORG-1e: true while something is filled in, so the card is not taken away under my hands. */
  onTyping: (typing: boolean) => void;
}

/** ORG-1a, ORG-1b: last night's sleep and this morning's weight, saved together with one Save. */
export function MorningCard({ progress, change, onSaved, onTyping }: MorningCardProps) {
  const { t } = useTranslation();
  const titleId = useId();
  const { entry, setEntry, errors, busy, submit } = useDayLogForm({
    date: progress.today,
    initial: EMPTY_ENTRY,
    change,
    onSaved: () => {
      onTyping(false);
      onSaved();
    },
  });

  function fill(values: Partial<DayLogEntry>) {
    const next = { ...entry, ...values };
    setEntry(next);
    onTyping(isFilled(next));
  }

  return (
    <form onSubmit={submit} aria-labelledby={titleId} className="flex flex-col gap-3.5 rounded-card bg-surface px-5 py-4">
      <h2 id={titleId} className="font-display text-lg font-bold">
        {t('today.morning.title')}
      </h2>
      <SleepWeightFields entry={entry} errors={errors} latestWeightKg={progress.latestWeightKg} onChange={fill} />
      <FormProblem message={errors.form} />
      <Button type="submit" className="motion-press" disabled={busy || !isFilled(entry)}>
        {t('common.save')}
      </Button>
    </form>
  );
}
