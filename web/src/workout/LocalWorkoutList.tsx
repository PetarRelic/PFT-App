import { useTranslation } from 'react-i18next';
import { dayLabel } from './gymText';
import type { LocalWorkout } from './localWorkouts';
import { problemText } from './problemText';

interface LocalWorkoutListProps {
  workouts: LocalWorkout[];
  onContinue: (workout: LocalWorkout) => void;
  onDiscard: (id: string) => void;
}

/** WRK-3 to WRK-5, WRK-8: workouts kept on this phone, unfinished, waiting to sync, or refused with the reason. */
export function LocalWorkoutList({ workouts, onContinue, onDiscard }: LocalWorkoutListProps) {
  const { t, i18n } = useTranslation();
  if (workouts.length === 0) {
    return null;
  }
  return (
    <section aria-labelledby="local-title" className="flex flex-col gap-3 rounded-card bg-surface p-5">
      <h2 id="local-title" className="font-display text-lg font-bold">
        {t('gym.local.title')}
      </h2>
      <ul className="flex flex-col gap-3">
        {workouts.map((workout) => (
          <li key={workout.draft.id} className="flex flex-col gap-2 border-t border-line pt-3 first:border-0 first:pt-0">
            <div className="flex flex-col">
              <span className="font-semibold">
                {workout.draft.sessionType ? t(`gym.session.${workout.draft.sessionType}`) : t('gym.ownWorkout')}
              </span>
              <span className="text-sm text-muted">{dayLabel(workout.draft.date, i18n.language)}</span>
            </div>
            <p className={`text-sm ${workout.state === 'refused' ? 'font-semibold text-link' : 'text-muted'}`}>{stateText(workout, t)}</p>
            {workout.state !== 'pending' && (
              <div className="flex gap-2">
                <button type="button" onClick={() => onContinue(workout)} className="min-h-12 rounded-pill bg-accent px-4 text-sm font-semibold text-accent-ink">
                  {continueText(workout, t)}
                </button>
                <button type="button" onClick={() => onDiscard(workout.draft.id)} className="min-h-12 rounded-pill border border-line px-4 text-sm font-semibold">
                  {workout.draft.correction ? t('gym.local.discardChanges') : t('gym.local.discard')}
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

type Translate = ReturnType<typeof useTranslation>['t'];

function stateText(workout: LocalWorkout, t: Translate): string {
  if (workout.state === 'open') {
    return workout.draft.correction ? t('gym.local.changesNotSaved') : t('gym.local.open');
  }
  if (workout.state === 'pending') {
    return t('gym.sync.pending');
  }
  return `${t('gym.sync.refused')}: ${workout.problem ? problemText(workout.problem, t) : t('gym.problem.other')}`;
}

function continueText(workout: LocalWorkout, t: Translate): string {
  if (workout.state !== 'open') {
    return t('gym.workout.fix');
  }
  return workout.draft.correction ? t('gym.local.continueEditing') : t('gym.local.continue');
}
