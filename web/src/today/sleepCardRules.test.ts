import { progress } from '../progress/progressFixtures';
import { showsSleepCard } from './sleepCardRules';

const notLogged = progress({ days: [{ date: '2026-11-30', sleepHours: 7 }] });

describe('SLP-02a: when the sleep card shows', () => {
  it.each([
    ['03:59', false],
    ['04:00', true],
    ['11:59', true],
    ['12:00', false],
    ['23:00', false],
  ])('at %s without sleep logged today: %s', (time, shown) => {
    expect(showsSleepCard(notLogged, time)).toBe(shown);
  });

  it('goes away once hours or quality is logged for today, and stays with only a weight', () => {
    const withToday = (values: object) => progress({ days: [{ date: '2026-12-01', ...values }] });

    expect(showsSleepCard(withToday({ sleepHours: 0 }), '08:00')).toBe(false);
    expect(showsSleepCard(withToday({ sleepQuality: 3 }), '08:00')).toBe(false);
    expect(showsSleepCard(withToday({ weightKg: 95 }), '08:00')).toBe(true);
  });
});
