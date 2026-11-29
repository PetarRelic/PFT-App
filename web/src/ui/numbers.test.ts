import { formatDate, formatNumber, parseDecimal, toInputText } from './numbers';

describe('numbers', () => {
  it('ONB-4: reads a decimal comma and a decimal point', () => {
    expect(parseDecimal('82,5')).toBe(82.5);
    expect(parseDecimal(' 82.5 ')).toBe(82.5);
    expect(parseDecimal('180')).toBe(180);
  });

  it('ONB-4: anything that is not a plain number is no number', () => {
    expect(parseDecimal('')).toBeUndefined();
    expect(parseDecimal('82,5,1')).toBeUndefined();
    expect(parseDecimal('-3')).toBeUndefined();
    expect(parseDecimal('abc')).toBeUndefined();
  });

  it('ONB-4: shows 1.234,5 in Serbian and 1,234.5 in English', () => {
    expect(formatNumber(1234.5, 'sr-Latn')).toBe('1.234,5');
    expect(formatNumber(1234.5, 'en')).toBe('1,234.5');
  });

  it('ONB-4: input text uses the decimal mark without grouping', () => {
    expect(toInputText(1234.5, 'sr-Latn')).toBe('1234,5');
    expect(toInputText(undefined, 'en')).toBe('');
  });

  it('ONB-4: dates are written out in the chosen language', () => {
    expect(formatDate('2027-03-16', 'en')).toBe('March 16, 2027');
    expect(formatDate('2027-03-16', 'sr-Latn')).toBe('16. mart 2027.');
  });
});
