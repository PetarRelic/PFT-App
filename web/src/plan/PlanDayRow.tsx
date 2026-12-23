import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { PlanDay, PlannedSession, Workout } from '../api/gymTypes';
import { HowToButton } from '../howto/HowToButton';
import { CheckIcon, DownIcon } from '../shell/icons';
import { exerciseLine } from '../workout/exerciseLine';
import { exerciseName, isStillOpen, shortDayLabel } from '../workout/gymText';

interface PlanDayRowProps {
  day: PlanDay;
  followPlan: boolean;
  today: string;
  onStart: () => void;
  onEdit: (workout: Workout) => void;
}

/** ORG-8a: one day of the week. A day with a session or a workout opens to its exercises, Log it (GYM-03i) and Edit (GYM-03h). */
export function PlanDayRow({ day, followPlan, today, onStart, onEdit }: PlanDayRowProps) {
  const { t, i18n } = useTranslation();
  const contentId = useId();
  const [open, setOpen] = useState(false);
  const session = followPlan ? day.session : undefined;
  const isToday = day.date === today;
  const loggable = isStillOpen(day.date, today);
  const date = <span className={`w-20 flex-none text-sm ${isToday ? 'font-semibold text-link' : 'text-muted'}`}>{isToday ? t('nav.today') : shortDayLabel(day.date, i18n.language)}</span>;

  if (!session && day.workouts.length === 0) {
    return (
      <li className="flex min-h-13 items-center gap-3 text-[15px] text-muted">
        {date}
        {followPlan && <span>{t(`gym.status.${day.status}`)}</span>}
      </li>
    );
  }
  const name = session ? t(`gym.session.${session.type}`) : t('gym.ownWorkout');
  const done = session ? day.status === 'DONE' : true;
  return (
    <li>
      <button type="button" aria-expanded={open} aria-controls={contentId} onClick={() => setOpen(!open)} className="flex min-h-13 w-full items-center gap-3 text-left text-[15px]">
        {date} <span className="min-w-0 flex-1 font-semibold">{name}</span>{' '}
        <DayState done={done} missed={day.status === 'MISSED'} exercises={session?.exercises.length} />
        <span className={`text-muted ${open ? 'rotate-180' : ''}`}>
          <DownIcon />
        </span>
      </button>
      <div id={contentId} hidden={!open} className="pb-3">
        {session && <Exercises session={session} />}
        {session && loggable && !isToday && !done && (
          <button type="button" onClick={onStart} className="mt-1 min-h-12 rounded-pill bg-accent px-5 text-sm font-semibold text-accent-ink">
            {t('gym.plan.logLate')}
          </button>
        )}
        {day.workouts.map((workout) => (
          <LoggedWorkout key={workout.id} workout={workout} onEdit={loggable ? () => onEdit(workout) : undefined} />
        ))}
      </div>
    </li>
  );
}

function DayState({ done, missed, exercises }: { done: boolean; missed: boolean; exercises?: number }) {
  const { t } = useTranslation();
  if (done) {
    return (
      <span className="flex items-center gap-1 text-[13px] font-semibold text-good">
        <CheckIcon size={16} />
        {t('gym.status.DONE')}
      </span>
    );
  }
  if (missed) {
    return <span className="text-[13px] font-semibold text-link">{t('gym.status.MISSED')}</span>;
  }
  return exercises ? <span className="text-[13px] text-muted">{t('gym.exerciseCount', { count: exercises })}</span> : null;
}

function Exercises({ session }: { session: PlannedSession }) {
  const { t, i18n } = useTranslation();
  return (
    <ul className="flex flex-col">
      {session.exercises.map((exercise) => (
        <li key={exercise.position} className="flex min-h-14 items-center justify-between gap-3 text-sm">
          <span className="flex min-w-0 flex-col">
            <span className="font-semibold">{exerciseName(exercise, i18n.language)}</span>
            <span className="text-muted">{exerciseLine(exercise, t, i18n.language)}</span>
          </span>
          <span className="flex-none">
            <HowToButton exercise={exercise} />
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Edit is missing once the workout can't be changed any more. */
function LoggedWorkout({ workout, onEdit }: { workout: Workout; onEdit?: () => void }) {
  const { t } = useTranslation();
  const name = workout.sessionType ? t(`gym.session.${workout.sessionType}`) : t('gym.ownWorkout');
  return (
    <div className="mt-1 flex min-h-12 items-center justify-between gap-3 rounded-control bg-surface-2 px-3">
      <span className="flex items-center gap-1.5 text-sm font-semibold">
        <CheckIcon size={16} />
        {name}
      </span>
      {onEdit && (
        <button type="button" aria-label={`${t('gym.edit')} ${name}`} onClick={onEdit} className="min-h-12 px-2 text-sm font-semibold text-link underline">
          {t('gym.edit')}
        </button>
      )}
    </div>
  );
}
