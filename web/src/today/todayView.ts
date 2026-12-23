import type { PlannedExercise, PlannedSession, Today } from '../api/gymTypes';
import type { FoodEntry, MealDay, MealType } from '../api/mealTypes';
import { localName } from '../meals/mealsText';

export interface Calories {
  /** 0 to 1: the part of the ring that is filled. */
  share: number;
  left: number;
  over: number;
}

/** HOME-01b: eaten food against today's target. Planned food does not count until it is eaten. */
export function calories(day: MealDay): Calories {
  const { kcal: eaten } = day.eaten;
  const { kcal: target } = day.target;
  return {
    share: target <= 0 ? 0 : Math.min(1, eaten / target),
    left: Math.max(0, Math.round(target - eaten)),
    over: Math.max(0, Math.round(eaten - target)),
  };
}

export type SlotState = 'eaten' | 'planned' | 'empty';

export interface MealRow {
  mealType: MealType;
  state: SlotState;
  names: string[];
  kcal: number;
}

/** HOME-01e: one row per meal slot of the day; a slot is eaten when everything in it is eaten. */
export function mealRows(day: MealDay, language: string): MealRow[] {
  const slots = [...new Set(day.slots)];
  return slots.map((mealType) => {
    const entries = day.entries.filter((entry) => entry.mealType === mealType);
    return {
      mealType,
      state: stateOf(entries),
      names: entries.map((entry) => localName(entry, language)),
      kcal: Math.round(entries.reduce((sum, entry) => sum + entry.nutrients.kcal, 0)),
    };
  });
}

function stateOf(entries: FoodEntry[]): SlotState {
  if (entries.length === 0) return 'empty';
  return entries.every((entry) => entry.eaten) ? 'eaten' : 'planned';
}

export interface WeightIncrease {
  exercise: PlannedExercise;
  kg: number;
}

/** HOME-01d: the first exercise whose suggestion adds weight, and how much over the last top set. */
export function weightIncrease(session: PlannedSession): WeightIncrease | undefined {
  for (const exercise of session.exercises) {
    const kg = increaseOf(exercise);
    if (kg !== undefined && kg > 0) {
      return { exercise, kg };
    }
  }
  return undefined;
}

function increaseOf({ suggestion, lastResult }: PlannedExercise): number | undefined {
  const loads = lastResult?.sets.flatMap((set) => (set.loadKg === undefined ? [] : [set.loadKg])) ?? [];
  if (suggestion.reason !== 'ADD_WEIGHT' || suggestion.loadKg === undefined || loads.length === 0) {
    return undefined;
  }
  return suggestion.loadKg - Math.max(...loads);
}

/** ORG-1d: a planned session not done yet, or a cardio day with nothing logged, belongs at the top of Today. */
export function workoutToDo({ followPlan, day }: Today): boolean {
  if (!followPlan) {
    return false;
  }
  return day.status === 'CARDIO' ? day.workouts.length === 0 : day.status === 'PLANNED' && day.session !== undefined;
}
