import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ApiError } from '../api/ApiError';
import { WEEKDAYS, type FieldError, type Weekday } from '../api/types';
import { Button } from '../ui/Button';
import { weekdayName } from '../workout/gymText';

interface MoveDaysProps {
  trainingDays: Weekday[];
  onSave: (days: Weekday[]) => Promise<void>;
}

/** GYM-06: pick other weekdays for the same number of training days; SPL-3 conflicts come back in plain words. */
export function MoveDays({ trainingDays, onSave }: MoveDaysProps) {
  const { t, i18n } = useTranslation();
  const [open, setOpen] = useState(false);
  const [chosen, setChosen] = useState<Weekday[]>(trainingDays);
  const [messages, setMessages] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  function toggle(day: Weekday) {
    setChosen(chosen.includes(day) ? chosen.filter((candidate) => candidate !== day) : [...chosen, day]);
    setMessages([]);
  }

  function conflictText(error: FieldError): string {
    const names = (error.days ?? []).map((day) => weekdayName(day, i18n.language));
    const days = new Intl.ListFormat(i18n.language, { type: 'conjunction' }).format(names);
    const text = t(`gym.plan.conflict.${error.rule}`, { days });
    return text.charAt(0).toLocaleUpperCase(i18n.language) + text.slice(1);
  }

  async function save() {
    setSaving(true);
    try {
      await onSave(WEEKDAYS.filter((day) => chosen.includes(day)));
      setOpen(false);
    } catch (error) {
      const conflict = error instanceof ApiError && error.code === 'SCHEDULE_CONFLICT';
      setMessages(conflict ? error.errors.map(conflictText) : [t('common.unknownError')]);
    } finally {
      setSaving(false);
    }
  }

  if (!open) {
    return (
      <Button
        variant="secondary"
        onClick={() => {
          setChosen(trainingDays);
          setOpen(true);
        }}
      >
        {t('gym.plan.moveDays')}
      </Button>
    );
  }
  return (
    <fieldset aria-label={t('gym.plan.moveDays')} className="flex flex-col gap-3 rounded-card bg-surface p-5">
      <legend className="sr-only">{t('gym.plan.moveDays')}</legend>
      <p className="text-sm text-muted">{t('gym.plan.moveHint', { count: trainingDays.length })}</p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {WEEKDAYS.map((day) => (
          <label key={day} className="flex min-h-11 items-center gap-2 rounded-control bg-surface-2 px-3 text-sm font-semibold first-letter:uppercase">
            <input type="checkbox" checked={chosen.includes(day)} onChange={() => toggle(day)} className="size-5 accent-accent" />
            <span className="first-letter:uppercase">{weekdayName(day, i18n.language)}</span>
          </label>
        ))}
      </div>
      {messages.map((message) => (
        <p key={message} role="alert" className="text-sm font-semibold text-link">
          {message}
        </p>
      ))}
      <div className="flex gap-2">
        <Button disabled={saving || chosen.length !== trainingDays.length} onClick={() => void save()}>
          {t('common.save')}
        </Button>
        <Button variant="secondary" onClick={() => setOpen(false)}>
          {t('common.cancel')}
        </Button>
      </div>
    </fieldset>
  );
}
