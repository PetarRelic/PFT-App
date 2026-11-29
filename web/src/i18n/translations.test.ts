import en from './locales/en.json';
import srLatn from './locales/sr-Latn.json';

type Messages = { [key: string]: string | Messages };

function flattenKeys(messages: Messages, prefix = ''): Map<string, string> {
  const entries = new Map<string, string>();
  for (const [key, value] of Object.entries(messages)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof value === 'string') {
      entries.set(path, value);
    } else {
      flattenKeys(value, path).forEach((text, nestedPath) => entries.set(nestedPath, text));
    }
  }
  return entries;
}

describe('SKL-06: translation keys match', () => {
  const english = flattenKeys(en);
  const serbian = flattenKeys(srLatn);

  it('SKL-06: every English key exists in Serbian', () => {
    expect([...serbian.keys()].sort()).toEqual([...english.keys()].sort());
  });

  it('SKL-06: no translation is empty', () => {
    const emptyKeys = [...english, ...serbian].filter(([, text]) => text.trim() === '').map(([key]) => key);
    expect(emptyKeys).toEqual([]);
  });
});
