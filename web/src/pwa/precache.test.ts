// @vitest-environment node
import { cacheKeyFor, cacheNameFor, isAppShellRequest, precacheList } from './precache';

const ORIGIN = 'https://pft-web.onrender.com';

describe('PWA-3: what the service worker keeps', () => {
  it('PWA-3: the app shell is the built files, the public files and the start page, without the worker and source maps', () => {
    const list = precacheList(['assets/index-a1b2.js', 'assets/index-c3d4.css', 'assets/index-a1b2.js.map', 'sw.js', 'index.html'], ['favicon.svg', 'manifest.webmanifest', 'icons/icon-192.png']);

    expect(list).toEqual(['/', '/assets/index-a1b2.js', '/assets/index-c3d4.css', '/favicon.svg', '/icons/icon-192.png', '/index.html', '/manifest.webmanifest']);
  });

  it('SCN-2: the scanner files are not cached at install, so the first load stays small', () => {
    const list = precacheList(['assets/index-a1b2.js', 'scan/worker.min.js', 'scan/lang/eng.traineddata.gz'], ['favicon.svg']);

    expect(list).toEqual(['/', '/assets/index-a1b2.js', '/favicon.svg']);
  });

  it('PWA-3: every page is answered with the start page the worker cached, other files with themselves', () => {
    const list = precacheList(['assets/index-a1b2.js'], []);

    expect(list).toContain(cacheKeyFor('navigate', `${ORIGIN}/progress`));
    expect(cacheKeyFor('no-cors', `${ORIGIN}/assets/index-a1b2.js`)).toBe(`${ORIGIN}/assets/index-a1b2.js`);
  });

  it('PWA-4: the cache name changes when any file changes, and only then', () => {
    expect(cacheNameFor(['/', '/assets/a.js'])).toBe(cacheNameFor(['/', '/assets/a.js']));
    expect(cacheNameFor(['/', '/assets/a.js'])).not.toBe(cacheNameFor(['/', '/assets/b.js']));
    expect(cacheNameFor(['/'])).toMatch(/^pft-shell-[0-9a-z]+$/);
  });

  it.each([
    ['GET', `${ORIGIN}/assets/index-a1b2.js`, true],
    ['GET', `${ORIGIN}/`, true],
    ['GET', `${ORIGIN}/api/plan/today`, false],
    ['POST', `${ORIGIN}/api/auth/refresh`, false],
    ['POST', `${ORIGIN}/assets/x.js`, false],
    ['GET', 'https://fonts.example.com/font.woff2', false],
  ])('PWA-3: %s %s is served from the app shell: %s', (method, url, expected) => {
    expect(isAppShellRequest(method, new URL(url), ORIGIN)).toBe(expected);
  });
});
