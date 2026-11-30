import { gzipSync } from 'node:zlib';
import type { Plugin } from 'vite';
import { START_BUDGET_BYTES, startFiles } from '../src/build/startBundle';

const APP_ENTRY = 'main';
const KB = 1024;

/** PERF-4: fails the build when the JavaScript loaded at start grows over the budget (compressed, as served). */
export function startBudgetPlugin(): Plugin {
  return {
    name: 'pft-start-budget',
    apply: 'build',
    generateBundle(_, bundle) {
      const chunks = Object.values(bundle).flatMap((output) => (output.type === 'chunk' ? [output] : []));
      const entry = chunks.find((chunk) => chunk.isEntry && chunk.name === APP_ENTRY);
      if (!entry) {
        this.error('The app entry is missing from the build');
      }
      const codeOf = new Map(chunks.map((chunk) => [chunk.fileName, chunk.code]));
      const bytes = startFiles(chunks, entry.fileName).reduce((sum, file) => sum + gzipSync(codeOf.get(file) ?? '').length, 0);
      const summary = `Start JavaScript: ${(bytes / KB).toFixed(1)} KB compressed (budget ${START_BUDGET_BYTES / KB} KB)`;
      if (bytes > START_BUDGET_BYTES) {
        this.error(`${summary}. Load more screens lazily (PERF-4).`);
      }
      this.info(summary);
    },
  };
}
