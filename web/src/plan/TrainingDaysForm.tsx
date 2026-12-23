import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { WEEKDAYS, type TrainingChoice, type TrainingRequest, type Weekday } from '../api/types';
import { EquipmentField, ExperienceField, SessionLengthField } from '../onboarding/steps/trainingFields';
import { useSave } from '../onboarding/useSave';
import { DownIcon } from '../shell/icons';
import { Button } from '../ui/Button';
import { FormProblem } from '../ui/fields';
import { parseDecimal } from '../ui/numbers';
import { weekdayName } from '../workout/gymText';
import { conflictTexts } from './scheduleConflict';

const DAY_COUNTS = [2, 3, 4, 5, 6];

interface TrainingDaysFormProps {
  training: TrainingChoice;
  trainingDays: Weekday[];
  onSave: (request: TrainingRequest) => Promise<void>;
}

/** ORG-8b, ORG-8c: how many days a week, which weekdays, and the answers the sessions are made from, with one Save. */
export function TrainingDaysForm({ training, trainingDays, onSave }: TrainingDaysFormProps) {
  const { t, i18n } = useTranslation();
  const titleId = useId();
  const [daysPerWeek, setDaysPerWeek] = useState(training.daysPerWeek);
  const [weekdays, setWeekdays] = useState(trainingDays);
  const [session, setSession] = useState(String(training.sessionMinutes));
  const [experience, setExperience] = useState(training.experience);
  const [equipment, setEquipment] = useState(training.equipment);
  const [conflicts, setConflicts] = useState<string[]>([]);
  const { save, saving, fields, general } = useSave(saveOrNameClash);
  const matches = weekdays.length === daysPerWeek;

  async function saveOrNameClash(request: TrainingRequest) {
    try {
      await onSave(request);
    } catch (error) {
      const texts = conflictTexts(error, t, i18n.language);
      if (!texts) {
        throw error;
      }
      setConflicts(texts);
    }
  }

  function toggle(day: Weekday) {
    setWeekdays(weekdays.includes(day) ? weekdays.filter((chosen) => chosen !== day) : [...weekdays, day]);
    setConflicts([]);
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    setConflicts([]);
    void save({
      daysPerWeek,
      // An empty or unreadable length is sent as 0, so the API answers with the allowed range (ONB-1).
      sessionMinutes: parseDecimal(session) ?? 0,
      experience,
      equipment,
      trainingDays: WEEKDAYS.filter((day) => weekdays.includes(day)),
    });
  }

  return (
    <section aria-labelledby={titleId}>
      <form onSubmit={submit} className="flex flex-col gap-4 rounded-card bg-surface px-5 py-4">
        <h2 id={titleId} className="font-display text-lg font-bold">
          {t('gym.settings.days')}
        </h2>
        <ToggleRow label={t('gym.settings.perWeek')}>
          {DAY_COUNTS.map((count) => (
            <Toggle key={count} pressed={count === daysPerWeek} onClick={() => setDaysPerWeek(count)}>
              {count}
            </Toggle>
          ))}
        </ToggleRow>
        <ToggleRow label={t('gym.settings.which')}>
          {WEEKDAYS.map((day) => (
            <Toggle key={day} pressed={weekdays.includes(day)} onClick={() => toggle(day)}>
              <span aria-hidden="true">{weekdayName(day, i18n.language, 'short')}</span>
              <span className="sr-only">{weekdayName(day, i18n.language)}</span>
            </Toggle>
          ))}
        </ToggleRow>
        {!matches && <p className="text-sm font-medium text-link">{t('gym.settings.choose', { count: daysPerWeek, chosen: weekdays.length })}</p>}
        {conflicts.map((text) => (
          <FormProblem key={text} message={text} />
        ))}
        <div className="flex flex-col divide-y divide-line border-t border-line">
          <OpeningRow name={t('onboarding.training.session')} value={`${session} ${t('common.min')}`} mustOpen={fields.sessionMinutes !== undefined}>
            <SessionLengthField value={session} onChange={setSession} error={fields.sessionMinutes} />
          </OpeningRow>
          <OpeningRow name={t('onboarding.training.experience')} value={t(`onboarding.training.${experience}`)}>
            <ExperienceField value={experience} onChange={setExperience} error={fields.experience} hideLegend />
          </OpeningRow>
          <OpeningRow name={t('onboarding.training.equipment')} value={String(equipment.length)}>
            <EquipmentField values={equipment} onChange={setEquipment} />
          </OpeningRow>
        </div>
        <FormProblem message={general} />
        <Button type="submit" disabled={saving || !matches}>
          {t('common.save')}
        </Button>
      </form>
    </section>
  );
}

function ToggleRow({ label, children }: { label: string; children: ReactNode }) {
  const id = useId();
  return (
    <div role="group" aria-labelledby={id} className="flex flex-col gap-2">
      <span id={id} className="text-sm text-muted">
        {label}
      </span>
      <div className="flex gap-1.5">{children}</div>
    </div>
  );
}

function Toggle({ pressed, onClick, children }: { pressed: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className="min-h-12 min-w-0 flex-1 rounded-control bg-surface-2 text-[13px] font-semibold first-letter:uppercase aria-pressed:bg-ink aria-pressed:text-bg"
    >
      {children}
    </button>
  );
}

interface OpeningRowProps {
  name: string;
  value: string;
  /** Something inside needs attention. */
  mustOpen?: boolean;
  children: ReactNode;
}

/** A row with its value that opens to change it. */
function OpeningRow({ name, value, mustOpen = false, children }: OpeningRowProps) {
  const [open, setOpen] = useState(false);
  const wasForced = useRef(false);
  useEffect(() => {
    if (mustOpen && !wasForced.current) setOpen(true);
    wasForced.current = mustOpen;
  }, [mustOpen]);
  return (
    <div className="flex flex-col">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex min-h-13 items-center justify-between gap-3 text-left text-[15px]">
        <span className="font-semibold">{name}</span>{' '}
        <span className="flex items-center gap-2 text-sm text-muted">
          {value}
          <span className={open ? 'rotate-180' : ''}>
            <DownIcon />
          </span>
        </span>
      </button>
      {open && <div className="pb-3">{children}</div>}
    </div>
  );
}
