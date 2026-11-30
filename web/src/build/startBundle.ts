/** PERF-4: the build's rules for the start of the app, kept apart from the Vite plugin so they can be tested. */

export const START_BUDGET_BYTES = 170 * 1024;

export interface BuiltChunk {
  fileName: string;
  imports: string[];
  isEntry: boolean;
}

/** The files a browser loads before the app shows: the entry and every chunk it imports statically, once each. */
export function startFiles(chunks: BuiltChunk[], entry: string): string[] {
  const byName = new Map(chunks.map((chunk) => [chunk.fileName, chunk]));
  const found: string[] = [];
  const visit = (fileName: string) => {
    if (found.includes(fileName)) return;
    found.push(fileName);
    byName.get(fileName)?.imports.forEach(visit);
  };
  visit(entry);
  return found;
}
