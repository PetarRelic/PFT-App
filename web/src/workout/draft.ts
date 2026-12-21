import type {
  ExerciseItem,
  ExerciseResult,
  LoggedExercise,
  MuscleGroup,
  PlannedExercise,
  PlannedSession,
  SessionType,
  Suggestion,
  Workout,
  WorkoutRequest,
  WorkoutSet,
} from '../api/gymTypes';
import type { FieldRule } from '../api/types';
import { parseDecimal, toInputText } from '../ui/numbers';

/**
 * The workout being logged, as typed into the Workout screen (GYM-03, GYM-07). It is kept in the browser after
 * every change (WRK-2), so it holds the typed text and only becomes a WorkoutRequest at Finish.
 */
export interface WorkoutDraft {
  /** Made in the browser when the workout starts (WRK-1). */
  id: string;
  date: string;
  sessionType?: SessionType;
  deload: boolean;
  exercises: DraftExercise[];
  /** Set when a saved workout is opened to correct it (GYM-03h), so a kept copy reads as unsaved changes (WRK-8). */
  correction?: true;
}

export interface DraftExercise {
  exerciseId: string;
  nameEn: string;
  nameSr: string;
  bodyweight: boolean;
  /** HOW-2a: missing for own exercises and for drafts kept before milestone 10. */
  primaryMuscle?: MuscleGroup;
  secondaryMuscles?: MuscleGroup[];
  /** The planned exercise's position, which the swap options are asked by (GYM-05a). */
  position?: number;
  plannedExerciseId?: string;
  prescription?: Prescription;
  suggestion?: Suggestion;
  lastResult?: ExerciseResult;
  skipped: boolean;
  /** Reps in reserve on the last set, optional (GYM-03c). */
  rir: string;
  sets: DraftSet[];
}

export interface DraftSet {
  kg: string;
  reps: string;
  /** Only helps the user keep their place; the numbers are what is saved. */
  done: boolean;
}

export type Prescription = Pick<PlannedExercise, 'sets' | 'repsMin' | 'repsMax' | 'rirMin' | 'rirMax' | 'restMinSeconds' | 'restMaxSeconds'>;

export interface DraftProblem {
  rule: FieldRule;
  exercise?: number;
  set?: number;
}

const MAX_SETS = 10;
const MAX_LOAD_KG = 500;
const LOAD_STEP_KG = 0.25;
const MAX_REPS = 100;
const MAX_RIR = 5;

export function startPlanned(
  start: { id: string; date: string; session: PlannedSession; deload: boolean },
  language: string,
): WorkoutDraft {
  return {
    id: start.id,
    date: start.date,
    sessionType: start.session.type,
    deload: start.deload,
    exercises: start.session.exercises.map((planned) => fromPlanned(planned, language)),
  };
}

export function startOwn(id: string, date: string): WorkoutDraft {
  return { id, date, deload: false, exercises: [] };
}

/** GYM-07d: a new own workout with the exercises and sets of an earlier one. */
export function copyOf(source: Workout, start: { id: string; date: string }, catalogue: ExerciseItem[], language: string): WorkoutDraft {
  const exercises = source.exercises
    .filter((logged) => !logged.skipped)
    .map((logged) => ({ ...fromItem(itemFor(logged.exerciseId, catalogue)), sets: setsFrom(logged.sets, language, false) }));
  return { ...startOwn(start.id, start.date), exercises };
}

/** GYM-03h: a finished workout opened again to correct it. It keeps its id, so saving replaces it (WRK-1). */
export function editOf(saved: Workout, planned: PlannedExercise[], catalogue: ExerciseItem[], language: string): WorkoutDraft {
  const exercises = saved.exercises.map((logged) => {
    const plan = planned.find((candidate) => candidate.exerciseId === (logged.plannedExerciseId ?? logged.exerciseId));
    const base = plan ? { ...fromPlanned(plan, language), ...namesOf(itemFor(logged.exerciseId, catalogue)) } : fromItem(itemFor(logged.exerciseId, catalogue));
    return {
      ...base,
      exerciseId: logged.exerciseId,
      plannedExerciseId: logged.plannedExerciseId,
      skipped: logged.skipped,
      rir: logged.lastSetRir === undefined ? '' : String(logged.lastSetRir),
      sets: logged.skipped ? base.sets : setsFrom(logged.sets, language, true),
    };
  });
  return { id: saved.id, date: saved.date, sessionType: saved.sessionType, deload: saved.deload, exercises, correction: true };
}

