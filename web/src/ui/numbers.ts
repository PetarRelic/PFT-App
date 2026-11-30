/** ONB-4: users type 82,5 or 82.5; numbers are shown in the chosen language's format. */
export function parseDecimal(text: string): number | undefined {
  const normalised = text.trim().replace(',', '.');
  if (normalised === '' || !/^\d+(\.\d+)?$/.test(normalised)) {
    return undefined;
  }
  return Number(normalised);
}

export function formatNumber(value: number, language: string, maximumFractionDigits = 1): string {
  return new Intl.NumberFormat(language, { maximumFractionDigits }).format(value);
}

/** Text for an input field: the language's decimal mark, no thousands grouping. */
export function toInputText(value: number | undefined, language: string, maximumFractionDigits = 1): string {
  return value === undefined ? '' : new Intl.NumberFormat(language, { useGrouping: false, maximumFractionDigits }).format(value);
}

export function formatDate(isoDate: string, language: string): string {
  const [year, month, day] = isoDate.split('-').map(Number);
  return new Intl.DateTimeFormat(language, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(
    new Date(Date.UTC(year ?? 1970, (month ?? 1) - 1, day ?? 1)),
  );
}
