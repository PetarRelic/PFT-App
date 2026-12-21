import { entry, mealDay } from '../meals/mealsFixtures';
import { CARD_TIMES, DEFAULT_CARD_TIME, lunchEaten, saveCardTime, savedCardTime, showsDinnerCard } from './dinnerCardRules';

const lunch = (eaten: boolean, id = 'l1') => entry({ id, mealType: 'LUNCH', eaten });

describe('dinner card rules', () => {
  it('DIN-10a: lunch is eaten when the lunch slot has entries and all of them are eaten', () => {
    expect(lunchEaten(mealDay())).toBe(false);
    expect(lunchEaten(mealDay({ entries: [lunch(true), lunch(false, 'l2')] }))).toBe(false);
    expect(lunchEaten(mealDay({ entries: [lunch(true), lunch(true, 'l2')] }))).toBe(true);
  });

  it('DIN-h: with lunch only partly eaten the card waits for the card time', () => {
    const day = mealDay({ entries: [lunch(true), lunch(false, 'l2')] });

    expect(showsDinnerCard(day, '16:30', '18:00')).toBe(false);
    expect(showsDinnerCard(day, '18:00', '18:00')).toBe(true);
    expect(showsDinnerCard(mealDay({ entries: [lunch(true), lunch(true, 'l2')] }), '16:30', '18:00')).toBe(true);
  });

  it('DIN-i: a dinner slot with an entry never shows the card', () => {
    const day = mealDay({ entries: [lunch(true), entry({ id: 'd1', mealType: 'DINNER' })] });

    expect(showsDinnerCard(day, '21:00', '18:00')).toBe(false);
  });

  it('DIN-10a: the card is only for today', () => {
    const tomorrow = mealDay({ date: '2026-12-02', entries: [lunch(true)] });

    expect(showsDinnerCard(tomorrow, '21:00', '18:00')).toBe(false);
  });

  it('DIN-10b: the card time is 18:00 by default and can be 12:00 to 23:00 in 30-minute steps', () => {
    expect(DEFAULT_CARD_TIME).toBe('18:00');
    expect(CARD_TIMES[0]).toBe('12:00');
    expect(CARD_TIMES.at(-1)).toBe('23:00');
    expect(CARD_TIMES).toHaveLength(23);
    expect(CARD_TIMES).toContain('16:30');
  });
});

describe('card time on this phone', () => {
  beforeEach(() => localStorage.clear());

  it('DIN-10b: is 18:00 until I pick another time, and keeps my pick', () => {
    expect(savedCardTime()).toBe('18:00');

    saveCardTime('16:30');

    expect(savedCardTime()).toBe('16:30');
  });

  it('DIN-10b: a saved value that is not one of the times falls back to 18:00', () => {
    localStorage.setItem('pft.dinnerCardTime', '25:00');

    expect(savedCardTime()).toBe('18:00');
  });
});
