import { useEffect, useState } from 'react';

interface Sentinel {
  release(): Promise<void>;
}

interface WakeLockApi {
  request(type: 'screen'): Promise<Sentinel>;
}

function wakeLockApi(): WakeLockApi | undefined {
  return (navigator as Navigator & { wakeLock?: WakeLockApi }).wakeLock;
}

/**
 * TMR-5: keeps the screen on while the component is shown and the setting is on, where the browser supports it.
 * Browsers drop the lock when the app goes to the back, so it is asked for again when the app comes back.
 * Returns whether the screen is being kept on, for the "Screen stays on" chip.
 */
export function useWakeLock(enabled: boolean): boolean {
  const [active, setActive] = useState(false);

  useEffect(() => {
    const api = wakeLockApi();
    if (!enabled || !api) {
      return undefined;
    }
    let sentinel: Sentinel | undefined;
    let stopped = false;

    async function acquire() {
      if (stopped || document.visibilityState === 'hidden' || !api) {
        return;
      }
      try {
        sentinel = await api.request('screen');
        if (stopped) {
          void sentinel.release();
        } else {
          setActive(true);
        }
      } catch {
        setActive(false);
      }
    }

    void acquire();
    const onVisibility = () => void acquire();
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      stopped = true;
      document.removeEventListener('visibilitychange', onVisibility);
      void sentinel?.release();
      setActive(false);
    };
  }, [enabled]);

  return active;
}
