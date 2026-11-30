import { createContext, useContext, useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import { NO_INSTALL, type Install } from './install';
import { NO_UPDATES, type ApplyUpdate, type Updates } from './updates';

interface Pwa {
  install: Install;
  updates: Updates;
}

const PwaContext = createContext<Pwa>({ install: NO_INSTALL, updates: NO_UPDATES });

/** PWA-2, PWA-4: what the browser offers for installing and updating, for any screen that needs it. */
export function PwaProvider({ install, updates, children }: Pwa & { children: ReactNode }) {
  const [value] = useState(() => ({ install, updates }));
  return <PwaContext.Provider value={value}>{children}</PwaContext.Provider>;
}

export function useInstallOption() {
  const { install } = useContext(PwaContext);
  return useSyncExternalStore(install.subscribe, install.current);
}

export function usePendingUpdate(): ApplyUpdate | undefined {
  const { updates } = useContext(PwaContext);
  const [apply, setApply] = useState<ApplyUpdate>();
  useEffect(() => updates.subscribe((next) => setApply(() => next)), [updates]);
  return apply;
}
