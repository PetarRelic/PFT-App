import { useCallback, useEffect, useRef, useState } from 'react';
import type { WorkoutDraft } from '../draft';
import { prepareRestSound, restEndAlert } from './restAlert';
import { adjustRest, restPhase, shouldAlert, startRest, type RestPhase, type RestTimer } from './restRules';
import { restStore, type RestStore } from './restStore';

export interface RestTimerDeps {
  store: RestStore;
  /** TMR-3: vibrate and, with the sound on, beep. */
  alert: (soundOn: boolean) => void;
  prepareSound: () => void;
  tickMs: number;
}

export const BROWSER_REST_TIMER: RestTimerDeps = { store: restStore, alert: restEndAlert, prepareSound: prepareRestSound, tickMs: 500 };

export interface RestTimerControls {
  timer?: RestTimer;
  /** Missing when no rest is running or its Go bar has closed (TMR-3). */
  phase?: Exclude<RestPhase, { kind: 'over' }>;
  start: (draft: WorkoutDraft, exerciseIndex: number) => void;
  adjust: (deltaSeconds: number) => void;
  close: () => void;
}

/** TMR-1 to TMR-4, TMR-7: the rest timer of one workout, kept on this phone so it survives a reload. */
export function useRestTimer(workoutId: string, now: () => Date, deps: RestTimerDeps = BROWSER_REST_TIMER): RestTimerControls {
  const { store, alert, prepareSound, tickMs } = deps;
  const [timer, setTimer] = useState(() => store.timerFor(workoutId));
  const [nowMs, setNowMs] = useState(() => now().getTime());
  /** TMR-4: a rest that ended while the app was closed is not announced again. */
  const announced = useRef(timer !== undefined && nowMs >= timer.endsAt);

  useEffect(() => {
    if (!timer) {
      return undefined;
    }
    const interval = setInterval(() => {
      const at = now().getTime();
      setNowMs(at);
      announceEnd(timer, at);
    }, tickMs);
    return () => clearInterval(interval);

    function announceEnd(running: RestTimer, at: number) {
      if (announced.current || restPhase(running, at).kind === 'rest') {
        return;
      }
      announced.current = true;
      if (shouldAlert(running, at)) {
        alert(store.soundOn());
      }
    }
  }, [timer, now, tickMs, alert, store]);

  const phase = timer ? restPhase(timer, nowMs) : undefined;

  const keep = useCallback(
    (next: RestTimer | undefined) => {
      setTimer(next);
      if (next) {
        store.saveTimer(next);
      } else {
        store.clearTimer();
      }
    },
    [store],
  );

  function start(draft: WorkoutDraft, exerciseIndex: number) {
    prepareSound();
    const at = now().getTime();
    setNowMs(at);
    announced.current = false;
    keep(startRest(draft, exerciseIndex, at, store.rememberedRests()));
  }

  function adjust(deltaSeconds: number) {
    if (!timer) {
      return;
    }
    const at = now().getTime();
    const changed = adjustRest(timer, deltaSeconds, at);
    store.rememberRest(changed.exerciseId, changed.seconds);
    setNowMs(at);
    keep(changed);
  }

  return { timer, phase: phase?.kind === 'over' ? undefined : phase, start, adjust, close: () => keep(undefined) };
}
