import { useEffect, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { PftApi } from '../api/apiClient';
import type { ExerciseItem, Workout } from '../api/gymTypes';
import { prefetchPictures } from '../howto/picturePrefetch';
import { Sheet } from '../meals/Sheet';
import { useBack } from '../navigation/useBack';
import { Button } from '../ui/Button';
import { CopyPicker } from './CopyPicker';
import {
  addExercise,
  addSet,
  copyOf,
  draftProblems,
  moveExercise,
  removeExercise,
  removeSet,
  setDate,
  setRir,
  swapExercise,
  toggleSkip,
  updateSet,
  type WorkoutDraft,
} from './draft';
import { ExerciseCard, type ExerciseActions } from './ExerciseCard';
import { ExercisePicker } from './ExercisePicker';
import { belgradeToday, dayLabel, exerciseName, loggableDays } from './gymText';
import { problemText } from './problemText';
import { RestTimerBar } from './restTimer/RestTimerBar';
import { BROWSER_REST_TIMER, useRestTimer, type RestTimerDeps } from './restTimer/useRestTimer';
import { useWakeLock } from './restTimer/useWakeLock';
import { SyncMark } from './SyncMark';
import { useSyncSnapshot } from './useSync';
import type { WorkoutSync } from './workoutSync';

export type WorkoutApi = Pick<PftApi, 'getSwapOptions' | 'listExercises' | 'createOwnExercise' | 'getLastResult' | 'listWorkouts'>;

interface WorkoutScreenProps {
  initial: WorkoutDraft;
  sync: WorkoutSync;
  api: WorkoutApi;
  onClose: () => void;
  now?: () => Date;
  /** MED-5: loads the exercise pictures for offline How to. */
  prefetch?: (exerciseIds: string[]) => void;
  restTimer?: RestTimerDeps;
}

const systemNow = () => new Date();

type Panel = 'none' | 'add' | 'copy';

/**
 * UI-3: logs a planned session (GYM-03) or an own workout (GYM-07), one exercise at a time. Every change is kept
 * on the phone (WRK-2); Finish hands the workout to the sync (WRK-3 to WRK-5).
 */
export function WorkoutScreen({ initial, sync, api, onClose, now = systemNow, prefetch = prefetchPictures, restTimer = BROWSER_REST_TIMER }: WorkoutScreenProps) {
  const { t, i18n } = useTranslation();
  const [draft, setDraft] = useState(initial);
  const [current, setCurrent] = useState(0);
  const [panel, setPanel] = useState<Panel>('none');
  const [checked, setChecked] = useState(false);
  const [finished, setFinished] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const snapshot = useSyncSnapshot(sync);
  const status = snapshot.saved.has(draft.id) ? 'saved' : snapshot.workouts.find((workout) => workout.draft.id === draft.id)?.state;
  const own = draft.sessionType === undefined;
  const problems = checked ? draftProblems(draft) : [];
  const exercise = draft.exercises[current];
  const rest = useRestTimer(draft.id, now, restTimer);
  const screenOn = useWakeLock(restTimer.store.keepScreenOn());

  useEffect(() => {
    prefetch(initial.exercises.map((planned) => planned.exerciseId));
  }, [initial, prefetch]);

  function change(next: WorkoutDraft) {
    setDraft(next);
    void sync.keep(next);
  }

  function goTo(index: number) {
    setCurrent(Math.max(0, Math.min(index, draft.exercises.length - 1)));
    setPanel('none');
  }

  async function pick(item: ExerciseItem) {
    const lastResult = await api.getLastResult(item.id).catch(() => undefined);
    change(addExercise(draft, item, lastResult, i18n.language));
    setCurrent(draft.exercises.length);
    setPanel('none');
  }

  function copy(source: Workout, catalogue: ExerciseItem[]) {
    change(copyOf(source, { id: draft.id, date: draft.date }, catalogue, i18n.language));
    setCurrent(0);
    setPanel('none');
  }

  async function finish() {
    setChecked(true);
    const found = draftProblems(draft);
    if (found.length > 0) {
      goTo(found[0]?.exercise ?? current);
      return;
    }
    setFinished(true);
    await sync.finish(draft, now().toISOString());
  }

  async function discard() {
    await sync.discard(draft.id);
    onClose();
  }

  /** WRK-7: nothing changed since the screen opened means nothing to decide. */
  function back() {
    if (draft === initial) {
      onClose();
    } else {
      setLeaving(true);
    }
  }

  useBack(finished ? onClose : back);
  useBack(() => setPanel('none'), panel !== 'none');

  if (finished) {
    const refused = snapshot.workouts.find((workout) => workout.draft.id === draft.id && workout.state === 'refused');
    return (
      <section aria-labelledby="finished-title" className="flex flex-col gap-5">
        <h1 id="finished-title" className="font-display text-3xl font-bold tracking-tight">
          {t('gym.workout.finishedTitle')}
        </h1>
        <div>
          {screenOn && <span className="rounded-pill bg-surface-2 px-2.5 py-1.5 text-xs font-semibold text-muted">{t('gym.rest.screenOn')}</span>}
          <SyncMark status={status} />
        </div>
        {refused?.problem && <p className="rounded-control bg-tint px-4 py-3 text-sm font-semibold">{problemText(refused.problem, t)}</p>}
        {refused ? (
          <div className="flex flex-wrap gap-3">
            <Button onClick={() => setFinished(false)}>{t('gym.workout.fix')}</Button>
            <Button variant="secondary" onClick={() => void discard()}>
              {t('gym.workout.discard')}
            </Button>
          </div>
        ) : (
          <Button onClick={onClose}>{t('gym.workout.close')}</Button>
        )}
      </section>
    );
  }

  const actions = (index: number): ExerciseActions => {
    const position = draft.exercises[index]?.position;
    return {
      onSetChange: (setIndex, setChange) => {
        const next = updateSet(draft, index, setIndex, setChange);
        change(next);
        if (setChange.done && !draft.exercises[index]?.sets[setIndex]?.done) {
          rest.start(next, index);
        }
      },
      onAddSet: () => change(addSet(draft, index)),
      onRemoveSet: (setIndex) => change(removeSet(draft, index, setIndex)),
      onRirChange: (rir) => change(setRir(draft, index, rir)),
      onToggleSkip: () => change(toggleSkip(draft, index)),
      loadSwapOptions: own || position === undefined ? undefined : () => api.getSwapOptions(draft.date, position),
      onSwap: (option) => change(swapExercise(draft, index, option, i18n.language)),
      onMove: own
        ? (step) => {
            change(moveExercise(draft, index, step));
            setCurrent(Math.max(0, Math.min(index + step, draft.exercises.length - 1)));
          }
        : undefined,
      onRemove: own
        ? () => {
            change(removeExercise(draft, index));
            setCurrent(Math.max(0, Math.min(index, draft.exercises.length - 2)));
          }
        : undefined,
    };
  };

  const isLast = current >= draft.exercises.length - 1;
  return (
    <section aria-labelledby="workout-title" data-fills-screen className="flex min-h-0 flex-1 flex-col">
      <WorkoutScrollArea>
        <div className="flex items-center gap-3">
          <button
            type="button"
            aria-label={t('gym.workout.back')}
            onClick={back}
            className="flex size-12 shrink-0 items-center justify-center rounded-pill border border-line bg-surface text-lg"
          >
            ←
          </button>
          <div className="flex flex-1 flex-col">
            <h1 id="workout-title" className="font-display text-2xl font-bold tracking-tight">
              {own ? t('gym.ownWorkout') : t(`gym.session.${draft.sessionType}`)}
            </h1>
            {exercise && <span className="text-sm text-muted">{t('gym.workout.exerciseOf', { number: current + 1, count: draft.exercises.length })}</span>}
          </div>
          <SyncMark status={status} />
        </div>

        {own && (
          <label className="flex items-center justify-between gap-3 rounded-card bg-surface px-5 py-3 text-sm font-semibold">
            {t('gym.workout.date')}
            <select
              value={draft.date}
              onChange={(event) => change(setDate(draft, event.target.value))}
              className="min-h-12 rounded-control bg-surface-2 px-3 text-base"
            >
              {dateChoices(draft.date, belgradeToday(now())).map((date) => (
                <option key={date} value={date}>
                  {dayLabel(date, i18n.language)}
                </option>
              ))}
            </select>
          </label>
        )}

        {draft.deload && <p className="rounded-control bg-tint px-4 py-3 text-sm font-semibold">{t('gym.today.deload')}</p>}

        {panel === 'add' && (
          <ExercisePicker listExercises={api.listExercises} createOwnExercise={api.createOwnExercise} onPick={(item) => void pick(item)} onCancel={() => setPanel('none')} />
        )}
        {panel === 'copy' && <CopyPicker listWorkouts={api.listWorkouts} listExercises={api.listExercises} onPick={copy} onCancel={() => setPanel('none')} />}

        {panel === 'none' && !exercise && (
          <div className="flex flex-col gap-3 rounded-card bg-surface p-5">
            <p>{t('gym.workout.empty')}</p>
            {problems.some((problem) => problem.rule === 'NO_EXERCISES') && <p className="text-sm font-semibold text-link">{t('gym.problem.NO_EXERCISES')}</p>}
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => setPanel('add')}>{t('gym.workout.addExercise')}</Button>
              <Button variant="secondary" onClick={() => setPanel('copy')}>
                {t('gym.workout.copy')}
              </Button>
            </div>
          </div>
        )}

        {panel === 'none' && exercise && (
          <>
            <ExerciseCard
              key={`${current}-${exercise.exerciseId}`}
              exercise={exercise}
              problems={problems.filter((problem) => problem.exercise === current)}
              {...actions(current)}
            />
            <ExerciseList draft={draft} current={current} onSelect={goTo} />
          </>
        )}
      </WorkoutScrollArea>
      {panel === 'none' && exercise && <RestTimerBar controls={rest} />}
      {panel === 'none' && exercise && (
        <StepBar
          own={own}
          isLast={isLast}
          onAddExercise={() => setPanel('add')}
          onSkip={() => {
            if (!exercise.skipped) change(toggleSkip(draft, current));
            if (!isLast) goTo(current + 1);
          }}
          onNext={() => goTo(current + 1)}
          onFinish={() => void finish()}
        />
      )}
      {leaving && <LeaveQuestion onKeep={onClose} onDiscard={() => void discard()} onStay={() => setLeaving(false)} />}
    </section>
  );
}

