import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { PftApi } from '../api/apiClient';
import type { PlanDay, Workout } from '../api/gymTypes';
import { editOf, startOwn, startPlanned, type WorkoutDraft } from '../workout/draft';
import { belgradeToday } from '../workout/gymText';
import type { LocalWorkout } from '../workout/localWorkouts';

/** The workout on the Workout screen, if any, and the ways to open one: planned (GYM-02), own (GYM-07) or logged (GYM-03h). */
export function useOpenWorkout(api: Pick<PftApi, 'listExercises'>, localWorkouts: LocalWorkout[]) {
  const { i18n } = useTranslation();
  const [open, setOpen] = useState<WorkoutDraft>();
  const keptCopy = (id: string) => localWorkouts.find((workout) => workout.draft.id === id)?.draft;

  /** WRK-4: an unfinished workout of the same session is continued. */
  function start(day: PlanDay, deload: boolean) {
    const unfinished = localWorkouts.find(
      (workout) => workout.state === 'open' && workout.draft.date === day.date && workout.draft.sessionType === day.session?.type,
    );
    if (unfinished) {
      setOpen(unfinished.draft);
    } else if (day.session) {
      setOpen(startPlanned({ id: crypto.randomUUID(), date: day.date, session: day.session, deload }, i18n.language));
    }
  }

  async function openLogged(workout: Workout, day: PlanDay) {
    const catalogue = await api.listExercises().catch(() => []);
    setOpen(keptCopy(workout.id) ?? editOf(workout, day.session?.exercises ?? [], catalogue, i18n.language));
  }

  return {
    open,
    start,
    startOwnWorkout: () => setOpen(startOwn(crypto.randomUUID(), belgradeToday())),
    edit: (workout: Workout, day: PlanDay) => void openLogged(workout, day),
    continueWorkout: (workout: LocalWorkout) => setOpen(workout.draft),
    close: () => setOpen(undefined),
  };
}
