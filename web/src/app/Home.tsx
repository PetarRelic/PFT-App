import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { PftApi } from '../api/apiClient';
import type { PlanDay, Workout } from '../api/gymTypes';
import { MealsScreen } from '../meals/MealsScreen';
import { PlanScreen } from '../plan/PlanScreen';
import { ProgressScreen } from '../progress/ProgressScreen';
import { ProfileScreen } from '../profile/ProfileScreen';
import { TodayScreen } from '../today/TodayScreen';
import { editOf, startOwn, startPlanned, type WorkoutDraft } from '../workout/draft';
import { belgradeToday } from '../workout/gymText';
import type { LocalWorkout, LocalWorkoutStore } from '../workout/localWorkouts';
import { useSyncSnapshot } from '../workout/useSync';
import { WorkoutScreen } from '../workout/WorkoutScreen';
import { WorkoutSync } from '../workout/workoutSync';

type Tab = 'today' | 'plan' | 'meals' | 'progress' | 'profile';
/** UI-5: Meals sits between Plan and Progress. */
const TABS: Tab[] = ['today', 'plan', 'meals', 'progress', 'profile'];

interface HomeProps {
  api: PftApi;
  email: string;
  disclaimerVersion: number;
  workoutStore: LocalWorkoutStore;
  onLogOut: () => void;
  onDeleted: () => void;
}

/** The signed-in app: Today, Plan, Meals, Progress and Profile, and the Workout screen over them while a workout is open. */
export function Home({ api, email, disclaimerVersion, workoutStore, onLogOut, onDeleted }: HomeProps) {
  const { t, i18n } = useTranslation();
  const [tab, setTab] = useState<Tab>('today');
  const [open, setOpen] = useState<WorkoutDraft>();
  const sync = useMemo(() => new WorkoutSync(workoutStore, api.saveWorkout, email), [workoutStore, api, email]);
  const snapshot = useSyncSnapshot(sync);
  useWorkoutSending(sync);

  const loadToday = useCallback(() => api.getToday(), [api]);
  const loadWeek = useCallback((date?: string) => api.getWeekPlan(date), [api]);
  const kept = (id: string) => snapshot.workouts.find((workout) => workout.draft.id === id)?.draft;

  function start(day: PlanDay, deload: boolean) {
    const unfinished = snapshot.workouts.find(
      (workout) => workout.state === 'open' && workout.draft.date === day.date && workout.draft.sessionType === day.session?.type,
    );
    if (unfinished) {
      setOpen(unfinished.draft);
    } else if (day.session) {
      setOpen(startPlanned({ id: crypto.randomUUID(), date: day.date, session: day.session, deload }, i18n.language));
    }
  }

  async function edit(workout: Workout, day: PlanDay) {
    const catalogue = await api.listExercises().catch(() => []);
    setOpen(kept(workout.id) ?? editOf(workout, day.session?.exercises ?? [], catalogue, i18n.language));
  }

  const workoutActions = {
    onStart: start,
    onLogOwn: () => setOpen(startOwn(crypto.randomUUID(), belgradeToday())),
    onEdit: (workout: Workout, day: PlanDay) => void edit(workout, day),
  };

  if (open) {
    return <WorkoutScreen key={open.id} initial={open} sync={sync} api={api} onClose={() => setOpen(undefined)} />;
  }
  return (
    <>
      <nav aria-label={t('app.name')} className="grid grid-cols-5 gap-0.5 rounded-pill bg-surface-2 p-1">
        {TABS.map((item) => (
          <button
            key={item}
            type="button"
            aria-current={tab === item ? 'page' : undefined}
            onClick={() => setTab(item)}
            className="min-h-11 rounded-pill px-0.5 text-[13px] font-semibold sm:text-sm aria-[current=page]:bg-surface aria-[current=page]:shadow-sm"
          >
            {t(`nav.${item}`)}
          </button>
        ))}
      </nav>
      {tab === 'today' && (
        <TodayScreen
          loadTargets={api.getTargets}
          loadToday={loadToday}
          refreshKey={snapshot.saved.size}
          localWorkouts={snapshot.workouts}
          onContinue={(workout: LocalWorkout) => setOpen(workout.draft)}
          onDiscard={(id) => void sync.discard(id)}
          progressApi={api}
          loadMealDay={api.getMealDay}
          onOpenMeals={() => setTab('meals')}
          {...workoutActions}
        />
      )}
      {tab === 'plan' && <PlanScreen loadWeek={loadWeek} moveTrainingDays={api.moveTrainingDays} today={belgradeToday()} {...workoutActions} />}
      {tab === 'meals' && <MealsScreen api={api} today={belgradeToday()} />}
      {tab === 'progress' && <ProgressScreen api={api} />}
      {tab === 'profile' && <ProfileScreen api={api} email={email} disclaimerVersion={disclaimerVersion} onLogOut={onLogOut} onDeleted={onDeleted} />}
    </>
  );
}

/** WRK-4: unsent workouts go out when the app opens and whenever the connection comes back. */
function useWorkoutSending(sync: WorkoutSync) {
  useEffect(() => {
    const sendPending = () => void sync.syncPending();
    void sync.load().then(sendPending);
    window.addEventListener('online', sendPending);
    return () => window.removeEventListener('online', sendPending);
  }, [sync]);
}
