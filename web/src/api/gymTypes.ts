import type { Weekday } from './types';

/** Gym shapes of contract/openapi.yaml (milestone 4). Keep in step with the contract. */

export type SessionType = 'FULL_BODY_A' | 'FULL_BODY_B' | 'FULL_BODY_C' | 'UPPER' | 'LOWER' | 'PUSH' | 'PULL' | 'LEGS' | 'CARDIO';
export type MuscleGroup = 'CHEST' | 'BACK' | 'SHOULDERS' | 'BICEPS' | 'TRICEPS' | 'QUADS' | 'HAMSTRINGS_GLUTES' | 'CALVES' | 'CORE';
export type SuggestionReason =
  | 'FIRST_TIME'
  | 'ADD_WEIGHT'
  | 'HOLD_LOW_RIR'
  | 'ADD_REPS'
  | 'REDUCE_LOAD'
  | 'TRY_HARDER_EXERCISE'
  | 'DELOAD';
export type DayStatus = 'REST' | 'CARDIO' | 'PLANNED' | 'DONE' | 'MISSED';

export interface WorkoutSet {
  /** Missing for body-weight exercises (GYM-03f). */
  loadKg?: number;
  reps: number;
}

export interface ExerciseResult {
  date: string;
  sets: WorkoutSet[];
  lastSetRir?: number;
}

export interface Suggestion {
  /** Missing the first time (GYM-03d) and for body-weight exercises. */
  loadKg?: number;
  targetReps: number[];
  reason: SuggestionReason;
}

export interface PlannedExercise {
  position: number;
  exerciseId: string;
  nameEn: string;
  nameSr: string;
  bodyweight: boolean;
  /** HOW-2a: the main and secondary muscles, from the exercise catalogue. */
  primaryMuscle: MuscleGroup;
  secondaryMuscles: MuscleGroup[];
  sets: number;
  repsMin: number;
  repsMax: number;
  rirMin: number;
  rirMax: number;
  restMinSeconds: number;
  restMaxSeconds: number;
  suggestion: Suggestion;
  lastResult?: ExerciseResult;
}

export interface PlannedSession {
  type: SessionType;
  exercises: PlannedExercise[];
}

export interface LoggedExercise {
  exerciseId: string;
  /** The planned exercise this one was swapped in for (GYM-05b). */
  plannedExerciseId?: string;
  skipped: boolean;
  lastSetRir?: number;
  sets: WorkoutSet[];
}

export interface WorkoutRequest {
  date: string;
  sessionType?: SessionType;
  finishedAt: string;
  exercises: LoggedExercise[];
}

export interface Workout extends WorkoutRequest {
  id: string;
  late: boolean;
  deload: boolean;
}

export interface PlanDay {
  date: string;
  status: DayStatus;
  session?: PlannedSession;
  workouts: Workout[];
}

export interface WeekPlan {
  weekStart: string;
  weekNumber: number;
  deload: boolean;
  followPlan: boolean;
  trainingDays: Weekday[];
  volumeFlags: MuscleGroup[];
  days: PlanDay[];
}

export interface Today {
  date: string;
  day: PlanDay;
  next?: { date: string; type: SessionType };
  deload: boolean;
  followPlan: boolean;
  stepTarget: number;
  /** HOME-01a: missing when the app's plan is off. */
  weekNumber?: number;
  /** HOME-01d: missing on rest and cardio days. */
  sessionOfWeek?: number;
  sessionsInWeek?: number;
  sessionMinutes: number;
}

export interface ExerciseItem {
  /** A catalogue id such as barbell-back-squat, or own:<uuid>. */
  id: string;
  nameEn: string;
  nameSr: string;
  bodyweight: boolean;
  own: boolean;
  /** HOW-2a: missing for own exercises. */
  primaryMuscle?: MuscleGroup;
  secondaryMuscles: MuscleGroup[];
}

export interface OwnExerciseRequest {
  name: string;
  bodyweight: boolean;
}
