import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { PlanDay, Today, Workout } from '../api/gymTypes';
import type { MealDay, MealType } from '../api/mealTypes';
import type { DinnerApi } from '../dinner/dinnerApi';
import { savedCardTime, showsDinnerCard } from '../dinner/dinnerCardRules';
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
import { MorningCard } from './MorningCard';
import { isMorning, showsMorningCard } from './morningCardRules';
import { SleepWeightLine } from './SleepWeightLine';
import { TodayMeals } from './TodayMeals';
import { workoutToDo } from './todayView';
import { useLoaded } from './useLoaded';
import { useNow } from './useNow';
import { WorkoutCard } from './WorkoutCard';
import { WorkoutLine } from './WorkoutLine';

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
  /** ORG-2a: the dinners on the dinner row. */
  dinnerApi: DinnerApi;
  /** The clock; tests pass a fixed one. */
  now?: () => Date;
}

const systemClock = () => new Date();

/** HOME-01, ORG-1: what to do today. ORG-1e: back in the app on a new day, everything starts again for that day. */
export function TodayScreen({ now = systemClock, ...props }: TodayScreenProps) {
  const seenAt = useNow(now).toISOString();
  const date = props.date ?? belgradeToday(new Date(seenAt));
  return <TodayDay key={date} {...props} date={date} nowTime={belgradeTime(seenAt)} />;
}

type TodayDayProps = Omit<TodayScreenProps, 'now' | 'date'> & {
  date: string;
  /** "HH:MM" in Belgrade. */
  nowTime: string;
};

/**
 * ORG-1d, the order: the morning card, the workout to do, calories, meals, the finished workout or rest day, sleep and
 * weight, then the check-in and the waist reminder when they apply. Each card loads on its own (HOME-01i).
 */
function TodayDay(props: TodayDayProps) {
  const { date, nowTime, loadToday, refreshKey, progressApi, loadMealDay, onOpenMeals, dinnerApi, readOnly = false } = props;
  const { t } = useTranslation();
  const today = useLoaded(loadToday, [loadToday, refreshKey]);
  const [mealsVersion, reloadMeals] = useVersion();
  const meals = useLoaded(() => loadMealDay(date), [loadMealDay, date, mealsVersion]);
  const [progressVersion, reloadProgress] = useVersion();
  const progress = useLoaded(() => progressApi.getProgress('FOUR_WEEKS'), [progressApi, progressVersion]);
  const [typing, setTyping] = useState(false);
  const [logging, setLogging] = useState(false);
  const [morningSaved, setMorningSaved] = useState(false);

  const workoutFirst = today.state.status !== 'ready' || workoutToDo(today.state.value);
  const loadedProgress = progress.state.status === 'ready' ? progress.state.value : undefined;
  const morning = !readOnly && !logging && loadedProgress !== undefined && (typing || showsMorningCard(loadedProgress, nowTime));
  const localWorkouts = <LocalWorkoutList workouts={props.localWorkouts} onContinue={props.onContinue} onDiscard={props.onDiscard} />;

  async function answerCheckIn(weekStart: string, accept: boolean) {
    await progressApi.answerCheckIn(weekStart, accept).catch(() => undefined);
    reloadProgress();
  }
  const saveMorning = () => {
    setMorningSaved(true);
    reloadProgress();
  };
  const closeForm = () => {
    setLogging(false);
    reloadProgress();
  };

  return (
    <section className="flex flex-col gap-4" aria-labelledby="today-title">
      <DateLine date={date} weekNumber={today.state.status === 'ready' ? today.state.value.weekNumber : undefined} />
      {progress.state.status === 'loading' && !readOnly && isMorning(nowTime) && (
        <LoadedCard loaded={progress.state} onRetry={progress.retry} skeletonClass="h-72">
          {() => null}
        </LoadedCard>
      )}
      {morning && <MorningCard progress={loadedProgress} change={progressApi.changeDayLog} onSaved={saveMorning} onTyping={setTyping} />}
      <p role="status" className="px-1.5 text-sm font-semibold text-good empty:hidden">
        {morningSaved && !morning ? t('today.morning.saved') : ''}
      </p>
      {workoutFirst && (
        <>
          <LoadedCard loaded={today.state} onRetry={today.retry} skeletonClass="h-60">
            {(value) => <WorkoutCard today={value} onStart={(day) => props.onStart(day, value.deload)} onLogOwn={props.onLogOwn} onEdit={props.onEdit} />}
          </LoadedCard>
          {localWorkouts}
        </>
      )}
      <LoadedCard loaded={meals.state} onRetry={meals.retry} skeletonClass="h-44">
        {(day) => <CaloriesCard day={day} />}
      </LoadedCard>
      <LoadedCard loaded={meals.state} onRetry={meals.retry} skeletonClass="h-64">
        {(day) =>
          !readOnly && showsDinnerCard(day, nowTime, savedCardTime()) ? (
            <TodayMeals day={day} dinnerApi={dinnerApi} onOpenMeals={onOpenMeals} onAdded={reloadMeals} />
          ) : (
            <MealsList day={day} onOpenMeals={onOpenMeals} readOnly={readOnly} />
          )
        }
      </LoadedCard>
      {!workoutFirst && today.state.status === 'ready' && (
        <>
          <WorkoutLine today={today.state.value} onLogOwn={props.onLogOwn} onEdit={props.onEdit} />
          {localWorkouts}
        </>
      )}
      <LoadedCard loaded={progress.state} onRetry={progress.retry} skeletonClass="h-12">
        {(value) => (
          <>
            {logging && (
              <LogForm
                today={value.today}
                days={value.days}
                latestWeightKg={value.latestWeightKg}
                save={progressApi.saveDayLog}
                remove={progressApi.deleteDayLog}
                onDone={closeForm}
                onCancel={() => setLogging(false)}
              />
            )}
            {!logging && !morning && <SleepWeightLine progress={value} onOpen={() => setLogging(true)} readOnly={readOnly} />}
            {!readOnly && value.checkIn?.suggestion && (
              <CheckInCard checkIn={value.checkIn} targetKcal={value.targetKcal} onAnswer={(accept) => value.checkIn && void answerCheckIn(value.checkIn.weekStart, accept)} />
            )}
            {!readOnly && value.waistDue && !logging && <WaistCard onLog={() => setLogging(true)} />}
          </>
        )}
      </LoadedCard>
    </section>
  );
}

/** A number to load data by, and a way to load it again. */
function useVersion(): [number, () => void] {
  const [version, setVersion] = useState(0);
  const next = useCallback(() => setVersion((current) => current + 1), []);
  return [version, next];
}

/** HOME-01a: weekday and date, and the plan week when the plan is on. */
function DateLine({ date, weekNumber }: { date: string; weekNumber?: number }) {
  const { t, i18n } = useTranslation();
  const day = dayLabel(date, i18n.language);
  return (
    <div className="flex flex-col gap-1">
      <span className="text-[13px] font-medium tracking-wider text-muted uppercase">{weekNumber ? t('today.weekLine', { day, week: weekNumber }) : day}</span>
      <h1 id="today-title" tabIndex={-1} className="font-display text-3xl leading-tight font-bold tracking-tight focus:outline-none">
        {t('nav.today')}
      </h1>
    </div>
  );
}
