/** Request and response shapes of contract/openapi.yaml (milestones 3 and 4). Keep in step with the contract. */

export type OnboardingStep = 'BODY' | 'GOAL' | 'TRAINING' | 'FOOD' | 'HEALTH' | 'SUMMARY';
export const QUESTIONNAIRE_STEPS: readonly OnboardingStep[] = ['BODY', 'GOAL', 'TRAINING', 'FOOD', 'HEALTH', 'SUMMARY'];

export type Sex = 'MALE' | 'FEMALE';
export const ACTIVITY_LEVELS = ['SEDENTARY', 'LIGHT', 'MODERATE', 'VERY', 'EXTRA'] as const;
export type ActivityLevel = (typeof ACTIVITY_LEVELS)[number];
export const PACES = ['HALF_PERCENT', 'THREE_QUARTERS_PERCENT', 'ONE_PERCENT'] as const;
export type Pace = (typeof PACES)[number];
export const EXPERIENCES = ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'] as const;
export type Experience = (typeof EXPERIENCES)[number];
export const EQUIPMENT = ['BARBELL', 'DUMBBELLS', 'BENCH', 'CABLE_MACHINE', 'WEIGHT_MACHINES', 'PULL_UP_BAR'] as const;
export type Equipment = (typeof EQUIPMENT)[number];
export type DietType = 'OMNIVORE' | 'VEGETARIAN';
export const ALLERGENS = ['LACTOSE', 'GLUTEN', 'EGGS', 'NUTS', 'FISH', 'SHELLFISH', 'SOY', 'SESAME'] as const;
export type Allergen = (typeof ALLERGENS)[number];
export const FOOD_GROUPS = [
  'FISH', 'SEAFOOD', 'RED_MEAT', 'PORK', 'POULTRY', 'OFFAL', 'MUSHROOMS', 'DAIRY', 'EGGS', 'LEGUMES',
] as const;
export type FoodGroup = (typeof FOOD_GROUPS)[number];
export type CarbStyle = 'BALANCED' | 'LOW_CARB';
export const HEALTH_CONDITIONS = ['PREGNANCY', 'BREASTFEEDING', 'EATING_DISORDER', 'KIDNEY_DISEASE'] as const;
export type HealthCondition = (typeof HEALTH_CONDITIONS)[number];

export interface Session {
  accessToken: string;
  expiresInSeconds: number;
}

export interface OnboardingProgress {
  nextStep: OnboardingStep;
  complete: boolean;
}

/** ENT-1: paid features an account can have. */
export type Entitlement = 'AI_FOOD_LOG';

export interface Account {
  email: string;
  onboarding: OnboardingProgress;
  acceptedDisclaimerVersion?: number;
  currentDisclaimerVersion: number;
  /** ENT-1. Missing while an API from before AI food logging still runs. */
  entitlements?: Entitlement[];
}

export interface BodyData {
  sex: Sex;
  birthDate: string;
  heightCm: number;
  weightKg: number;
  activityLevel: ActivityLevel;
}

export interface GoalChoice {
  goalWeightKg: number;
  pace: Pace;
}

export interface TrainingChoice {
  daysPerWeek: number;
  sessionMinutes: number;
  experience: Experience;
  equipment: Equipment[];
}

/** ORG-12b: the weekdays, when given, are saved with the answers or not at all. */
export interface TrainingRequest extends TrainingChoice {
  trainingDays?: Weekday[];
}

export interface FoodChoice {
  dietType: DietType;
  allergies: Allergen[];
  dislikedGroups: FoodGroup[];
  mealsPerDay: number;
  carbStyle: CarbStyle;
  /** PRF-04e: catalogue food ids. Left out means none. */
  dislikedFoods?: string[];
  /** PRF-04f: catalogue food ids still eaten although their group is disliked. */
  exceptions?: string[];
}

export interface HealthChoice {
  conditions: HealthCondition[];
  acceptedDisclaimerVersion: number;
}

export interface ProfileAnswers {
  onboarding: OnboardingProgress;
  body?: BodyData;
  goal?: GoalChoice;
  training?: TrainingChoice;
  food?: FoodChoice;
  health?: HealthChoice;
}

export interface DayMacros {
  kcal: number;
  proteinG: number;
  fatG: number;
  carbsG: number;
}

export type TargetFlag = 'PACE_CAPPED' | 'FLOOR_APPLIED' | 'LOW_CARB' | 'LOW_PROTEIN_MEAL' | 'SHIFT_LIMITED';

export interface Targets {
  targetKcal: number;
  expectedWeeklyLossKg: number;
  goalDate?: string;
  trainingDay: DayMacros;
  restDay: DayMacros;
  perMeal: { kcal: number; proteinG: number };
  fiberG: number;
  waterMl: number;
  flags: TargetFlag[];
}

export type ProblemCode =
  | 'INVALID_INPUT'
  | 'EMAIL_TAKEN'
  | 'BAD_CREDENTIALS'
  | 'TOO_MANY_ATTEMPTS'
  | 'SESSION_EXPIRED'
  | 'UNAUTHORIZED'
  | 'CONFIRMATION_MISMATCH'
  | 'STEP_MISSING'
  | 'RULE_VIOLATION'
  | 'SCHEDULE_CONFLICT'
  | 'WORKOUT_INVALID'
  | 'WORKOUT_LOCKED'
  | 'NOT_FOUND'
  | 'LOG_INVALID'
  | 'SUGGESTION_CLOSED'
  | 'FOOD_ENERGY_MISMATCH'
  | 'BARCODE_TAKEN'
  | 'MY_FOODS_LIMIT'
  | 'MY_FOOD_IN_USE'
  | 'PRODUCT_LOOKUP_UNAVAILABLE'
  | 'PAID_FEATURE'
  | 'AI_LIMIT_REACHED'
  | 'AI_UNAVAILABLE';

export type FieldRule =
  | 'UNDERAGE'
  | 'OUT_OF_RANGE'
  | 'UNDERWEIGHT'
  | 'NEEDS_PROFESSIONAL'
  | 'GOAL_TOO_LOW'
  | 'DISCLAIMER_NOT_ACCEPTED'
  | 'LENGTH'
  | 'FORMAT'
  | 'REQUIRED'
  | 'SAME_MUSCLES_IN_A_ROW'
  | 'TOO_MANY_DAYS_IN_A_ROW'
  | 'DATE_IN_FUTURE'
  | 'DATE_TOO_OLD'
  | 'FINISHED_IN_FUTURE'
  | 'FINISHED_BEFORE_DATE'
  | 'NO_EXERCISES'
  | 'TOO_MANY_EXERCISES'
  | 'UNKNOWN_EXERCISE'
  | 'NO_SETS'
  | 'TOO_MANY_SETS'
  | 'LOAD_MISSING'
  | 'LOAD_NOT_ALLOWED'
  | 'LOAD_OUT_OF_RANGE'
  | 'REPS_OUT_OF_RANGE'
  | 'RIR_OUT_OF_RANGE'
  | 'DATE_OUT_OF_RANGE'
  | 'NOTHING_TO_SAVE';

export const WEEKDAYS = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'] as const;
export type Weekday = (typeof WEEKDAYS)[number];

export interface FieldError {
  rule: FieldRule;
  field?: string;
  min?: number;
  max?: number;
  /** SCHEDULE_CONFLICT: the clashing days in the order they follow each other (GYM-06b). */
  days?: Weekday[];
}
