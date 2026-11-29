// @vitest-environment node
import { readFileSync } from 'node:fs';
import tokens from '../../../design/tokens.json';

const themeCss = readFileSync(new URL('./theme.css', import.meta.url), 'utf8');

function cssBlock(selector: string): string {
  const start = themeCss.indexOf(`${selector} {`);
  if (start < 0) {
    throw new Error(`theme.css has no "${selector}" block`);
  }
  return themeCss.slice(start, themeCss.indexOf('}', start));
}

function colorVariables(block: string): Record<string, string> {
  const variables: Record<string, string> = {};
  for (const [, name, value] of block.matchAll(/--color-([\w-]+):\s*([^;]+);/g)) {
    variables[name as string] = (value as string).trim().toUpperCase();
  }
  return variables;
}

describe('SKL-11: design tokens drive the styles', () => {
  it.each([
    ['light', '@theme'],
    ['dark', ':root[data-theme="dark"]'],
  ] as const)('SKL-11: every %s colour token is a CSS variable with the same value', (theme, selector) => {
    const expected = Object.fromEntries(
      Object.entries(tokens.color[theme]).map(([name, value]) => [name, value.toUpperCase()]),
    );

    expect(colorVariables(cssBlock(selector))).toEqual(expected);
  });
});
