import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { PlanDay, Today, Workout } from '../api/gymTypes';
import { CheckIcon } from '../shell/icons';
import { dayLabel } from '../workout/gymText';

interface WorkoutLineProps {
  today: Today;
  onLogOwn: () => void;
  onEdit: (workout: Workout, day: PlanDay) => void;
}

/** ORG-4b, ORG-4c: today with nothing left to do: what was done with Edit, the rest day, or that nothing is logged. */
export function WorkoutLine({ today, onLogOwn, onEdit }: WorkoutLineProps) {
  const { t } = useTranslation();
  const { day } = today;
  return (
    <section aria-label={t('gym.today.label')} className="flex flex-col rounded-card bg-surface px-5 py-2">
      {day.workouts.map((logged) => (
        <DoneLine key={logged.id} workout={logged} onEdit={() => onEdit(logged, day)} />
      ))}
      <QuietDay today={today} />
      <button type="button" onClick={onLogOwn} className="min-h-12 self-start text-sm font-semibold text-link">
        {t('gym.logOwn')}
      </button>
    </section>
  );
}

function DoneLine({ workout, onEdit }: { workout: Workout; onEdit: () => void }) {
  const { t } = useTranslation();
  const name = workout.sessionType ? t(`gym.session.${workout.sessionType}`) : t('gym.ownWorkout');
  return (
    <Line>
      <span className="text-good">
        <CheckIcon size={18} />
      </span>
      <span className="min-w-0 flex-1 font-semibold">{t('gym.today.doneLine', { session: name })}</span>
      <button type="button" aria-label={`${t('gym.edit')} ${name}`} onClick={onEdit} className="min-h-12 px-1 text-sm font-semibold text-link">
        {t('gym.edit')}
      </button>
    </Line>
  );
}

/** GYM-02b: the rest day and the next session. GYM-07g: without the plan, only when nothing is logged. */
function QuietDay({ today }: { today: Today }) {
  const { t, i18n } = useTranslation();
  const { day, next } = today;
  if (!today.followPlan) {
    return day.workouts.length === 0 ? <Line>{t('gym.today.nothingYet')}</Line> : null;
  }
  if (day.status !== 'REST') {
    return null;
  }
  return (
    <Line>
      <span className="font-semibold">{t('gym.today.restDay')}</span>
      {next && <span className="min-w-0 text-sm text-muted">{t('gym.today.next', { day: dayLabel(next.date, i18n.language), session: t(`gym.session.${next.type}`) })}</span>}
    </Line>
  );
}

function Line({ children }: { children: ReactNode }) {
  return <div className="flex min-h-12 flex-wrap items-center gap-x-3 border-b border-line text-[15px]">{children}</div>;
}
