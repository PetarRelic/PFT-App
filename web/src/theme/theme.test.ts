import { initialTheme, oppositeTheme } from './theme';

describe('SKL-09: theme follows the system and can be switched', () => {
  it('SKL-09: uses dark when nothing is saved and the system prefers dark', () => {
    expect(initialTheme({ saved: null, systemPrefersDark: true })).toBe('dark');
  });

  it('SKL-09: uses light when nothing is saved and the system does not prefer dark', () => {
    expect(initialTheme({ saved: null, systemPrefersDark: false })).toBe('light');
  });

  it('SKL-09: a saved choice wins over the system setting', () => {
    expect(initialTheme({ saved: 'light', systemPrefersDark: true })).toBe('light');
  });

  it('SKL-09: ignores a saved value that is not a theme', () => {
    expect(initialTheme({ saved: 'purple', systemPrefersDark: false })).toBe('light');
  });

  it('SKL-09: switching flips between light and dark', () => {
    expect(oppositeTheme('light')).toBe('dark');
    expect(oppositeTheme('dark')).toBe('light');
  });
});
