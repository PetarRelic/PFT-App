// @vitest-environment node
import tokens from '../../../design/tokens.json';

type Theme = keyof typeof tokens.color;
type Token = keyof typeof tokens.color.light;

function luminance(hex: string): number {
  const channels = [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16) / 255);
  const [r, g, b] = channels.map((value) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4)) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(first: string, second: string): number {
  const [light, dark] = [luminance(first), luminance(second)].sort((a, b) => b - a) as [number, number];
  return (light + 0.05) / (dark + 0.05);
}

/** Text colours and the grounds they sit on in the app. */
const TEXT: [Token, Token][] = [
  ['ink', 'bg'],
  ['ink', 'surface'],
  ['ink', 'surface-2'],
  ['ink', 'tint'],
  ['muted', 'bg'],
  ['muted', 'surface'],
  ['muted', 'surface-2'],
  ['link', 'bg'],
  ['link', 'surface'],
  ['link', 'surface-2'],
  ['link', 'tint'],
  ['accent-ink', 'accent'],
  ['bg', 'ink'],
  ['good', 'surface'],
  ['good', 'bg'],
  ['protein', 'surface'],
  ['protein', 'bg'],
  ['fat', 'surface'],
  ['fat', 'bg'],
  ['carbs', 'surface'],
  ['carbs', 'bg'],
];

/** Non-text: the calories ring on its card, and focus rings next to every ground and the ink cards. */
const NON_TEXT: [Token, Token][] = [
  ['accent', 'surface'],
  ['link', 'surface'],
  ['focus', 'bg'],
  ['focus', 'surface'],
  ['focus', 'surface-2'],
  ['focus', 'ink'],
];

describe('A11Y-2: colour contrast of the design tokens', () => {
  const themes = Object.keys(tokens.color) as Theme[];

  it.each(themes.flatMap((theme) => TEXT.map(([text, ground]) => [theme, text, ground] as const)))(
    'A11Y-2: %s %s text on %s is at least 4.5:1',
    (theme, text, ground) => {
      expect(contrast(tokens.color[theme][text], tokens.color[theme][ground])).toBeGreaterThanOrEqual(4.5);
    },
  );

  it.each(themes.flatMap((theme) => NON_TEXT.map(([part, ground]) => [theme, part, ground] as const)))(
    'A11Y-2: %s %s next to %s is at least 3:1',
    (theme, part, ground) => {
      expect(contrast(tokens.color[theme][part], tokens.color[theme][ground])).toBeGreaterThanOrEqual(3);
    },
  );

  it('A11Y-2: the contrast formula matches WCAG for black on white', () => {
    expect(contrast('#000000', '#FFFFFF')).toBeCloseTo(21, 5);
  });
});
