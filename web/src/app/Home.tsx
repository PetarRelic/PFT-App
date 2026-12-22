import { Suspense, useCallback, useEffect, useMemo, useRef, useState, type ComponentType } from 'react';
import { useTranslation } from 'react-i18next';
import type { PftApi } from '../api/apiClient';
import type { PlanDay, Workout } from '../api/gymTypes';
import type { MealType } from '../api/mealTypes';
import { MealsIcon, PlanIcon, ProfileIcon, ProgressIcon, TodayIcon } from '../shell/icons';
import { TodayScreen } from '../today/TodayScreen';
import { editOf, startOwn, startPlanned, type WorkoutDraft } from '../workout/draft';
import { belgradeTime, belgradeToday, dayLabel } from '../workout/gymText';
import type { LocalWorkout, LocalWorkoutStore } from '../workout/localWorkouts';
import { useSyncSnapshot } from '../workout/useSync';
import { WorkoutSync } from '../workout/workoutSync';
import { MealsScreen, PlanScreen, prefetchScreens, ProfileScreen, ProgressScreen, WorkoutScreen } from './lazyScreens';

type Tab = 'today' | 'plan' | 'meals' | 'progress' | 'profile';
/** UI-5: Meals sits between Plan and Progress. LOOK-1: each tab has an icon. */
const TABS: { tab: Tab; Icon: ComponentType<{ size?: number }> }[] = [
  { tab: 'today', Icon: TodayIcon },
  { tab: 'plan', Icon: PlanIcon },
  { tab: 'meals', Icon: MealsIcon },
  { tab: 'progress', Icon: ProgressIcon },
  { tab: 'profile', Icon: ProfileIcon },
];

interface HomeProps {
  api: PftApi;
  email: string;
  disclaimerVersion: number;
  workoutStore: LocalWorkoutStore;
  onLogOut: () => void;
  onDeleted: () => void;
  /** AIL-7: the account has AI food logging. */
  canDescribeMeals?: boolean;
  /** PWA-5: set while the app runs offline from the copy of Today on this phone. */
  offline?: OfflineCopy;
}

interface OfflineCopy {
  savedAt: string;
  date: string;
}

/** The signed-in app: Today, Plan, Meals, Progress and Profile, and the Workout screen over them while a workout is open. */
export function Home({ api, email, disclaimerVersion, workoutStore, onLogOut, onDeleted, canDescribeMeals = false, offline }: HomeProps) {
  const { i18n } = useTranslation();
  const [tab, setTab] = useState<Tab>('today');
  const [mealSlot, setMealSlot] = useState<MealType>();
  const [dinnerFromToday, setDinnerFromToday] = useState(false);
  const [open, setOpen] = useState<WorkoutDraft>();
  const screenRef = useScreenFocus(tab);
  const sync = useMemo(() => new WorkoutSync(workoutStore, api.saveWorkout, email), [workoutStore, api, email]);
  const snapshot = useSyncSnapshot(sync);
  useWorkoutSending(sync);
  useEffect(prefetchScreens, []);

  const loadToday = useCallback(() => api.getToday(), [api]);
  const loadWeek = useCallback((date?: string) => api.getWeekPlan(date), [api]);
  const openTab = (next: Tab) => {
    setMealSlot(undefined);
    setDinnerFromToday(false);
    setTab(next);
  };
  const openMeals = (slot?: MealType) => {
    setMealSlot(slot);
    setTab('meals');
  };
  /** DIN-10c: the Dinner suggestion over Meals, with Back to Today. */
  const openDinner = () => {
    openMeals('DINNER');
    setDinnerFromToday(true);
  };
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
    return (
      <Suspense fallback={<ScreenLoading />}>
        <WorkoutScreen key={open.id} initial={open} sync={sync} api={api} onClose={() => setOpen(undefined)} />
      </Suspense>
    );
  }
  return (
    <>
      {offline && <OfflineBar copy={offline} />}
      <div ref={screenRef} key={tab} className="motion-enter flex flex-col gap-4 pb-24">
        <Suspense fallback={<ScreenLoading />}>
        {tab === 'today' && (
          <TodayScreen
            date={offline?.date}
            readOnly={offline !== undefined}
            loadToday={loadToday}
            refreshKey={snapshot.saved.size}
            localWorkouts={snapshot.workouts}
            onContinue={(workout: LocalWorkout) => setOpen(workout.draft)}
            onDiscard={(id) => void sync.discard(id)}
            progressApi={api}
            loadMealDay={api.getMealDay}
            onOpenMeals={openMeals}
            dinnerApi={api}
            onOpenDinner={openDinner}
            {...workoutActions}
          />
        )}
        {tab === 'plan' && <PlanScreen loadWeek={loadWeek} moveTrainingDays={api.moveTrainingDays} today={belgradeToday()} {...workoutActions} />}
        {tab === 'meals' && (
          <MealsScreen
            api={api}
            today={belgradeToday()}
            initialSlot={mealSlot}
            openDinner={dinnerFromToday}
            onDinnerBack={() => openTab('today')}
            canDescribeMeals={canDescribeMeals}
          />
        )}
        {tab === 'progress' && <ProgressScreen api={api} />}
        {tab === 'profile' && <ProfileScreen api={api} email={email} disclaimerVersion={disclaimerVersion} onLogOut={onLogOut} onDeleted={onDeleted} />}
        </Suspense>
      </div>
      <TabBar current={tab} onChange={openTab} onlyToday={offline !== undefined} />
    </>
  );
}

