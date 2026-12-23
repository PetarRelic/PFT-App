import { createContext } from 'react';

/** ORG-7: what the main page of a tab gets from the app around it. */
export interface TabPage {
  /** ORG-7a. Missing offline, when Profile can't be loaded. */
  openProfile?: () => void;
  /** ORG-7b: a page with a TabHeader has the Log button; sub-pages and Profile don't. */
  showLogButton: (shown: boolean) => void;
}

export const TabPageContext = createContext<TabPage>({ showLogButton: () => undefined });
