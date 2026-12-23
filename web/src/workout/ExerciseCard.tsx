import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { PlannedExercise } from '../api/gymTypes';
import { HowToButton } from '../howto/HowToButton';
import { CheckIcon } from '../shell/icons';
import { formatNumber } from '../ui/numbers';
import type { DraftExercise, DraftProblem, DraftSet } from './draft';
import { exerciseName, lastResultText, restText } from './gymText';

export interface ExerciseActions {
  onSetChange: (setIndex: number, change: Partial<DraftSet>) => void;
  onAddSet: () => void;
  onRemoveSet: (setIndex: number) => void;
  onRirChange: (rir: string) => void;
  onToggleSkip: () => void;
  /** GYM-05: only for planned exercises. */
  loadSwapOptions?: () => Promise<PlannedExercise[]>;
  onSwap: (option: PlannedExercise) => void;
  /** GYM-07b: only in own workouts. */
  onMove?: (step: -1 | 1) => void;
  onRemove?: () => void;
}

interface ExerciseCardProps extends ExerciseActions {
  exercise: DraftExercise;
  problems: DraftProblem[];
}

/** UI-3: one exercise with its sets as rows (weight, reps, done tick), notes, How to (HOW-2), Swap and the optional RIR. */
export function ExerciseCard({ exercise, problems, ...actions }: ExerciseCardProps) {
  const { t, i18n } = useTranslation();
  const name = exerciseName(exercise, i18n.language);
  return (
    <section aria-label={name} className="flex flex-col gap-4 rounded-card bg-surface p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h2 className="font-display text-2xl font-bold">
            {name}
            {exercise.exerciseId.startsWith('own:') && <span className="ml-2 align-middle text-xs font-semibold text-muted">{t('gym.workout.ownTag')}</span>}
          </h2>
          <PrescriptionLine exercise={exercise} />
        </div>
        <div className="flex flex-wrap justify-end gap-1">
          <HowToButton exercise={exercise} />
          <ExerciseButtons actions={actions} />
        </div>
      </div>
      {actions.loadSwapOptions && <SwapPanel load={actions.loadSwapOptions} name={name} onSwap={actions.onSwap} />}
      <ExerciseNotes exercise={exercise} />
      {exercise.skipped ? (
        <div className="flex items-center justify-between gap-3 rounded-control bg-surface-2 px-4 py-3">
          <p className="text-sm">{t('gym.workout.skipped')}</p>
          <button type="button" onClick={actions.onToggleSkip} className="min-h-12 rounded-pill px-3 text-sm font-semibold text-link underline">
            {t('gym.workout.undoSkip')}
          </button>
        </div>
      ) : (
        <SetRows exercise={exercise} problems={problems} actions={actions} />
      )}
      {problems.filter((problem) => problem.set === undefined).map((problem) => (
        <p key={problem.rule} className="text-sm font-semibold text-link">
          {t(`gym.problem.${problem.rule}`)}
        </p>
      ))}
    </section>
  );
}

function PrescriptionLine({ exercise }: { exercise: DraftExercise }) {
  const { t } = useTranslation();
  const { prescription } = exercise;
  if (!prescription) {
    return null;
  }
  return (
    <span className="text-sm text-muted">
      {t('gym.workout.prescription', {
        sets: prescription.sets,
        min: prescription.repsMin,
        max: prescription.repsMax,
        rest: restText(prescription.restMinSeconds, prescription.restMaxSeconds),
        rirMin: prescription.rirMin,
        rirMax: prescription.rirMax,
      })}
    </span>
  );
}

function ExerciseButtons({ actions }: { actions: ExerciseActions }) {
  const { t } = useTranslation();
  if (!actions.onMove || !actions.onRemove) {
    return null;
  }
  const { onMove, onRemove } = actions;
  const small = 'flex size-12 items-center justify-center rounded-pill border border-line text-lg';
  return (
    <div className="flex gap-1">
      <button type="button" aria-label={t('gym.workout.moveUp')} onClick={() => onMove(-1)} className={small}>
        ↑
      </button>
      <button type="button" aria-label={t('gym.workout.moveDown')} onClick={() => onMove(1)} className={small}>
        ↓
      </button>
      <button type="button" aria-label={t('gym.workout.remove')} onClick={onRemove} className={small}>
        ×
      </button>
    </div>
  );
}

/** GYM-04d, GYM-03d, GYM-03e: why today's weight is what it is, and what was lifted last time. */
function ExerciseNotes({ exercise }: { exercise: DraftExercise }) {
  const { t, i18n } = useTranslation();
  const { suggestion, prescription, lastResult } = exercise;
  let note: string | undefined;
  if (suggestion?.reason === 'FIRST_TIME' && prescription && !exercise.bodyweight) {
    note = t('gym.workout.firstTime', { reps: prescription.repsMax, min: prescription.rirMin, max: prescription.rirMax });
  } else if (suggestion && suggestion.reason !== 'FIRST_TIME') {
    note = t(`gym.workout.reason.${suggestion.reason}`, { kg: formatNumber(suggestion.loadKg ?? 0, i18n.language, 2) });
  }
  return (
    <>
      {note && <p className="rounded-control bg-tint px-3 py-2.5 text-sm leading-snug">{note}</p>}
      {lastResult && <p className="text-sm text-muted">{t('gym.workout.lastTime', { sets: lastResultText(lastResult, i18n.language) })}</p>}
    </>
  );
}

