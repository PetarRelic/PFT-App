import { createReadStream, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import type { Plugin } from 'vite';
import { SCANNER_FILES, SCANNER_FOLDER } from '../src/scan/scannerFiles';

const require = createRequire(import.meta.url);

const CONTENT_TYPES: Record<string, string> = { '.js': 'text/javascript', '.wasm': 'application/wasm', '.gz': 'application/octet-stream' };

function contentTypeOf(path: string): string {
  return Object.entries(CONTENT_TYPES).find(([ending]) => path.endsWith(ending))?.[1] ?? 'application/octet-stream';
}

/** SCN-2, BAR-1: serves the reader files under /scan/ while developing and copies them into the build. */
export function scannerFilesPlugin(): Plugin {
  return {
    name: 'pft-scanner-files',
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const path = request.url?.split('?')[0] ?? '';
        const file = SCANNER_FILES.find((candidate) => path === `/${SCANNER_FOLDER}/${candidate.to}`);
        if (!file) {
          next();
          return;
        }
        response.setHeader('Content-Type', contentTypeOf(file.to));
        createReadStream(require.resolve(file.from)).pipe(response);
      });
    },
    generateBundle() {
      for (const file of SCANNER_FILES) {
        this.emitFile({ type: 'asset', fileName: `${SCANNER_FOLDER}/${file.to}`, source: readFileSync(require.resolve(file.from)) });
      }
    },
  };
}
