/** The event Chrome and Edge fire when the app can be installed; not in the DOM types yet. */
interface InstallPromptEvent extends Event {
  prompt(): Promise<void>;
}

export type InstallOption = { kind: 'prompt'; install: () => Promise<void> } | { kind: 'ios' } | { kind: 'none' };

export interface Install {
  current(): InstallOption;
  subscribe(listener: () => void): () => void;
}

const NONE: InstallOption = { kind: 'none' };
const IOS: InstallOption = { kind: 'ios' };

function runsInstalled(win: Window): boolean {
  const navigator = win.navigator as Navigator & { standalone?: boolean };
  return win.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
}

function isIosSafari(win: Window): boolean {
  return /iPhone|iPad|iPod/.test(win.navigator.userAgent);
}

/**
 * PWA-2: catches the browser's install offer (it comes once, early) and keeps it until Profile asks for it. On an
 * iPhone there is no offer, so Profile shows how to add the app by hand. Running installed, there is nothing to offer.
 */
export function watchInstall(win: Window): Install {
  const listeners = new Set<() => void>();
  let option: InstallOption = !runsInstalled(win) && isIosSafari(win) ? IOS : NONE;

  function set(next: InstallOption) {
    option = next;
    listeners.forEach((listener) => listener());
  }

  win.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    if (runsInstalled(win)) return;
    const offer = event as InstallPromptEvent;
    set({
      kind: 'prompt',
      install: async () => {
        set(NONE);
        await offer.prompt();
      },
    });
  });
  win.addEventListener('appinstalled', () => set(NONE));

  return {
    current: () => option,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

export const NO_INSTALL: Install = { current: () => NONE, subscribe: () => () => undefined };