export function addExercise(draft: WorkoutDraft, item: ExerciseItem, lastResult: ExerciseResult | undefined, language: string): WorkoutDraft {
  const sets = lastResult ? setsFrom(lastResult.sets, language, false) : [emptySet()];
  return { ...draft, exercises: [...draft.exercises, { ...fromItem(item), lastResult, sets }] };
}

export function removeExercise(draft: WorkoutDraft, index: number): WorkoutDraft {
  return { ...draft, exercises: draft.exercises.filter((_, position) => position !== index) };
}

export function moveExercise(draft: WorkoutDraft, index: number, step: -1 | 1): WorkoutDraft {
  const target = index + step;
  if (target < 0 || target >= draft.exercises.length) {
    return draft;
  }
  const exercises = [...draft.exercises];
  const [moved] = exercises.splice(index, 1);
  return moved ? { ...draft, exercises: exercises.toSpliced(target, 0, moved) } : draft;
}

/** GYM-05b, GYM-05c: the chosen exercise replaces the planned one for this session only. */
export function swapExercise(draft: WorkoutDraft, index: number, option: PlannedExercise, language: string): WorkoutDraft {
  return changeExercise(draft, index, (current) => {
    const plannedId = current.plannedExerciseId ?? current.exerciseId;
    return { ...fromPlanned(option, language), plannedExerciseId: option.exerciseId === plannedId ? undefined : plannedId };
  });
}

/** GYM-07a: an own workout can be moved to one of the last 7 days (GYM-03g). */
export function setDate(draft: WorkoutDraft, date: string): WorkoutDraft {
  return { ...draft, date };
}

export function toggleSkip(draft: WorkoutDraft, index: number): WorkoutDraft {
  return changeExercise(draft, index, (exercise) => ({ ...exercise, skipped: !exercise.skipped }));
}

export function setRir(draft: WorkoutDraft, index: number, rir: string): WorkoutDraft {
  return changeExercise(draft, index, (exercise) => ({ ...exercise, rir }));
}

export function updateSet(draft: WorkoutDraft, exerciseIndex: number, setIndex: number, change: Partial<DraftSet>): WorkoutDraft {
  return changeExercise(draft, exerciseIndex, (exercise) => ({
    ...exercise,
    sets: exercise.sets.map((set, index) => (index === setIndex ? { ...set, ...change } : set)),
  }));
}

export function addSet(draft: WorkoutDraft, exerciseIndex: number): WorkoutDraft {
  return changeExercise(draft, exerciseIndex, (exercise) => {
    if (exercise.sets.length >= MAX_SETS) {
      return exercise;
    }
    const previous = exercise.sets.at(-1);
    return { ...exercise, sets: [...exercise.sets, previous ? { ...previous, done: false } : emptySet()] };
  });
}

export function removeSet(draft: WorkoutDraft, exerciseIndex: number, setIndex: number): WorkoutDraft {
  return changeExercise(draft, exerciseIndex, (exercise) => ({ ...exercise, sets: exercise.sets.filter((_, index) => index !== setIndex) }));
}

/** GYM-03f, GYM-03c: what the server would refuse, found before Finish so it can be fixed on the spot. */
export function draftProblems(draft: WorkoutDraft): DraftProblem[] {
  if (draft.exercises.length === 0) {
    return [{ rule: 'NO_EXERCISES' }];
  }
  return draft.exercises.flatMap((exercise, index) => exerciseProblems(exercise, index));
}

/** The draft as the contract's WorkoutRequest. Call only when draftProblems is empty. */
export function toRequest(draft: WorkoutDraft, finishedAt: string): WorkoutRequest {
  return {
    date: draft.date,
    ...(draft.sessionType ? { sessionType: draft.sessionType } : {}),
    finishedAt,
    exercises: draft.exercises.map(toLogged),
  };
}

function toLogged(exercise: DraftExercise): LoggedExercise {
  const rir = exercise.rir.trim() === '' ? undefined : Number(exercise.rir);
  return {
    exerciseId: exercise.exerciseId,
    ...(exercise.plannedExerciseId ? { plannedExerciseId: exercise.plannedExerciseId } : {}),
    skipped: exercise.skipped,
    ...(rir === undefined || exercise.skipped ? {} : { lastSetRir: rir }),
    sets: exercise.skipped ? [] : exercise.sets.map((set) => toWorkoutSet(set, exercise.bodyweight)),
  };
}

