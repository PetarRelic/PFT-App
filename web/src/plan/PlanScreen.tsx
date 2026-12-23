import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CheckIcon } from '../shell/icons';
import type { PlanDay, WeekPlan, Workout } from '../api/gymTypes';
import type { Weekday } from '../api/types';
import { Button } from '../ui/Button';
import { exerciseLine } from '../workout/exerciseLine';
import { HowToButton } from '../howto/HowToButton';
import { dayLabel, exerciseName, isStillOpen } from '../workout/gymText';
import { MoveDays } from './MoveDays';

const DAY_MS = 86_400_000;

interface PlanScreenProps {
  loadWeek: (date?: string) => Promise<WeekPlan>;
  moveTrainingDays: (days: Weekday[]) => Promise<WeekPlan>;
  /** Today in Belgrade (GYM-02e). */
  today: string;
  onStart: (day: PlanDay, deload: boolean) => void;
  onLogOwn: () => void;
  onEdit: (workout: Workout, day: PlanDay) => void;
}

/**
 * UI-2: the week, Monday to Sunday, with each day's session and logged workouts, and Move days (GYM-06). Planned
 * sessions of the last 7 days can still be logged, also once missed (GYM-03i).
 */
export function PlanScreen({ loadWeek, moveTrainingDays, today, onStart, onLogOwn, onEdit }: PlanScreenProps) {
  const { t } = useTranslation();
  const [plan, setPlan] = useState<WeekPlan>();
  const [moved, setMoved] = useState(false);

  const show = useCallback(
    (date?: string) => {
      let active = true;
      void loadWeek(date).then((loaded) => active && setPlan(loaded));
      return () => {
        active = false;
      };
    },
    [loadWeek],
  );

  useEffect(() => show(), [show]);

  if (!plan) {
    return <p className="text-muted">{t('common.loading')}</p>;
  }

  const weekAway = (weeks: number) => new Date(Date.parse(`${plan.weekStart}T00:00:00Z`) + weeks * 7 * DAY_MS).toISOString().slice(0, 10);
  return (
    <section aria-labelledby="plan-title" className="flex flex-col gap-5">
      <div className="flex items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <span className="text-sm font-semibold tracking-wider text-link uppercase">{t('gym.plan.week', { number: plan.weekNumber })}</span>
          <h1 id="plan-title" className="font-display text-3xl font-bold tracking-tight">
            {t('gym.plan.title')}
          </h1>
        </div>
        <div className="flex gap-2">
          <WeekButton label={t('gym.plan.previous')} arrow="←" onClick={() => show(weekAway(-1))} />
          <WeekButton label={t('gym.plan.next')} arrow="→" onClick={() => show(weekAway(1))} />
        </div>
      </div>
      {plan.followPlan && plan.deload && <p className="rounded-control bg-tint px-4 py-3 text-sm font-semibold">{t('gym.today.deload')}</p>}
      {plan.followPlan && plan.volumeFlags.length > 0 && (
        <p className="rounded-control bg-surface-2 px-4 py-3 text-sm">
          {t('gym.plan.volume', { groups: plan.volumeFlags.map((group) => t(`gym.muscle.${group}`)).join(', ') })}
        </p>
      )}
      {moved && (
        <p role="status" className="rounded-control bg-tint px-4 py-3 text-sm font-semibold">
          {t('gym.plan.moved')}
        </p>
      )}
      <ul className="flex flex-col gap-2">
        {plan.days.map((day) => (
          <DayRow key={day.date} day={day} plan={plan} today={today} onStart={onStart} onEdit={onEdit} />
        ))}
      </ul>
      <Button variant="secondary" onClick={onLogOwn}>
        {t('gym.logOwn')}
      </Button>
      {plan.followPlan && (
        <MoveDays
          trainingDays={plan.trainingDays}
          onSave={async (days) => {
            setPlan(await moveTrainingDays(days));
            setMoved(true);
          }}
        />
      )}
    </section>
  );
}

function WeekButton({ label, arrow, onClick }: { label: string; arrow: string; onClick: () => void }) {
  return (
    <button type="button" aria-label={label} onClick={onClick} className="flex size-12 items-center justify-center rounded-pill border border-line bg-surface text-lg">
      {arrow}
    </button>
  );
}

interface DayRowProps {
  day: PlanDay;
  plan: WeekPlan;
  today: string;
  onStart: (day: PlanDay, deload: boolean) => void;
  onEdit: (workout: Workout, day: PlanDay) => void;
}

function DayRow({ day, plan, today, onStart, onEdit }: DayRowProps) {
  const { t, i18n } = useTranslation();
  const open = isStillOpen(day.date, today);
  const session = plan.followPlan ? day.session : undefined;
  const isToday = day.date === today;
  return (
    <li className={`flex flex-col gap-2 rounded-card bg-surface p-4 ${isToday ? 'ring-2 ring-accent' : ''}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col">
          <span className="text-sm text-muted first-letter:uppercase">{dayLabel(day.date, i18n.language)}</span>
          {session ? (
            <span className="font-display text-lg font-bold">{t(`gym.session.${session.type}`)}</span>
          ) : (
            plan.followPlan && <span className="font-display text-lg font-bold">{t(`gym.status.${day.status}`)}</span>
          )}
          {session && session.exercises.length > 0 && (
            <details className="text-sm">
              <summary className="min-h-12 cursor-pointer py-2 text-muted">
                {t(`gym.status.${day.status}`)} · {t('gym.exerciseCount', { count: session.exercises.length })}
              </summary>
              <ul className="flex flex-col gap-1 pb-1">
                {session.exercises.map((exercise) => (
                  <li key={exercise.position} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                    <span className="font-semibold">{exerciseName(exercise, i18n.language)}</span>
                    <span className="flex items-center gap-2">
                      <span className="text-muted">{exerciseLine(exercise, t, i18n.language)}</span>
                      <HowToButton exercise={exercise} />
                    </span>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </div>
        {plan.followPlan && (day.status === 'PLANNED' || day.status === 'MISSED') && open && (
          <button type="button" onClick={() => onStart(day, plan.deload)} className="min-h-12 rounded-pill bg-accent px-4 text-sm font-semibold text-accent-ink">
            {isToday ? t('gym.today.start') : t('gym.plan.logLate')}
          </button>
        )}
      </div>
      {day.workouts.map((logged) => {
        const name = logged.sessionType ? t(`gym.session.${logged.sessionType}`) : t('gym.ownWorkout');
        return (
          <div key={logged.id} className="flex items-center justify-between gap-3 rounded-control bg-surface-2 px-3 py-1">
            <span className="flex items-center gap-1.5 text-sm font-semibold">
              <CheckIcon size={16} />
              {name}
            </span>
            {open && (
              <button type="button" aria-label={`${t('gym.edit')} ${name}`} onClick={() => onEdit(logged, day)} className="min-h-12 px-2 text-sm font-semibold text-link underline">
                {t('gym.edit')}
              </button>
            )}
          </div>
        );
      })}
    </li>
  );
}
