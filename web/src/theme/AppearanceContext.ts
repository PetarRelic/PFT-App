import { createContext, useContext } from 'react';
import type { Appearance } from './theme';

interface AppearanceChoice {
  appearance: Appearance;
  chooseAppearance: (appearance: Appearance) => void;
}

/** ORG-5d: the appearance the shell applies, for its row and page in Profile. */
export const AppearanceContext = createContext<AppearanceChoice>({ appearance: 'system', chooseAppearance: () => undefined });

export const useAppearance = () => useContext(AppearanceContext);
