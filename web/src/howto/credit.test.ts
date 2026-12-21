import { creditParts, licenceUrl, sourceSite } from './credit';

describe('MED-4, MED-4a: credits', () => {
  it('MED-4: links each allowed licence to its text', () => {
    expect(licenceUrl('CC BY-SA 3.0')).toBe('https://creativecommons.org/licenses/by-sa/3.0/');
    expect(licenceUrl('CC BY 4.0')).toBe('https://creativecommons.org/licenses/by/4.0/');
    expect(licenceUrl('CC0')).toBe('https://creativecommons.org/publicdomain/zero/1.0/');
    expect(licenceUrl('OWN')).toBeUndefined();
  });

  it('MED-4a: names each author, licence and site once', () => {
    const picture = (author: string, licence: string, source: string) => ({ frame: 1, file: 'a.webp', author, licence, source, changes: 'resized' });

    expect(
      creditParts([
        picture('Everkinetic', 'CC BY-SA 3.0', 'https://wger.de/media/1.png'),
        picture('Everkinetic', 'CC BY-SA 4.0', 'https://github.com/everkinetic/data/blob/x/1.png'),
        picture('Everkinetic', 'CC BY-SA 3.0', 'https://www.wger.de/media/2.png'),
      ]),
    ).toEqual({ authors: 'Everkinetic', licences: 'CC BY-SA 3.0, CC BY-SA 4.0', sources: 'wger.de, github.com' });
    expect(sourceSite('not a link')).toBe('not a link');
  });
});
