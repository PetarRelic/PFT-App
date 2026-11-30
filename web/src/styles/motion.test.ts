// @vitest-environment node
import { readFileSync } from 'node:fs';
import tokens from '../../../design/tokens.json';

const css = readFileSync(new URL('./theme.css', import.meta.url), 'utf8');

function blockAfter(marker: string): string {
  const start = css.indexOf(marker);
  if (start < 0) throw new Error(`theme.css has no "${marker}"`);
  let depth = 0;
  for (let index = css.indexOf('{', start); index < css.length; index++) {
    if (css[index] === '{') depth++;
    if (css[index] === '}' && --depth === 0) return css.slice(start, index + 1);
  }
  throw new Error(`"${marker}" is not closed`);
}

describe('MOT: motion', () => {
  it('MOT-1: every motion token is a CSS variable with the same value', () => {
    for (const [name, value] of Object.entries(tokens.motion)) {
      expect(css).toContain(`--motion-${name}: ${value};`);
    }
  });

  it('MOT-3: reduced motion turns every animation and transition off', () => {
    const reduced = blockAfter('@media (prefers-reduced-motion: reduce)');

    expect(reduced).toMatch(/animation:\s*none !important/);
    expect(reduced).toMatch(/transition:\s*none !important/);
    expect(reduced).toMatch(/\.motion-press:active\s*{\s*transform:\s*none/);
  });

  it('MOT-4: keyframes only move transform, opacity or the ring stroke, never layout', () => {
    const properties = [...css.matchAll(/@keyframes[^{]+{([\s\S]*?})\s*}/g)]
      .flatMap((match) => [...(match[1] ?? '').matchAll(/([\w-]+)\s*:/g)].map((property) => property[1]));

    expect(properties.length).toBeGreaterThan(0);
    expect(new Set(properties)).toEqual(new Set(['opacity', 'transform', 'stroke-dasharray']));
  });

  it('MOT-4: transitions only change transform, opacity, colours or the ring stroke', () => {
    const transitions = [...css.matchAll(/transition-property:\s*([^;]+);/g)].flatMap((match) => (match[1] ?? '').split(',').map((part) => part.trim()));

    expect(transitions.length).toBeGreaterThan(0);
    transitions.forEach((property) => expect(['transform', 'opacity', 'stroke-dasharray', 'background-color', 'color']).toContain(property));
  });
});
