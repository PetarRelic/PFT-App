import { appearanceOf, oppositeTheme, themeFor } from './theme';

describe('SKL-09, ORG-5d: the appearance and the theme it gives', () => {
  it('ORG-5d: someone who never chose gets the same as the phone', () => {
    expect(appearanceOf(null)).toBe('system');
  });

  it('SKL-09, ORG-5d: a choice made before stays', () => {
    expect(appearanceOf('light')).toBe('light');
    expect(appearanceOf('dark')).toBe('dark');
    expect(appearanceOf('system')).toBe('system');
  });

  it('SKL-09: a saved value that is not an appearance is ignored', () => {
    expect(appearanceOf('purple')).toBe('system');
  });

  it('SKL-09: same as phone follows the system, a chosen theme does not', () => {
    expect(themeFor('system', true)).toBe('dark');
    expect(themeFor('system', false)).toBe('light');
    expect(themeFor('light', true)).toBe('light');
    expect(themeFor('dark', false)).toBe('dark');
  });

  it('SKL-09: switching flips between light and dark', () => {
    expect(oppositeTheme('light')).toBe('dark');
    expect(oppositeTheme('dark')).toBe('light');
  });
});
