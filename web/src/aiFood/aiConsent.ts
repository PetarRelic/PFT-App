import { useState } from 'react';
import { read, remove, write } from '../preferences/preferences';

const keyOf = (account: string) => `pft.aiAllowed.${account}`;

/** ORG-3c: whether this account allowed the AI on this phone. With storage blocked it holds until the app is closed. */
export function useAiConsent(account: string): { allowed: boolean; allow: () => void } {
  const [allowed, setAllowed] = useState(() => read(keyOf(account)) !== null);
  const allow = () => {
    write(keyOf(account), 'yes');
    setAllowed(true);
  };
  return { allowed, allow };
}

/** ACC-03: nothing of a deleted account stays on this phone. */
export function forgetAiConsent(account: string): void {
  remove(keyOf(account));
}
