import { daysBack, signedNumber, weekEnd } from './progressText';

describe('progressText', () => {
  it('PROG-02e: shows changes with a sign', () => {
    expect(signedNumber(-1.8, 'en')).toBe('−1.8');
    expect(signedNumber(0.4, 'en')).toBe('+0.4');
    expect(signedNumber(0, 'en')).toBe('0');
    expect(signedNumber(-1.5, 'sr-Latn')).toBe('−1,5');
  });

  it('PROG-01b: offers today and the 30 days before, newest first', () => {
    const days = daysBack('2026-12-01', 30);

    expect(days).toHaveLength(31);
    expect(days[0]).toBe('2026-12-01');
    expect(days.at(-1)).toBe('2026-11-01');
  });

  it('PROG-03: a week ends on the Sunday', () => {
    expect(weekEnd('2026-11-23')).toBe('2026-11-29');
  });
});
