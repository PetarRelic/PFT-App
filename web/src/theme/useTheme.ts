import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { preferences } from '../preferences/preferences';
import { appearanceOf, themeFor, type Appearance, type SystemDark } from './theme';

/** SKL-09, ORG-5d: applies the theme to the page, remembers my choice, and follows the phone while I chose that. */
export function useTheme(systemDark: SystemDark) {
  const [appearance, setAppearance] = useState<Appearance>(() => appearanceOf(preferences.savedTheme()));
  const systemPrefersDark = useSystemPrefersDark(systemDark);
  const theme = themeFor(appearance, systemPrefersDark);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const chooseAppearance = useCallback((next: Appearance) => {
    preferences.saveTheme(next);
    setAppearance(next);
  }, []);

  return { theme, appearance, chooseAppearance };
}

function useSystemPrefersDark(systemDark: SystemDark): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      systemDark.addEventListener('change', onChange);
      return () => systemDark.removeEventListener('change', onChange);
    },
    [systemDark],
  );
  return useSyncExternalStore(subscribe, () => systemDark.matches);
}
