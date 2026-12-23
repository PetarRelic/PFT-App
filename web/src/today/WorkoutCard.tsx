import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { PlanDay, Today, Workout } from '../api/gymTypes';
import { CheckIcon, DownIcon, PlayIcon } from '../shell/icons';
import { Button } from '../ui/Button';
import { formatNumber } from '../ui/numbers';
import { exerciseLine } from '../workout/exerciseLine';
import { exerciseName } from '../workout/gymText';
import { weightIncrease } from './todayView';

interface WorkoutCardProps {
  today: Today;
  onStart: (day: PlanDay) => void;
  onLogOwn: () => void;
  onEdit: (workout: Workout, day: PlanDay) => void;
}

/** UI-1, ORG-4a: the workout or cardio still to do today (GYM-02). Afterwards WorkoutLine takes its place. */
export function WorkoutCard({ today, onStart, onLogOwn, onEdit }: WorkoutCardProps) {
  const { t } = useTranslation();
  return (
    <section aria-label={t('gym.today.trainingDay')} className="flex flex-col gap-4 rounded-card bg-ink p-5 text-bg">
      <PlannedDay today={today} onStart={onStart} />
      <LoggedWorkouts day={today.day} onEdit={onEdit} />
      <button type="button" onClick={onLogOwn} className="min-h-12 self-start rounded-pill border border-bg/40 px-4 text-sm font-semibold hover:bg-bg/10">
        {t('gym.logOwn')}
      </button>
    </section>
  );
}

function PlannedDay({ today, onStart }: { today: Today; onStart: (day: PlanDay) => void }) {
  const { t, i18n } = useTranslation();
  const [open, setOpen] = useState(false);
  const { day } = today;
  if (day.status === 'CARDIO') {
    return (
      <div className="flex flex-col gap-1">
        <Eyebrow>{t('gym.session.CARDIO')}</Eyebrow>
        <p className="font-display text-2xl font-bold">{t('gym.today.cardio')}</p>
        <p className="text-sm opacity-80">{t('gym.today.steps', { steps: formatNumber(today.stepTarget, i18n.language) })}</p>
      </div>
    );
  }
  if (!day.session) {
    return null;
  }
  const increase = weightIncrease(day.session);
  const eyebrow = today.sessionOfWeek && today.sessionsInWeek
    ? t('gym.today.place', { number: today.sessionOfWeek, count: today.sessionsInWeek })
    : t('gym.today.trainingDay');
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Eyebrow>{eyebrow}</Eyebrow>
        {increase && (
          <span className="rounded-pill bg-accent px-2.5 py-1 text-xs font-semibold text-accent-ink">
            {t('gym.today.badge', { kg: formatNumber(increase.kg, i18n.language), exercise: exerciseName(increase.exercise, i18n.language) })}
          </span>
        )}
      </div>
      <div className="flex flex-col gap-1">
        <h2 className="font-display text-[26px] font-bold tracking-tight">{t(`gym.session.${day.session.type}`)}</h2>
        <span className="text-sm opacity-80">{t('gym.today.length', { exercises: day.session.exercises.length, minutes: today.sessionMinutes })}</span>
      </div>
      {today.deload && <p className="rounded-control bg-accent px-3 py-2 text-sm font-semibold text-accent-ink">{t('gym.today.deload')}</p>}
      <div className="flex items-center justify-between gap-3">
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex min-h-12 items-center gap-1.5 text-sm font-semibold underline-offset-4 hover:underline">
          {t(open ? 'gym.today.hideExercises' : 'gym.today.showExercises')}
          <span className={open ? 'rotate-180' : ''}>
            <DownIcon />
          </span>
        </button>
        <Button className="motion-press gap-2" onClick={() => onStart(day)}>
          <PlayIcon />
          {t('gym.today.start')}
        </Button>
      </div>
      {open && (
        <ul className="flex flex-col gap-1">
          {day.session.exercises.map((exercise) => (
            <li key={exercise.position} className="flex justify-between gap-3 text-sm">
              <span className="font-semibold">{exerciseName(exercise, i18n.language)}</span>
              <span className="opacity-80">{exerciseLine(exercise, t, i18n.language)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function LoggedWorkouts({ day, onEdit }: { day: PlanDay; onEdit: (workout: Workout, day: PlanDay) => void }) {
  const { t } = useTranslation();
  if (day.workouts.length === 0) {
    return null;
  }
  return (
    <ul className="flex flex-col gap-2">
      {day.workouts.map((logged) => {
        const name = logged.sessionType ? t(`gym.session.${logged.sessionType}`) : t('gym.ownWorkout');
        return (
          <li key={logged.id} className="flex items-center justify-between gap-3 rounded-control bg-bg/10 px-3 py-2">
            <span className="flex items-center gap-2 font-semibold">
              <CheckIcon size={18} />
              <span>{name}</span>
            </span>
            <button
              type="button"
              aria-label={`${t('gym.edit')} ${name}`}
              onClick={() => onEdit(logged, day)}
              className="min-h-12 rounded-pill px-3 text-sm font-semibold underline"
            >
              {t('gym.edit')}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function Eyebrow({ children }: { children: string }) {
  return <span className="text-xs font-semibold tracking-wider uppercase opacity-75">{children}</span>;
}
