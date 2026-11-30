import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import type { Plugin } from 'vite';
import { cacheNameFor, precacheList } from '../src/pwa/precache';

export const SERVICE_WORKER_ENTRY = 'sw';

/** PWA-3: every file under the public folder, as paths relative to it. */
function filesUnder(folder: string): string[] {
  return readdirSync(folder).flatMap((name) => {
    const path = join(folder, name);
    return statSync(path).isDirectory() ? filesUnder(path).map((file) => `${name}/${file}`) : [name];
  });
}

function digestOf(folder: string, files: string[]): string {
  const hash = createHash('sha256');
  files.forEach((file) => hash.update(file).update(readFileSync(join(folder, file))));
  return hash.digest('hex');
}

/**
 * PWA-3, PWA-4: after the build, writes the list of files to cache and the cache name into the service worker.
 * The name changes whenever a built file (hashed names) or a public file (its content) changes.
 */
export function precachePlugin(publicFolder: string): Plugin {
  return {
    name: 'pft-precache',
    apply: 'build',
    generateBundle(_, bundle) {
      const worker = Object.values(bundle).find((output) => output.type === 'chunk' && output.name === SERVICE_WORKER_ENTRY);
      if (!worker || worker.type !== 'chunk') {
        this.error('The service worker entry is missing from the build');
      }
      const publicFiles = filesUnder(publicFolder);
      const files = precacheList(Object.keys(bundle), publicFiles);
      const name = cacheNameFor([...files, digestOf(publicFolder, publicFiles)]);
      worker.code = worker.code.replaceAll('PRECACHE_FILES', JSON.stringify(files)).replaceAll('PRECACHE_NAME', JSON.stringify(name));
    },
  };
}
