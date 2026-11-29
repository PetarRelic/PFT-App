export type Theme = 'light' | 'dark';

interface ThemeInputs {
  saved: string | null;
  systemPrefersDark: boolean;
}

function isTheme(value: unknown): value is Theme {
  return value === 'light' || value === 'dark';
}

/** SKL-09: a saved choice wins; otherwise follow the system. */
export function initialTheme({ saved, systemPrefersDark }: ThemeInputs): Theme {
  if (isTheme(saved)) {
    return saved;
  }
  return systemPrefersDark ? 'dark' : 'light';
}

export function oppositeTheme(theme: Theme): Theme {
  return theme === 'light' ? 'dark' : 'light';
}
