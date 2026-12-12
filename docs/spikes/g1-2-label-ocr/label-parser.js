// G1-2 spike: draft label parser following rule SCN-4 of the v1.1 plan.
// Throwaway code: M12 rewrites it in Java as the domain LabelParser.
(function (root) {
  'use strict';

  const KJ_PER_KCAL = 4.184;
  const FIELDS = ['energyKcal', 'fat', 'saturates', 'carbs', 'sugars', 'fibre', 'protein', 'salt'];

  // Checked in this order, so "of which" rows are claimed before their main rows.
  const FIELD_PATTERNS = [
    ['saturates', /zasi[cćč]en|saturat|засићен/i],
    ['sugars', /[šs]e[ćc]er|sugar|шећер/i],
    ['energyKcal', /energ|енерг/i],
    ['fat', /\bmast|\bfat\b|масти/i],
    ['carbs', /ugljen|ugljik|carbohydrat|угљен/i],
    ['fibre', /vlakn|fib(re|er)|влакн/i],
    ['protein', /prote|belan[čc]evin|протеин|беланчевин/i],
    ['salt', /^[^\p{L}\d]*(so|sol|со)(?!\p{L})|salt/iu],
  ];

  const NUMBER = /(<\s*)?(\d+(?:[.,]\d+)?)\s*(kcal|kj|g|mg|ml|%)?/gi;
  const HUNDRED_HEADING = /100\s*(g|ml)/i;
  const PORTION_HEADING = /porcij|portion|serving|obrok|порциј/i;

  function parseLabel(text) {
    const lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
    const column = hundredGramColumn(lines);
    const values = Object.fromEntries(FIELDS.map((field) => [field, null]));

    lines.forEach((line, index) => {
      const field = fieldOf(line);
      if (!field || values[field] !== null) return;
      values[field] = field === 'energyKcal'
        ? energyFrom(lines, index, column)
        : massFrom(lines, index, column);
    });

    const found = Object.fromEntries(FIELDS.map((field) => [field, values[field] !== null]));
    const foundCount = Object.values(found).filter(Boolean).length;
    return { values, found, foundCount };
  }

  function fieldOf(line) {
    const match = FIELD_PATTERNS.find(([, pattern]) => pattern.test(line));
    return match ? match[0] : null;
  }

  function hundredGramColumn(lines) {
    const heading = lines.find((line) => HUNDRED_HEADING.test(line) && PORTION_HEADING.test(line));
    if (!heading) return 0;
    return heading.search(HUNDRED_HEADING) < heading.search(PORTION_HEADING) ? 0 : 1;
  }

  function numbersIn(line) {
    return [...line.matchAll(NUMBER)].map((match) => ({
      value: match[1] ? 0 : Number(match[2].replace(',', '.')),
      unit: (match[3] || '').toLowerCase(),
    }));
  }

  function valueLinesFrom(lines, index) {
    const own = [lines[index]];
    const next = lines[index + 1];
    return next !== undefined && !fieldOf(next) ? own.concat(next) : own;
  }

  function massFrom(lines, index, column) {
    const candidates = valueLinesFrom(lines, index)
      .flatMap(numbersIn)
      .filter((number) => number.unit !== '%' && number.unit !== 'kcal' && number.unit !== 'kj');
    const picked = candidates[column] || candidates[0];
    return picked ? picked.value : null;
  }

  function energyFrom(lines, index, column) {
    const numbers = valueLinesFrom(lines, index).flatMap(numbersIn);
    const kcal = numbers.filter((number) => number.unit === 'kcal');
    if (kcal.length) return (kcal[column] || kcal[0]).value;
    const kj = numbers.filter((number) => number.unit === 'kj');
    if (kj.length) return Math.round((kj[column] || kj[0]).value / KJ_PER_KCAL);
    return null;
  }

  const api = { parseLabel, FIELDS };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.LabelParser = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
