export type Theme = 'light' | 'dark';

/** ORG-5d: what I choose. system is Same as phone. */
export const APPEARANCES = ['light', 'dark', 'system'] as const;
export type Appearance = (typeof APPEARANCES)[number];

/** The part of a prefers-color-scheme media query list that the app uses. */
export interface SystemDark {
  readonly matches: boolean;
  addEventListener: (type: 'change', listener: () => void) => void;
  removeEventListener: (type: 'change', listener: () => void) => void;
}

/** SKL-09, ORG-5d: a saved choice stays; someone who never chose gets the same as the phone. */
export function appearanceOf(saved: string | null): Appearance {
  return APPEARANCES.find((appearance) => appearance === saved) ?? 'system';
}

export function themeFor(appearance: Appearance, systemPrefersDark: boolean): Theme {
  if (appearance !== 'system') {
    return appearance;
  }
  return systemPrefersDark ? 'dark' : 'light';
}

export function oppositeTheme(theme: Theme): Theme {
  return theme === 'light' ? 'dark' : 'light';
}
