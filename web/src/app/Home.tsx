import { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { PftApi } from '../api/apiClient';
import type { MealType } from '../api/mealTypes';
import type { LogStep } from '../log/logSteps';
import { useBack } from '../navigation/useBack';
import { TabPageContext } from '../shell/tabPage';
import { TodayScreen } from '../today/TodayScreen';
import { belgradeTime, belgradeToday, dayLabel } from '../workout/gymText';
import type { LocalWorkoutStore } from '../workout/localWorkouts';
import { useSyncSnapshot } from '../workout/useSync';
import { WorkoutSync } from '../workout/workoutSync';
import { LogFlow, MealsScreen, PlanScreen, prefetchScreens, ProfileScreen, ProgressScreen, WorkoutScreen } from './lazyScreens';
import { LogButton, TabBar, type Tab } from './TabBar';
import { useOpenWorkout } from './useOpenWorkout';
import { useSavedNote } from './useSavedNote';
import { useScreenFocus } from './useScreenFocus';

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

/**
 * The signed-in app: Today, Training, Food and Progress, Profile over the tab it was opened from (ORG-7a), what the Log
 * button opens (ORG-7c), and the Workout screen instead of them all while a workout is open.
 */
export function Home({ api, email, disclaimerVersion, workoutStore, onLogOut, onDeleted, canDescribeMeals = false, offline }: HomeProps) {
  const [tab, setTab] = useState<Tab>('today');
  const [profileOpen, setProfileOpen] = useState(false);
  const [mealSlot, setMealSlot] = useState<MealType>();
  const [startAtCheckIn, setStartAtCheckIn] = useState(false);
  const [logStep, setLogStep] = useState<LogStep>();
  const [logButtonShown, showLogButton] = useState(false);
  const [mealText, setMealText] = useState('');
  const [dataVersion, setDataVersion] = useState(0);
  const { saved, showSaved } = useSavedNote();
  const sync = useMemo(() => new WorkoutSync(workoutStore, api.saveWorkout, email), [workoutStore, api, email]);
  const snapshot = useSyncSnapshot(sync);
  const { open, start, startOwnWorkout, edit, continueWorkout, close } = useOpenWorkout(api, snapshot.workouts);
  const screen = profileOpen ? 'profile' : tab;
  const screenRef = useScreenFocus(screen);
  useWorkoutSending(sync);
  useEffect(prefetchScreens, []);

  const loadToday = useCallback(() => api.getToday(), [api]);
  const openTab = (next: Tab) => {
    setMealSlot(undefined);
    setStartAtCheckIn(false);
    setLogStep(undefined);
    setProfileOpen(false);
    setTab(next);
  };
  const openMeals = (slot?: MealType) => {
    openTab('food');
    setMealSlot(slot);
  };
  const openCheckIn = () => {
    openTab('progress');
    setStartAtCheckIn(true);
  };
  const closeLog = () => setLogStep(undefined);
  const somethingLogged = () => {
    setDataVersion((current) => current + 1);
    showSaved();
  };
  useBack(() => openTab('today'), tab !== 'today');
  useBack(() => setProfileOpen(false), profileOpen);
  const tabPage = useMemo(() => ({ openProfile: offline ? undefined : () => setProfileOpen(true), showLogButton }), [offline]);

  if (open) {
    return (
      <Suspense fallback={<ScreenLoading />}>
        <WorkoutScreen key={open.id} initial={open} sync={sync} api={api} onClose={close} />
      </Suspense>
    );
  }
  const scanning = logStep === 'scan';
  return (
    <TabPageContext value={tabPage}>
      {offline && <OfflineBar copy={offline} />}
      {/* UI-14: the tab stays as it was while the Log button's scanner is open. */}
      <div ref={screenRef} key={screen} hidden={scanning} className={scanning ? undefined : 'motion-enter flex flex-col gap-4 pb-44'}>
        <Suspense fallback={<ScreenLoading />}>
          {screen === 'today' && (
            <TodayScreen
              date={offline?.date}
              readOnly={offline !== undefined}
              loadToday={loadToday}
              refreshKey={snapshot.saved.size}
              dataVersion={dataVersion}
              localWorkouts={snapshot.workouts}
              onContinue={continueWorkout}
              onDiscard={(id) => void sync.discard(id)}
              progressApi={api}
              loadMealDay={api.getMealDay}
              onOpenMeals={openMeals}
              onOpenCheckIn={openCheckIn}
              onLog={setLogStep}
              dinnerApi={api}
              onStart={start}
              onEdit={edit}
            />
          )}
          {screen === 'training' && <PlanScreen api={api} today={belgradeToday()} onStart={start} onEdit={edit} />}
          {screen === 'food' && (
            <MealsScreen api={api} today={belgradeToday()} initialSlot={mealSlot} account={email} canDescribeMeals={canDescribeMeals} dataVersion={dataVersion} />
          )}
          {screen === 'progress' && <ProgressScreen api={api} dataVersion={dataVersion} startAtCheckIn={startAtCheckIn} />}
          {screen === 'profile' && (
            <ProfileScreen api={api} email={email} disclaimerVersion={disclaimerVersion} onClose={() => setProfileOpen(false)} onLogOut={onLogOut} onDeleted={onDeleted} />
          )}
        </Suspense>
      </div>
      {logStep && (
        <Suspense fallback={null}>
          <LogFlow
            api={api}
            today={belgradeToday()}
            account={email}
            canDescribeMeals={canDescribeMeals}
            offline={offline !== undefined}
            step={logStep}
            onStep={setLogStep}
            mealText={mealText}
            onMealTextChange={setMealText}
            onOwnWorkout={() => {
              closeLog();
              startOwnWorkout();
            }}
            onSaved={somethingLogged}
            onClose={closeLog}
          />
        </Suspense>
      )}
      <LogButton shown={logButtonShown && !scanning} justSaved={saved} onClick={() => setLogStep('menu')} />
      <TabBar current={tab} onChange={openTab} onlyToday={offline !== undefined} />
    </TabPageContext>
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
