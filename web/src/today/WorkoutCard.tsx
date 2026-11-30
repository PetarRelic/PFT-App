import { useTranslation } from 'react-i18next';
import type { PlanDay, Today, Workout } from '../api/gymTypes';
import { Button } from '../ui/Button';
import { formatNumber } from '../ui/numbers';
import { exerciseLine } from '../workout/exerciseLine';
import { dayLabel, exerciseName } from '../workout/gymText';

interface WorkoutCardProps {
  today: Today;
  onStart: (day: PlanDay) => void;
  onLogOwn: () => void;
  onEdit: (workout: Workout, day: PlanDay) => void;
}

/** UI-1: today's workout, rest or cardio day (GYM-02), or only own workouts when the plan is off (GYM-07g). */
export function WorkoutCard({ today, onStart, onLogOwn, onEdit }: WorkoutCardProps) {
  const { t } = useTranslation();
  const { day } = today;
  return (
    <section aria-label={t('gym.today.trainingDay')} className="flex flex-col gap-4 rounded-card bg-ink p-5 text-bg">
      {today.followPlan ? <PlannedDay today={today} onStart={onStart} /> : <OwnDayTitle hasWorkouts={day.workouts.length > 0} />}
      <LoggedWorkouts day={day} onEdit={onEdit} />
      <button
        type="button"
        onClick={onLogOwn}
        className="min-h-11 self-start rounded-pill border border-bg/40 px-4 text-sm font-semibold hover:bg-bg/10"
      >
        {t('gym.logOwn')}
      </button>
    </section>
  );
}

function PlannedDay({ today, onStart }: { today: Today; onStart: (day: PlanDay) => void }) {
  const { t, i18n } = useTranslation();
  const { day } = today;
  const deloadNote = today.deload && day.session && <p className="rounded-control bg-accent px-3 py-2 text-sm font-semibold text-accent-ink">{t('gym.today.deload')}</p>;

  if (day.status === 'CARDIO') {
    return (
      <div className="flex flex-col gap-1">
        <Eyebrow>{t('gym.session.CARDIO')}</Eyebrow>
        <p className="font-display text-2xl font-bold">{t('gym.today.cardio')}</p>
        <p className="text-sm opacity-80">{t('gym.today.steps', { steps: formatNumber(today.stepTarget, i18n.language) })}</p>
      </div>
    );
  }
  if (day.status === 'REST' || !day.session) {
    return (
      <div className="flex flex-col gap-1">
        <Eyebrow>{t('gym.today.restDay')}</Eyebrow>
        {today.next && (
          <p className="text-base font-semibold">
            {t('gym.today.next', { day: dayLabel(today.next.date, i18n.language), session: t(`gym.session.${today.next.type}`) })}
          </p>
        )}
      </div>
    );
  }
  const done = day.status === 'DONE';
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <Eyebrow>{done ? t('gym.today.doneToday') : t('gym.today.trainingDay')}</Eyebrow>
        <h2 className="font-display text-2xl font-bold tracking-tight">{t(`gym.session.${day.session.type}`)}</h2>
        <span className="text-sm opacity-80">{t('gym.exerciseCount', { count: day.session.exercises.length })}</span>
      </div>
      {deloadNote}
      {!done && (
        <>
          <ul className="flex flex-col gap-1">
            {day.session.exercises.map((exercise) => (
              <li key={exercise.position} className="flex justify-between gap-3 text-sm">
                <span className="font-semibold">{exerciseName(exercise, i18n.language)}</span>
                <span className="opacity-80">{exerciseLine(exercise, t, i18n.language)}</span>
              </li>
            ))}
          </ul>
          <Button className="self-end" onClick={() => onStart(day)}>
            {t('gym.today.start')}
          </Button>
        </>
      )}
    </div>
  );
}

function OwnDayTitle({ hasWorkouts }: { hasWorkouts: boolean }) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col gap-1">
      <h2 className="font-display text-2xl font-bold tracking-tight">{t('gym.today.ownTitle')}</h2>
      {!hasWorkouts && <p className="text-sm opacity-80">{t('gym.today.nothingYet')}</p>}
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
            <span className="font-semibold">✓ {name}</span>
            <button
              type="button"
              aria-label={`${t('gym.edit')} ${name}`}
              onClick={() => onEdit(logged, day)}
              className="min-h-11 rounded-pill px-3 text-sm font-semibold underline"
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