/** A11Y-9: everything above the step bar scrolls on its own, so the bar never covers a control. Padding and scroll padding keep focus rings in view. */
function WorkoutScrollArea({ children }: { children: ReactNode }) {
  return <div className="-mx-5 -mt-1 flex min-h-0 flex-1 scroll-py-1 flex-col gap-4 overflow-y-auto px-5 pt-1">{children}</div>;
}

interface StepBarProps {
  own: boolean;
  isLast: boolean;
  onAddExercise: () => void;
  onSkip: () => void;
  onNext: () => void;
  onFinish: () => void;
}

/** LOOK-3, A11Y-9: as in the mock-up, the next step stays at the thumb, below the part of the screen that scrolls. */
function StepBar({ own, isLast, onAddExercise, onSkip, onNext, onFinish }: StepBarProps) {
  const { t } = useTranslation();
  return (
    <div className="flex gap-3 pt-3 pb-[max(env(safe-area-inset-bottom),16px)]">
      {own ? (
        <Button variant="secondary" onClick={onAddExercise}>
          {t('gym.workout.addExercise')}
        </Button>
      ) : (
        <Button variant="secondary" onClick={onSkip}>
          {t('gym.workout.skip')}
        </Button>
      )}
      {isLast ? (
        <Button className="flex-1" onClick={onFinish}>
          {t('gym.workout.finish')}
        </Button>
      ) : (
        <Button className="flex-1" onClick={onNext}>
          {t('gym.workout.next')}
        </Button>
      )}
    </div>
  );
}

