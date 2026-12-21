/** PWA-3: the service worker's rules, kept apart from it so they can be tested. */

const SHELL_PREFIX = 'pft-shell-';
const START_PAGE = '/';
/** SCN-2: the label and barcode readers, about 10 MB, downloaded only by people who scan. */
const SCANNER_FOLDER = 'scan/';
/** MED-5: the exercise pictures, loaded only when a how-to sheet opens. */
const MEDIA_FOLDER = 'exercise-media/';
const NOT_PRECACHED_FOLDERS = [SCANNER_FOLDER, MEDIA_FOLDER];
/** MED-5: pictures kept after first view; not a shell cache, so app updates leave it alone. */
export const MEDIA_CACHE = 'pft-media-v1';

/** The files cached when the worker installs: the start page, the built files and the public files, as paths, without the scanner and the pictures. */
export function precacheList(bundleFiles: string[], publicFiles: string[]): string[] {
  const files = [...bundleFiles, ...publicFiles].filter(
    (file) => file !== 'sw.js' && !file.endsWith('.map') && !NOT_PRECACHED_FOLDERS.some((folder) => file.startsWith(folder)),
  );
  return [START_PAGE, ...[...new Set(files)].sort().map((file) => `/${file}`)];
}

/** PWA-4: one cache per version of the app; its name follows the list of files, which holds their content hashes. */
export function cacheNameFor(files: string[]): string {
  let hash = 0;
  for (const character of files.join('|')) {
    hash = (Math.imul(31, hash) + character.charCodeAt(0)) | 0;
  }
  return `${SHELL_PREFIX}${(hash >>> 0).toString(36)}`;
}

export function isShellCache(name: string): boolean {
  return name.startsWith(SHELL_PREFIX);
}

/** PWA-3: only reads of the app's own files; never /api, so no data or session ends up in the cache. */
export function isAppShellRequest(method: string, url: URL, origin: string): boolean {
  return method === 'GET' && url.origin === origin && !url.pathname.startsWith('/api/');
}

/** PWA-3: the app routes itself, so every page is the cached start page; any other file is cached under its own URL. */
export function cacheKeyFor(mode: string, url: string): string {
  return mode === 'navigate' ? START_PAGE : url;
}

/** MED-5: a read of an exercise picture on the app's own origin (MED-6 default). */
export function isMediaRequest(method: string, url: URL, origin: string): boolean {
  return method === 'GET' && url.origin === origin && url.pathname.startsWith(`/${MEDIA_FOLDER}`);
}
