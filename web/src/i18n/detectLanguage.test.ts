import { detectLanguage } from './detectLanguage';

describe('SKL-07: default language follows the browser', () => {
  it.each([['sr'], ['sr-RS'], ['sr-Latn'], ['sr-Cyrl'], ['SR-rs']])(
    'SKL-07: starts in Serbian (Latin) when the browser prefers %s',
    (browserLanguage) => {
      expect(detectLanguage([browserLanguage, 'en-US'])).toBe('sr-Latn');
    },
  );

  it('SKL-07: starts in English when the browser prefers English', () => {
    expect(detectLanguage(['en-GB', 'sr-RS'])).toBe('en');
  });

  it('SKL-07: starts in English for any other language', () => {
    expect(detectLanguage(['de-DE'])).toBe('en');
  });

  it('SKL-07: starts in English when the browser gives no languages', () => {
    expect(detectLanguage([])).toBe('en');
  });

  it('SKL-07: does not mistake other languages that start with "sr" for Serbian', () => {
    expect(detectLanguage(['srn'])).toBe('en');
  });
});