function toWorkoutSet(set: DraftSet, bodyweight: boolean): WorkoutSet {
  const reps = Number(set.reps);
  const loadKg = parseDecimal(set.kg);
  return bodyweight || loadKg === undefined ? { reps } : { loadKg, reps };
}

function exerciseProblems(exercise: DraftExercise, index: number): DraftProblem[] {
  if (exercise.skipped) {
    return [];
  }
  if (exercise.rir.trim() !== '' && !isWholeNumberUpTo(exercise.rir, MAX_RIR)) {
    return [{ exercise: index, rule: 'RIR_OUT_OF_RANGE' }];
  }
  if (exercise.sets.length === 0) {
    return [{ exercise: index, rule: 'NO_SETS' }];
  }
  return exercise.sets.flatMap((set, setIndex) => {
    const rule = setProblem(set, exercise.bodyweight);
    return rule ? [{ exercise: index, set: setIndex, rule }] : [];
  });
}

function setProblem(set: DraftSet, bodyweight: boolean): FieldRule | undefined {
  if (!isWholeNumberUpTo(set.reps, MAX_REPS)) {
    return 'REPS_OUT_OF_RANGE';
  }
  if (bodyweight) {
    return undefined;
  }
  if (set.kg.trim() === '') {
    return 'LOAD_MISSING';
  }
  return isValidLoad(parseDecimal(set.kg)) ? undefined : 'LOAD_OUT_OF_RANGE';
}

function isWholeNumberUpTo(text: string, max: number): boolean {
  return /^\d+$/.test(text.trim()) && Number(text) <= max;
}

function isValidLoad(kg: number | undefined): boolean {
  return kg !== undefined && kg <= MAX_LOAD_KG && Number.isInteger(kg / LOAD_STEP_KG);
}

function changeExercise(draft: WorkoutDraft, index: number, change: (exercise: DraftExercise) => DraftExercise): WorkoutDraft {
  return { ...draft, exercises: draft.exercises.map((exercise, position) => (position === index ? change(exercise) : exercise)) };
}

function fromPlanned(planned: PlannedExercise, language: string): DraftExercise {
  const { suggestion } = planned;
  const reps = suggestion.targetReps.length > 0 ? suggestion.targetReps : Array<number>(planned.sets).fill(planned.repsMax);
  const kg = planned.bodyweight ? '' : kgText(suggestion.loadKg, language);
  return {
    exerciseId: planned.exerciseId,
    nameEn: planned.nameEn,
    nameSr: planned.nameSr,
    bodyweight: planned.bodyweight,
    primaryMuscle: planned.primaryMuscle,
    secondaryMuscles: planned.secondaryMuscles,
    position: planned.position,
    prescription: {
      sets: planned.sets,
      repsMin: planned.repsMin,
      repsMax: planned.repsMax,
      rirMin: planned.rirMin,
      rirMax: planned.rirMax,
      restMinSeconds: planned.restMinSeconds,
      restMaxSeconds: planned.restMaxSeconds,
    },
    suggestion,
    lastResult: planned.lastResult,
    skipped: false,
    rir: '',
    sets: reps.map((target) => ({ kg, reps: String(target), done: false })),
  };
}

function fromItem(item: ExerciseItem): DraftExercise {
  return {
    exerciseId: item.id,
    ...namesOf(item),
    bodyweight: item.bodyweight,
    primaryMuscle: item.primaryMuscle,
    secondaryMuscles: item.secondaryMuscles,
    skipped: false,
    rir: '',
    sets: [emptySet()],
  };
}

function namesOf(item: ExerciseItem) {
  return { nameEn: item.nameEn, nameSr: item.nameSr };
}

/** An exercise missing from the list (for example an own exercise of another device) keeps its id as name. */
function itemFor(exerciseId: string, catalogue: ExerciseItem[]): ExerciseItem {
  return (
    catalogue.find((item) => item.id === exerciseId) ?? { id: exerciseId, nameEn: exerciseId, nameSr: exerciseId, bodyweight: false, own: true, secondaryMuscles: [] }
  );
}

function setsFrom(sets: WorkoutSet[], language: string, done: boolean): DraftSet[] {
  return sets.map((set) => ({ kg: kgText(set.loadKg, language), reps: String(set.reps), done }));
}

/** Weights go in steps of 0.25 kg (GYM-03f), so two decimals are kept. */
function kgText(kg: number | undefined, language: string): string {
  return toInputText(kg, language, 2);
}

function emptySet(): DraftSet {
  return { kg: '', reps: '', done: false };
}
