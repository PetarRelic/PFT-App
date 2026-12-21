/**
 * PWA-3, PWA-4: the service worker. It keeps the app shell (start page, built files, fonts, icons) so the app opens
 * without a network, keeps each exercise picture once shown (MED-5), and never touches /api. A new version waits until the app asks it to take over (PWA-4).
 * The build puts the list of files and the cache name in place of the two placeholders (vite/precachePlugin.ts).
 */
import { cacheKeyFor, isAppShellRequest, isMediaRequest, isShellCache, MEDIA_CACHE } from './precache';

declare const PRECACHE_FILES: string[];
declare const PRECACHE_NAME: string;

/** The parts of the service worker API this worker uses; the DOM types of the app don't include them. */
interface ExtendableEvent extends Event {
  waitUntil(work: Promise<unknown>): void;
}

interface FetchEvent extends ExtendableEvent {
  request: Request;
  respondWith(response: Promise<Response>): void;
}

interface WorkerScope {
  location: Location;
  skipWaiting(): Promise<void>;
  clients: { claim(): Promise<void> };
  addEventListener(type: 'install' | 'activate', listener: (event: ExtendableEvent) => void): void;
  addEventListener(type: 'fetch', listener: (event: FetchEvent) => void): void;
  addEventListener(type: 'message', listener: (event: MessageEvent<unknown>) => void): void;
}

const worker = self as unknown as WorkerScope;

worker.addEventListener('install', (event) => {
  event.waitUntil(caches.open(PRECACHE_NAME).then((cache) => cache.addAll(PRECACHE_FILES)));
});

worker.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) => Promise.all(names.filter((name) => isShellCache(name) && name !== PRECACHE_NAME).map((name) => caches.delete(name))))
      .then(() => worker.clients.claim()),
  );
});

worker.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') {
    void worker.skipWaiting();
  }
});

worker.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (isMediaRequest(request.method, url, worker.location.origin)) {
    event.respondWith(fromMediaCache(request));
  } else if (isAppShellRequest(request.method, url, worker.location.origin)) {
    event.respondWith(fromShell(request));
  }
});

/** MED-5: a picture comes from its cache; the first time it is fetched and kept, so how-to works offline later. */
async function fromMediaCache(request: Request): Promise<Response> {
  const cache = await caches.open(MEDIA_CACHE);
  const cached = await cache.match(request);
  if (cached) {
    return cached;
  }
  const response = await fetch(request);
  if (response.ok) {
    await cache.put(request, response.clone());
  }
  return response;
}

/** Pages are the start page from the cache (the app routes itself); other files come from the cache first. */
async function fromShell(request: Request): Promise<Response> {
  const cache = await caches.open(PRECACHE_NAME);
  const cached = await cache.match(cacheKeyFor(request.mode, request.url));
  return cached ?? fetch(request);
}
