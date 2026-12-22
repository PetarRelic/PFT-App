import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { PlanDay, Today, Workout } from '../api/gymTypes';
import type { MealDay, MealType } from '../api/mealTypes';
import type { Progress } from '../api/progressTypes';
import type { DinnerApi } from '../dinner/dinnerApi';
import { savedCardTime, showsDinnerCard } from '../dinner/dinnerCardRules';
import { DinnerCard } from '../dinner/DinnerCard';
import { CheckInCard } from '../progress/CheckInCard';
import { LogForm } from '../progress/LogForm';
import type { ProgressApi } from '../progress/progressApi';
import { WaistCard } from '../progress/WaistCard';
import { belgradeTime, belgradeToday, dayLabel } from '../workout/gymText';
import { LocalWorkoutList } from '../workout/LocalWorkoutList';
import type { LocalWorkout } from '../workout/localWorkouts';
import { CaloriesCard } from './CaloriesCard';
import { LoadedCard } from './LoadedCard';
import { MealsList } from './MealsList';
import { QuickSleep } from './QuickSleep';
import { QuickWeight } from './QuickWeight';
import { showsSleepCard } from './sleepCardRules';
import { useLoaded } from './useLoaded';
import { WorkoutCard } from './WorkoutCard';

interface TodayScreenProps {
  loadToday: () => Promise<Today>;
  /** Changes when a workout was saved, so today is loaded again. */
  refreshKey: number;
  localWorkouts: LocalWorkout[];
  onStart: (day: PlanDay, deload: boolean) => void;
  onLogOwn: () => void;
  onEdit: (workout: Workout, day: PlanDay) => void;
  onContinue: (workout: LocalWorkout) => void;
  onDiscard: (id: string) => void;
  progressApi: ProgressApi;
  loadMealDay: (date: string) => Promise<MealDay>;
  onOpenMeals: (mealType?: MealType) => void;
  /** PWA-6: the day of the offline copy; today in Belgrade otherwise. */
  date?: string;
  /** PWA-5: offline, nothing can be saved except workouts, which wait on this phone. */
  readOnly?: boolean;
  /** DIN-10a: the Dinner suggestion card. */
  dinnerApi: DinnerApi;
  onOpenDinner: () => void;
  /** The clock, for the dinner card time; tests pass a fixed one. */
  now?: () => Date;
}

/**
 * HOME-01: what to do today. The date line, the calories ring, the Dinner suggestion when it is time (DIN-10a), the
 * workout, the meals, last night's sleep in the morning (SLP-02a), the morning weight, then the check-in, the waist reminder and workouts kept on this phone when
 * they apply. Each card loads on its own.
 */
export function TodayScreen(props: TodayScreenProps) {
  const { loadToday, refreshKey, localWorkouts, onContinue, onDiscard, progressApi, loadMealDay, onOpenMeals, readOnly = false } = props;
  const { dinnerApi, onOpenDinner, now = () => new Date() } = props;
  const date = props.date ?? belgradeToday();
  const today = useLoaded(loadToday, [loadToday, refreshKey]);
  const [mealsVersion, setMealsVersion] = useState(0);
  const meals = useLoaded(() => loadMealDay(date), [loadMealDay, date, mealsVersion]);
  const reloadMeals = useCallback(() => setMealsVersion((current) => current + 1), []);
  const nowTime = belgradeTime(now().toISOString());
  const [progressVersion, setProgressVersion] = useState(0);
  const progress = useLoaded(() => progressApi.getProgress('FOUR_WEEKS'), [progressApi, progressVersion]);
  const reloadProgress = useCallback(() => setProgressVersion((current) => current + 1), []);

  return (
    <section className="flex flex-col gap-4" aria-labelledby="today-title">
      <DateLine today={today.state.status === 'ready' ? today.state.value : undefined} />
      <LoadedCard loaded={meals.state} onRetry={meals.retry} skeletonClass="h-44">
        {(day) => <CaloriesCard day={day} />}
      </LoadedCard>
      {!readOnly && meals.state.status === 'ready' && showsDinnerCard(meals.state.value, nowTime, savedCardTime()) && (
        <DinnerCard api={dinnerApi} date={date} onOpen={onOpenDinner} onAdded={reloadMeals} />
      )}
      <LoadedCard loaded={today.state} onRetry={today.retry} skeletonClass="h-40">
        {(value) => <WorkoutCard today={value} onStart={(day) => props.onStart(day, value.deload)} onLogOwn={props.onLogOwn} onEdit={props.onEdit} />}
      </LoadedCard>
      <LoadedCard loaded={meals.state} onRetry={meals.retry} skeletonClass="h-64">
        {(day) => <MealsList day={day} onOpenMeals={onOpenMeals} readOnly={readOnly} />}
      </LoadedCard>
      <LoadedCard loaded={progress.state} onRetry={progress.retry} skeletonClass="h-20">
        {(value) => <ProgressCards progress={value} api={progressApi} onChanged={reloadProgress} readOnly={readOnly} nowTime={nowTime} />}
      </LoadedCard>
      <LocalWorkoutList workouts={localWorkouts} onContinue={onContinue} onDiscard={onDiscard} />
    </section>
  );
}