/** LOOK-1: the tabs at the bottom of the screen, above the phone's home indicator. */
function TabBar({ current, onChange, onlyToday }: { current: Tab; onChange: (tab: Tab) => void; onlyToday: boolean }) {
  const { t } = useTranslation();
  return (
    <nav aria-label={t('nav.label')} className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-surface pb-[max(env(safe-area-inset-bottom),8px)]">
      <ul className="mx-auto grid max-w-xl grid-cols-5 px-2 pt-2">
        {TABS.map(({ tab, Icon }) => (
          <li key={tab} className="flex justify-center">
            <button
              type="button"
              aria-current={current === tab ? 'page' : undefined}
              disabled={onlyToday && tab !== 'today'}
              onClick={() => onChange(tab)}
              className="motion-press group disabled:opacity-40 flex min-h-13 w-full max-w-20 flex-col items-center justify-center gap-0.5 rounded-control text-[11px] font-medium text-muted aria-[current=page]:font-semibold aria-[current=page]:text-ink"
            >
              <span className="group-aria-[current=page]:text-accent">
                <Icon size={22} />
              </span>
              {t(`nav.${tab}`)}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** PWA-5, PWA-6: says the app is offline, and since when the data is, or that it is an earlier day's. */
function OfflineBar({ copy }: { copy: OfflineCopy }) {
  const { t, i18n } = useTranslation();
  const text =
    copy.date === belgradeToday()
      ? t('offline.since', { time: belgradeTime(copy.savedAt) })
      : t('offline.lastSeen', { day: dayLabel(copy.date, i18n.language) });
  return (
    <p role="status" className="rounded-control bg-tint px-4 py-3 text-sm font-semibold">
      {text}
    </p>
  );
}

/** A11Y-4: after a tab change, focus goes to the new screen's title, so screen readers start there. */
function useScreenFocus(tab: Tab) {
  const ref = useRef<HTMLDivElement>(null);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return undefined;
    }
    return ref.current ? whenTitleShows(ref.current, focusTitle) : undefined;
  }, [tab]);
  return ref;
}

function focusTitle(title: HTMLHeadingElement) {
  title.tabIndex = -1;
  title.focus({ preventScroll: false });
}

/** PERF-4: a screen opened for the first time loads before its title shows, so this waits for it. */
function whenTitleShows(screen: HTMLElement, act: (title: HTMLHeadingElement) => void): () => void {
  const title = screen.querySelector('h1');
  if (title) {
    act(title);
    return () => undefined;
  }
  const observer = new MutationObserver(() => {
    const shown = screen.querySelector('h1');
    if (shown) {
      observer.disconnect();
      act(shown);
    }
  });
  observer.observe(screen, { childList: true, subtree: true });
  return () => observer.disconnect();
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

function ScreenLoading() {
  const { t } = useTranslation();
  return (
    <p role="status" className="text-muted">
      {t('common.loading')}
    </p>
  );
}
