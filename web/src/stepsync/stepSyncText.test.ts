import { shortDate } from '../progress/progressText';
import { lastSyncText, stepSyncUrl } from './stepSyncText';

const NOW = new Date('2026-12-12T21:30:00Z'); // 22:30 in Belgrade

describe('SYNC-11a: the last sync in words, in Belgrade time', () => {
  it('today', () => {
    expect(lastSyncText('2026-12-12T22:00:00Z', NOW, 'en')).toEqual({ day: 'today', time: '23:00' });
  });

  it('yesterday, across midnight in Belgrade', () => {
    expect(lastSyncText('2026-12-11T22:59:00Z', NOW, 'en')).toEqual({ day: 'yesterday', time: '23:59' });
  });

  it('an older day by date', () => {
    expect(lastSyncText('2026-12-08T22:00:00Z', NOW, 'en')).toEqual({ day: 'date', date: shortDate('2026-12-08', 'en'), time: '23:00' });
  });
});

describe('SYNC-14a: the address the shortcut sends to', () => {
  it('is the app address followed by /api/sync/steps', () => {
    expect(stepSyncUrl('https://pft-web-x2hy.onrender.com')).toBe('https://pft-web-x2hy.onrender.com/api/sync/steps');
  });
});