/** WRK-7: Back on a changed workout asks whether to keep it on the phone for later or discard it. */
function LeaveQuestion({ onKeep, onDiscard, onStay }: { onKeep: () => void; onDiscard: () => void; onStay: () => void }) {
  const { t } = useTranslation();
  return (
    <Sheet title={t('gym.local.leaveTitle')} onClose={onStay}>
      <div className="flex gap-2">
        <Button className="flex-1" onClick={onKeep}>
          {t('gym.local.keepForLater')}
        </Button>
        <Button variant="secondary" className="flex-1" onClick={onDiscard}>
          {t('gym.local.leaveDiscard')}
        </Button>
      </div>
    </Sheet>
  );
}

/** GYM-07a: today and the 7 days before, plus the workout's own date when it is older (a correction). */
function dateChoices(current: string, today: string): string[] {
  const days = loggableDays(today);
  return days.includes(current) ? days : [current, ...days];
}

function ExerciseList({ draft, current, onSelect }: { draft: WorkoutDraft; current: number; onSelect: (index: number) => void }) {
  const { t, i18n } = useTranslation();
  return (
    <ul aria-label={t('gym.workout.allExercises')} className="flex flex-col rounded-card bg-surface px-5 py-1">
      {draft.exercises.map((exercise, index) => (
        <li key={`${index}-${exercise.exerciseId}`} className="border-b border-line last:border-0">
          <button
            type="button"
            aria-current={index === current ? 'step' : undefined}
            onClick={() => onSelect(index)}
            className="flex min-h-12 w-full items-center gap-3 py-2 text-left aria-[current=step]:font-bold"
          >
            <span className="flex size-7 items-center justify-center rounded-pill bg-surface-2 text-sm font-semibold">{index + 1}</span>
            <span className={`flex-1 ${exercise.skipped ? 'text-muted line-through' : ''}`}>{exerciseName(exercise, i18n.language)}</span>
            <span className="text-sm text-muted">{exercise.skipped ? t('gym.workout.skip') : exercise.sets.length}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