function SetRows({ exercise, problems, actions }: { exercise: DraftExercise; problems: DraftProblem[]; actions: ExerciseActions }) {
  const { t } = useTranslation();
  const columns = exercise.bodyweight ? 'grid-cols-[2.5rem_minmax(0,1fr)_3.25rem]' : 'grid-cols-[2.5rem_minmax(0,1fr)_minmax(0,1fr)_3.25rem]';
  const field = 'h-12 w-full rounded-control bg-surface-2 px-3 font-display text-lg font-bold aria-[invalid=true]:outline-2 aria-[invalid=true]:outline-focus';
  const lastSet = exercise.sets.length;
  return (
    <div className="flex flex-col gap-2">
      <div className={`grid ${columns} gap-2 px-1 text-xs font-semibold text-muted`} aria-hidden="true">
        <span>{t('gym.workout.set')}</span>
        {!exercise.bodyweight && <span>{t('gym.workout.kg')}</span>}
        <span>{t('gym.workout.reps')}</span>
        <span className="text-center">{t('gym.workout.done')}</span>
      </div>
      {exercise.sets.map((set, index) => {
        const number = index + 1;
        const problem = problems.find((candidate) => candidate.set === index);
        return (
          <div key={index} className="flex flex-col gap-1">
            <div className={`grid ${columns} items-center gap-2`}>
              <span className="pl-1 font-display text-lg font-bold">{number}</span>
              {!exercise.bodyweight && (
                <input
                  aria-label={t('gym.workout.setWeight', { number })}
                  inputMode="decimal"
                  value={set.kg}
                  aria-invalid={problem?.rule.startsWith('LOAD') ?? false}
                  onChange={(event) => actions.onSetChange(index, { kg: event.target.value })}
                  className={field}
                />
              )}
              <input
                aria-label={t('gym.workout.setReps', { number })}
                inputMode="numeric"
                value={set.reps}
                aria-invalid={problem?.rule === 'REPS_OUT_OF_RANGE'}
                onChange={(event) => actions.onSetChange(index, { reps: event.target.value })}
                className={field}
              />
              <button
                type="button"
                aria-label={set.done ? t('gym.workout.undoDone', { number }) : t('gym.workout.markDone', { number })}
                aria-pressed={set.done}
                onClick={() => actions.onSetChange(index, { done: !set.done })}
                className="motion-press flex h-12 items-center justify-center rounded-control border-2 border-line text-muted aria-pressed:border-good aria-pressed:bg-good aria-pressed:text-bg"
              >
                <span key={String(set.done)} className={set.done ? 'motion-tick' : undefined}>
                  <CheckIcon size={22} />
                </span>
              </button>
            </div>
            {problem && <p className="pl-12 text-sm font-semibold text-link">{t(`gym.problem.${problem.rule}`)}</p>}
          </div>
        );
      })}
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={actions.onAddSet} className="min-h-12 rounded-pill border border-line px-4 text-sm font-semibold">
          {t('gym.workout.addSet')}
        </button>
        {lastSet > 1 && (
          <button type="button" onClick={() => actions.onRemoveSet(lastSet - 1)} className="min-h-12 rounded-pill border border-line px-4 text-sm font-semibold">
            {t('gym.workout.removeSet', { number: lastSet })}
          </button>
        )}
      </div>
      <div className="flex items-center gap-3">
        <label htmlFor="last-set-rir" className="flex-1 text-sm text-muted">
          {t('gym.workout.rir')}
        </label>
        <input
          id="last-set-rir"
          inputMode="numeric"
          value={exercise.rir}
          aria-invalid={problems.some((problem) => problem.rule === 'RIR_OUT_OF_RANGE')}
          onChange={(event) => actions.onRirChange(event.target.value)}
          className="h-12 w-14 rounded-control bg-surface-2 text-center font-display text-base font-bold aria-[invalid=true]:outline-2 aria-[invalid=true]:outline-focus"
        />
      </div>
    </div>
  );
}

/** GYM-05a: the other exercises for the same slot, in catalogue order. */
function SwapPanel({ load, name, onSwap }: { load: () => Promise<PlannedExercise[]>; name: string; onSwap: (option: PlannedExercise) => void }) {
  const { t, i18n } = useTranslation();
  const [options, setOptions] = useState<PlannedExercise[]>();
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);

  async function toggle() {
    setOpen(!open);
    if (!open && !options) {
      try {
        setOptions(await load());
      } catch {
        setFailed(true);
      }
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <button type="button" aria-expanded={open} onClick={() => void toggle()} className="min-h-12 self-start rounded-pill border border-line px-4 text-sm font-semibold">
        {t('gym.workout.swap')}
      </button>
      {open && (
        <div className="flex flex-col gap-2 rounded-control bg-surface-2 p-3">
          <p className="text-sm font-semibold">{t('gym.workout.swapTitle', { name })}</p>
          {failed && <p className="text-sm text-link">{t('common.networkError')}</p>}
          {!options && !failed && <p className="text-sm text-muted">{t('common.loading')}</p>}
          {options?.map((option) => (
            <div key={option.exerciseId} className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onSwap(option);
                }}
                className="min-h-12 flex-1 rounded-control bg-surface px-3 text-left text-sm font-semibold"
              >
                {exerciseName(option, i18n.language)}
              </button>
              <HowToButton exercise={option} className="bg-surface" />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
