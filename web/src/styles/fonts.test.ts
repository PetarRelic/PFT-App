// @vitest-environment node
import { readFileSync } from 'node:fs';

const fonts = readFileSync(new URL('./fonts.css', import.meta.url), 'utf8');
const theme = readFileSync(new URL('./theme.css', import.meta.url), 'utf8');

describe('PERF-5: fonts', () => {
  it('PERF-5: only the Latin and Latin Extended files of Inter and Space Grotesk are loaded', () => {
    const files = [...fonts.matchAll(/files\/([\w-]+)\.woff2/g)].map((match) => match[1]);

    expect(files).toEqual([
      'inter-latin-wght-normal',
      'inter-latin-ext-wght-normal',
      'space-grotesk-latin-wght-normal',
      'space-grotesk-latin-ext-wght-normal',
    ]);
    expect(theme).not.toContain('@fontsource-variable/inter\'');
  });

  it('PERF-5: text shows at once in a fallback font while the fonts load', () => {
    expect(fonts.match(/font-display: swap;/g)).toHaveLength(4);
  });

  it('PERF-5, NFR-10: the Latin Extended subset covers the Serbian letters č ć š ž đ', () => {
    const ranges = [...fonts.matchAll(/unicode-range: ([^;]+);/g)].map((match) => match[1] ?? '');
    const covered = (letter: string) =>
      ranges.some((range) =>
        range.split(',').some((part) => {
          const [from, to = from] = part.replace('U+', '').split('-').map((hex) => parseInt(hex, 16)) as [number, number?];
          const code = letter.codePointAt(0) ?? 0;
          return code >= from && code <= (to ?? from);
        }),
      );

    expect(['č', 'ć', 'š', 'ž', 'đ', 'Č', 'Ć', 'Š', 'Ž', 'Đ'].every(covered)).toBe(true);
  });
});
