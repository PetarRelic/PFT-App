/** Types of the progress endpoints in contract/openapi.yaml (docs/specs/progress.md). */

export type ChartRange = 'FOUR_WEEKS' | 'THREE_MONTHS' | 'ALL';
export const CHART_RANGES: ChartRange[] = ['FOUR_WEEKS', 'THREE_MONTHS', 'ALL'];

/** LOG-1: each value is optional, but at least one is sent. */
export interface DayLogRequest {
  weightKg?: number;
  waistCm?: number;
  steps?: number;
  /** SLP-01a: hours slept the night before, and quality from 1 (very bad) to 5 (very good). */
  sleepHours?: number;
  sleepQuality?: number;
}

export interface DayLog extends DayLogRequest {
  date: string;
}

export interface ChartDay extends DayLog {
  /** PROG-02b, only on days with a weight. */
  averageKg?: number;
}

export type CheckInResult =
  | 'INSUFFICIENT_DATA'
  | 'GOAL_REACHED'
  | 'TOO_FAST'
  | 'RECOMPOSITION'
  | 'LOG_FOOD_FIRST'
  | 'TOO_SLOW'
  | 'FLOOR_REACHED'
  | 'SLOW_BUT_OK'
  | 'ON_TRACK';

export interface PlanChange {
  kcalChange: number;
  stepChange: number;
  targetKcal: number;
  stepTarget: number;
}

export interface CheckIn {
  weekStart: string;
  result: CheckInResult;
  ratesPercent?: [number, number];
  weighInsNeeded?: number;
  suggestion?: PlanChange;
  answer?: 'ACCEPTED' | 'DISMISSED';
  waiting: boolean;
  newWeight?: { weightKg: number; targetKcal: number };
}

export interface Progress {
  today: string;
  range: ChartRange;
  goalWeightKg: number;
  days: ChartDay[];
  latestWeightKg?: number;
  currentAverageKg?: number;
  sinceStartKg?: number;
  rateKgPerWeek?: number;
  waistChangeCm?: number;
  waistDue: boolean;
  stepTarget: number;
  targetKcal: number;
  firstWeek?: string;
  lastFinishedWeek?: string;
  checkIn?: CheckIn;
}

export interface TopSet {
  exerciseId: string;
  nameEn: string;
  nameSr: string;
  bodyweight: boolean;
  loadKg?: number;
  reps: number;
  trend: 'UP' | 'SAME' | 'DOWN' | 'NEW';
}

export interface WeekSummary {
  weekStart: string;
  averageKg?: number;
  weighIns: number;
  weightChangeKg?: number;
  followPlan: boolean;
  sessionsDone: number;
  sessionsPlanned: number;
  ownWorkouts: number;
  topSets: TopSet[];
  stepsAverage?: number;
  stepDays: number;
  waistCm?: number;
  waistChangeCm?: number;
  /** DAY-7: days with eaten food of at least half the day's target. */
  foodLoggedDays?: number;
  /** PROG-03e: days within 10% of the target. Missing in a week with no food logged. */
  daysWithinTarget?: number;
  /** SLP-02c: averages over the days that have the value, and the days with either. */
  sleepHoursAverage?: number;
  sleepQualityAverage?: number;
  sleepNights: number;
}
