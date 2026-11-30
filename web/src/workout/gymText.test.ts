import { belgradeToday, exerciseName, isStillOpen, lastResultText, loggableDays, restText, weekdayName, weekdayOf } from './gymText';

describe('gym texts', () => {
  it('SKL-06: shows exercise names in the chosen language', () => {
    const exercise = { nameEn: 'Back squat', nameSr: 'Čučanj sa šipkom' };

    expect(exerciseName(exercise, 'en')).toBe('Back squat');
    expect(exerciseName(exercise, 'sr-Latn')).toBe('Čučanj sa šipkom');
  });

  it('GYM-03e: writes the last result short', () => {
    expect(lastResultText({ date: '2026-11-28', sets: [{ loadKg: 60, reps: 12 }, { loadKg: 60, reps: 12 }] }, 'en')).toBe('60 kg × 12, 12');
    expect(lastResultText({ date: '2026-11-28', sets: [{ loadKg: 60, reps: 12 }, { loadKg: 62.5, reps: 10 }] }, 'sr-Latn')).toBe(
      '60 kg × 12, 62,5 kg × 10',
    );
    expect(lastResultText({ date: '2026-11-28', sets: [{ reps: 8 }, { reps: 7 }] }, 'en')).toBe('8, 7');
  });

  it('GYM-01b: writes the rest time in minutes', () => {
    expect(restText(90, 120)).toBe('1:30 to 2:00');
    expect(restText(60, 60)).toBe('1:00');
  });

  it('GYM-06a: names weekdays and the weekday of a date in the chosen language', () => {
    expect(weekdayName('MONDAY', 'en')).toBe('Monday');
    expect(weekdayName('SUNDAY', 'sr-Latn')).toBe('nedelja');
    expect(weekdayOf('2026-12-03')).toBe('THURSDAY');
  });

  it('GYM-02e: today is the date in Belgrade', () => {
    expect(belgradeToday(new Date('2026-11-30T23:30:00Z'))).toBe('2026-12-01');
    expect(belgradeToday(new Date('2026-12-01T10:00:00Z'))).toBe('2026-12-01');
  });

  it('GYM-03g, GYM-03h: a day can be logged and corrected up to 7 days back', () => {
    expect(isStillOpen('2026-12-01', '2026-12-01')).toBe(true);
    expect(isStillOpen('2026-11-24', '2026-12-01')).toBe(true);
    expect(isStillOpen('2026-11-23', '2026-12-01')).toBe(false);
    expect(isStillOpen('2026-12-02', '2026-12-01')).toBe(false);
  });

  it('GYM-07a: an own workout can be dated today or one of the 7 days before', () => {
    expect(loggableDays('2026-12-01')).toEqual([
      '2026-12-01', '2026-11-30', '2026-11-29', '2026-11-28', '2026-11-27', '2026-11-26', '2026-11-25', '2026-11-24',
    ]);
  });
});
