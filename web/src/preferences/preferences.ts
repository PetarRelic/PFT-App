const LANGUAGE_KEY = 'pft.language';
const THEME_KEY = 'pft.theme';
const DINNER_CARD_TIME_KEY = 'pft.dinnerCardTime';

export function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function write(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Storage can be blocked (private mode); the choice then lasts for this visit only.
  }
}

export const preferences = {
  savedLanguage: () => read(LANGUAGE_KEY),
  saveLanguage: (language: string) => write(LANGUAGE_KEY, language),
  savedTheme: () => read(THEME_KEY),
  saveTheme: (theme: string) => write(THEME_KEY, theme),
  savedDinnerCardTime: () => read(DINNER_CARD_TIME_KEY),
  saveDinnerCardTime: (time: string) => write(DINNER_CARD_TIME_KEY, time),
};

export function remove(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    // Nothing to remove when storage is blocked.
  }
}
