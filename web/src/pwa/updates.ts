/** PWA-4: hands over "apply the new version" once a new service worker has installed and is waiting. */
export type ApplyUpdate = () => void;

export interface Updates {
  subscribe(listener: (apply: ApplyUpdate) => void): () => void;
}

/**
 * PWA-3: registers /sw.js. PWA-4: a new version never takes over by itself, so a workout in progress is not lost;
 * applying it tells the waiting worker to take over, and the page reloads once it is in charge.
 */
export function watchForUpdates(container: ServiceWorkerContainer, reload: () => void): Updates {
  const listeners = new Set<(apply: ApplyUpdate) => void>();
  let pending: ApplyUpdate | undefined;

  function offer(waiting: ServiceWorker) {
    pending = () => {
      container.addEventListener('controllerchange', reload, { once: true });
      waiting.postMessage('SKIP_WAITING');
    };
    listeners.forEach((listener) => listener(pending as ApplyUpdate));
  }

  void container
    .register('/sw.js', { scope: '/' })
    .then((registration) => {
      if (registration.waiting && container.controller) {
        offer(registration.waiting);
      }
      registration.addEventListener('updatefound', () => {
        const installing = registration.installing;
        installing?.addEventListener('statechange', () => {
          if (installing.state === 'installed' && container.controller) {
            offer(installing);
          }
        });
      });
    })
    .catch(() => undefined);

  return {
    subscribe(listener) {
      listeners.add(listener);
      if (pending) listener(pending);
      return () => listeners.delete(listener);
    },
  };
}

/** Where no service worker can run (tests, old browsers, the dev server), there are never updates. */
export const NO_UPDATES: Updates = { subscribe: () => () => undefined };
