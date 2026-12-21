import { restStore } from './restStore';
import type { RestTimer } from './restRules';

const TIMER: RestTimer = {
  workoutId: 'w1',
  exerciseId: 'barbell-bench-press',
  startedAt: 1,
  endsAt: 120_001,
  seconds: 120,
  next: { kind: 'set', number: 2, of: 3, kg: '82.5', reps: '6' },
};

describe('TMR-2a, TMR-4, TMR-9: what the timer keeps on this phone', () => {
  beforeEach(() => localStorage.clear());

  it('TMR-2a: remembers a changed rest per exercise, and Reset rest times forgets them', () => {
    restStore.rememberRest('barbell-bench-press', 150);
    restStore.rememberRest('pull-up', 105);

    expect(restStore.rememberedRests()).toEqual({ 'barbell-bench-press': 150, 'pull-up': 105 });
    restStore.resetRests();
    expect(restStore.rememberedRests()).toEqual({});
  });

  it('TMR-4: keeps the running timer only for its own workout', () => {
    restStore.saveTimer(TIMER);

    expect(restStore.timerFor('w1')).toEqual(TIMER);
    expect(restStore.timerFor('w2')).toBeUndefined();
    restStore.clearTimer();
    expect(restStore.timerFor('w1')).toBeUndefined();
  });

  it('TMR-9: sound and keep screen on are on by default and can be turned off', () => {
    expect(restStore.soundOn()).toBe(true);
    expect(restStore.keepScreenOn()).toBe(true);

    restStore.setSoundOn(false);
    restStore.setKeepScreenOn(false);

    expect(restStore.soundOn()).toBe(false);
    expect(restStore.keepScreenOn()).toBe(false);
  });

  it('TMR-4: a broken saved value is ignored', () => {
    localStorage.setItem('pft.restTimer', '{not json');
    localStorage.setItem('pft.restSeconds', '[1,2]');

    expect(restStore.timerFor('w1')).toBeUndefined();
    expect(restStore.rememberedRests()).toEqual({});
  });
});