/** HOME-01a: weekday and date, and the plan week when the plan is on. */
function DateLine({ today }: { today?: Today }) {
  const { t, i18n } = useTranslation();
  const day = dayLabel(today?.date ?? belgradeToday(), i18n.language);
  return (
    <div className="flex flex-col gap-1">
      <span className="text-[13px] font-medium tracking-wider text-muted uppercase">
        {today?.weekNumber ? t('today.weekLine', { day, week: today.weekNumber }) : day}
      </span>
      <h1 id="today-title" tabIndex={-1} className="font-display text-3xl leading-tight font-bold tracking-tight focus:outline-none">
        {t('nav.today')}
      </h1>
    </div>
  );
}

interface ProgressCardsProps {
  progress: Progress;
  api: ProgressApi;
  onChanged: () => void;
  readOnly: boolean;
  /** "HH:MM" in Belgrade, for the sleep card. */
  nowTime: string;
}

/**
 * HOME-01f, HOME-01g, SLP-02a: last night's sleep and the morning weight (or the full log form), the check-in when it
 * suggests a change, the waist reminder.
 */
function ProgressCards({ progress, api, onChanged, readOnly, nowTime }: ProgressCardsProps) {
  const [logging, setLogging] = useState(false);
  const [sleepSaved, setSleepSaved] = useState(false);
  const { t } = useTranslation();
  const { checkIn } = progress;

  async function answer(weekStart: string, accept: boolean) {
    await api.answerCheckIn(weekStart, accept).catch(() => undefined);
    onChanged();
  }

  const sleepWasSaved = () => {
    setSleepSaved(true);
    onChanged();
  };
  const closeForm = () => {
    setLogging(false);
    onChanged();
  };
  return (
    <>
      {!readOnly && !logging && !sleepSaved && showsSleepCard(progress, nowTime) && <QuickSleep today={progress.today} change={api.changeDayLog} onSaved={sleepWasSaved} />}
      <p role="status" className="px-5 text-sm font-semibold text-good empty:hidden">
        {sleepSaved ? t('today.sleep.saved') : ''}
      </p>
      {logging ? (
        <LogForm
          today={progress.today}
          days={progress.days}
          latestWeightKg={progress.latestWeightKg}
          save={api.saveDayLog}
          remove={api.deleteDayLog}
          onDone={closeForm}
          onCancel={() => setLogging(false)}
        />
      ) : (
        <QuickWeight progress={progress} change={api.changeDayLog} onSaved={onChanged} onMore={() => setLogging(true)} readOnly={readOnly} />
      )}
      {!readOnly && checkIn?.suggestion && <CheckInCard checkIn={checkIn} targetKcal={progress.targetKcal} onAnswer={(accept) => void answer(checkIn.weekStart, accept)} />}
      {!readOnly && progress.waistDue && !logging && <WaistCard onLog={() => setLogging(true)} />}
    </>
  );
}
