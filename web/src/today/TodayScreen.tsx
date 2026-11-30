import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { PlanDay, Today, Workout } from '../api/gymTypes';
import type { MealDay } from '../api/mealTypes';
import type { Targets } from '../api/types';
import { TodayMealsCard } from '../meals/TodayMealsCard';
import type { ProgressApi } from '../progress/progressApi';
import { TodayProgressCard } from '../progress/TodayProgressCard';
import { belgradeToday, dayKindOf, dayLabel } from '../workout/gymText';
import { LocalWorkoutList } from '../workout/LocalWorkoutList';
import type { LocalWorkout } from '../workout/localWorkouts';
import { TargetsCard } from './TargetsCard';
import { WorkoutCard } from './WorkoutCard';

interface TodayScreenProps {
  loadTargets: () => Promise<Targets>;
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
  onOpenMeals: () => void;
}

/**
 * UI-1: today's workout (GYM-02), the workouts kept on this phone (WRK-3 to WRK-5), weight and steps with the check-in
 * (progress UI-3), the meals card (meals UI-9), then the daily targets (GYM-02f).
 */
export function TodayScreen({ loadTargets, loadToday, refreshKey, localWorkouts, onStart, onLogOwn, onEdit, onContinue, onDiscard, progressApi, loadMealDay, onOpenMeals }: TodayScreenProps) {
  const { t, i18n } = useTranslation();
  const [targets, setTargets] = useState<Targets>();
  const [today, setToday] = useState<Today>();

  useEffect(() => {
    let active = true;
    void loadTargets().then((result) => active && setTargets(result));
    return () => {
      active = false;
    };
  }, [loadTargets]);

  useEffect(() => {
    let active = true;
    void loadToday()
      .then((result) => active && setToday(result))
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [loadToday, refreshKey]);

  return (
    <section className="flex flex-col gap-5" aria-labelledby="today-title">
      <div className="flex flex-col gap-2">
        <span className="text-sm font-semibold tracking-wider text-link uppercase">{today ? dayLabel(today.date, i18n.language) : t('today.eyebrow')}</span>
        <h1 id="today-title" className="font-display text-3xl leading-tight font-bold tracking-tight">
          {t('nav.today')}
        </h1>
      </div>
      {today && <WorkoutCard today={today} onStart={(day) => onStart(day, today.deload)} onLogOwn={onLogOwn} onEdit={onEdit} />}
      <LocalWorkoutList workouts={localWorkouts} onContinue={onContinue} onDiscard={onDiscard} />
      <TodayProgressCard api={progressApi} />
      <TodayMealsCard loadDay={loadMealDay} today={belgradeToday()} onOpen={onOpenMeals} />
      <h2 className="font-display text-xl font-bold">{t('today.title')}</h2>
      {targets ? <TargetsCard targets={targets} todayKind={today && dayKindOf(today.day)} /> : <p className="text-muted">{t('common.loading')}</p>}
    </section>
  );
}
