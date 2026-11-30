// @vitest-environment node
import { startFiles, START_BUDGET_BYTES } from './startBundle';

const chunk = (fileName: string, imports: string[] = [], isEntry = false) => ({ fileName, imports, isEntry });

describe('PERF-4: what loads at start', () => {
  it('PERF-4: the start is the app entry and what it imports, directly or not, but not lazily loaded screens', () => {
    const chunks = [
      chunk('assets/main-1.js', ['assets/react-2.js'], true),
      chunk('assets/react-2.js', ['assets/shared-3.js']),
      chunk('assets/shared-3.js'),
      chunk('assets/PlanScreen-4.js', ['assets/shared-3.js']),
    ];

    expect(startFiles(chunks, 'assets/main-1.js')).toEqual(['assets/main-1.js', 'assets/react-2.js', 'assets/shared-3.js']);
  });

  it('PERF-4: a chunk imported twice is counted once', () => {
    const chunks = [chunk('a.js', ['b.js', 'c.js'], true), chunk('b.js', ['c.js']), chunk('c.js', ['b.js'])];

    expect(startFiles(chunks, 'a.js')).toEqual(['a.js', 'b.js', 'c.js']);
  });

  it('PERF-4: the start budget is 170 KB of compressed JavaScript', () => {
    expect(START_BUDGET_BYTES).toBe(170 * 1024);
  });
});
