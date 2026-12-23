import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import type { DayLog, DayLogRequest } from '../api/progressTypes';
import { fieldsNotNumbers, hasCleared, requestOf, type DayLogEntry } from './dayLogEntry';
import { errorsFrom, type LogErrors } from './logErrors';

interface DayLogFormOptions {
  date: string;
  initial: DayLogEntry;
  /** LOG-6: keeps the values that are not in the form. */
  change: (date: string, log: DayLogRequest) => Promise<DayLog>;
  onSaved: () => void;
}

/** ORG-1b, ORG-7e: a form for some of a day's values, saved in one request that leaves the others as they are. */
export function useDayLogForm({ date, initial, change, onSaved }: DayLogFormOptions) {
  const { t } = useTranslation();
  const [entry, setEntry] = useState(initial);
  const [errors, setErrors] = useState<LogErrors>({});
  const [busy, setBusy] = useState(false);

  /** What stops this entry from being sent, if anything. */
  function problems(): LogErrors | undefined {
    const notNumbers = fieldsNotNumbers(entry);
    if (notNumbers.length > 0) {
      return Object.fromEntries(notNumbers.map((field) => [field, t('today.morning.notNumber')]));
    }
    return hasCleared(initial, entry) ? { form: t('log.cannotClear') } : undefined;
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    const found = problems();
    if (found) {
      setErrors(found);
      return;
    }
    setBusy(true);
    try {
      await change(date, requestOf(entry));
      onSaved();
    } catch (error) {
      setErrors(errorsFrom(error, t));
    } finally {
      setBusy(false);
    }
  }

  return { entry, setEntry, errors, busy, submit: (event: FormEvent) => void submit(event) };
}
