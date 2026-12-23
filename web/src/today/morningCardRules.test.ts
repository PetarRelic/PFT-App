import { progress } from '../progress/progressFixtures';
import { showsMorningCard } from './morningCardRules';

const notLogged = progress({ days: [{ date: '2026-11-30', sleepHours: 7, weightKg: 95 }] });

describe('ORG-1a: when the morning card shows', () => {
  it.each([
    ['03:59', false],
    ['04:00', true],
    ['11:59', true],
    ['12:00', false],
    ['23:00', false],
  ])('at %s with nothing logged today: %s', (time, shown) => {
    expect(showsMorningCard(notLogged, time)).toBe(shown);
  });

  it.each([{ sleepHours: 0 }, { sleepQuality: 3 }, { weightKg: 95 }])('goes away once %j is logged for today', (values) => {
    expect(showsMorningCard(progress({ days: [{ date: '2026-12-01', ...values }] }), '08:00')).toBe(false);
  });

  it('stays with only waist or steps logged today', () => {
    expect(showsMorningCard(progress({ days: [{ date: '2026-12-01', waistCm: 100, steps: 900 }] }), '08:00')).toBe(true);
  });
});
