import { useCallback, useEffect, useState } from 'react';
import { preferences } from '../preferences/preferences';
import { initialTheme, oppositeTheme, type Theme } from './theme';

/** SKL-09: applies the theme to the page and remembers the user's choice. */
export function useTheme(systemPrefersDark: boolean) {
  const [theme, setTheme] = useState<Theme>(() =>
    initialTheme({ saved: preferences.savedTheme(), systemPrefersDark }),
  );

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const switchTheme = useCallback(() => {
    const next = oppositeTheme(theme);
    preferences.saveTheme(next);
    setTheme(next);
  }, [theme]);

  return { theme, switchTheme };
}
