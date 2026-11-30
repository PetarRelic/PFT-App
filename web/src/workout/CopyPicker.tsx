import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { ExerciseItem, Workout } from '../api/gymTypes';
import { dayLabel, exerciseName } from './gymText';

const LATEST = 10;

interface CopyPickerProps {
  listWorkouts: (range: { latest: number }) => Promise<Workout[]>;
  listExercises: () => Promise<ExerciseItem[]>;
  onPick: (workout: Workout, catalogue: ExerciseItem[]) => void;
  onCancel: () => void;
}

/** GYM-07d: my latest workouts, to start a new own workout as a copy of one. */
export function CopyPicker({ listWorkouts, listExercises, onPick, onCancel }: CopyPickerProps) {
  const { t, i18n } = useTranslation();
  const [loaded, setLoaded] = useState<{ workouts: Workout[]; catalogue: ExerciseItem[] }>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([listWorkouts({ latest: LATEST }), listExercises()]).then(
      ([workouts, catalogue]) => active && setLoaded({ workouts, catalogue }),
      () => active && setFailed(true),
    );
    return () => {
      active = false;
    };
  }, [listWorkouts, listExercises]);

  function names(workout: Workout, catalogue: ExerciseItem[]): string {
    return workout.exercises
      .filter((logged) => !logged.skipped)
      .map((logged) => {
        const item = catalogue.find((candidate) => candidate.id === logged.exerciseId);
        return item ? exerciseName(item, i18n.language) : logged.exerciseId;
      })
      .join(', ');
  }

  return (
    <section aria-label={t('gym.workout.copy')} className="flex flex-col gap-3 rounded-card bg-surface p-5">
      <h2 className="font-display text-lg font-bold">{t('gym.workout.copy')}</h2>
      {failed && <p className="text-sm text-link">{t('common.networkError')}</p>}
      {!loaded && !failed && <p className="text-sm text-muted">{t('common.loading')}</p>}
      {loaded?.workouts.length === 0 && <p className="text-sm text-muted">{t('gym.workout.copyEmpty')}</p>}
      <ul className="flex flex-col gap-2">
        {loaded?.workouts.map((workout) => (
          <li key={workout.id}>
            <button
              type="button"
              onClick={() => onPick(workout, loaded.catalogue)}
              className="flex min-h-11 w-full flex-col rounded-control bg-surface-2 px-3 py-2 text-left"
            >
              <span className="font-semibold">
                {dayLabel(workout.date, i18n.language)} · {workout.sessionType ? t(`gym.session.${workout.sessionType}`) : t('gym.ownWorkout')}
              </span>
              <span className="text-sm text-muted">{names(workout, loaded.catalogue)}</span>
            </button>
          </li>
        ))}
      </ul>
      <button type="button" onClick={onCancel} className="min-h-11 self-start rounded-pill border border-line px-4 text-sm font-semibold">
        {t('common.cancel')}
      </button>
    </section>
  );
}
