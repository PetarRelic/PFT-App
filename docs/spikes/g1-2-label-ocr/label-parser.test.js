// G1-2 spike: tests for the draft label parser (rules SCN-4 in the v1.1 plan).
// Run with: node --test label-parser.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const { parseLabel } = require('./label-parser.js');

test('Serbian table with a per-100 g and a per-portion column takes the 100 g column', () => {
  const text = [
    'Nutritivna vrednost   na 100 g   po porciji (60 g)',
    'Energetska vrednost   1046 kJ / 250 kcal   628 kJ / 150 kcal',
    'Masti   6,5 g   3,9 g',
    'od kojih zasićene masne kiseline   1,2 g   0,7 g',
    'Ugljeni hidrati   30 g   18 g',
    'od kojih šećeri   2,1 g   1,3 g',
    'Vlakna   9,0 g   5,4 g',
    'Proteini   20 g   12 g',
    'So   1,1 g   0,66 g',
  ].join('\n');

  const result = parseLabel(text);

  assert.deepEqual(result.values, {
    energyKcal: 250, fat: 6.5, saturates: 1.2, carbs: 30, sugars: 2.1, fibre: 9, protein: 20, salt: 1.1,
  });
  assert.equal(result.foundCount, 8);
});

test('English table with the portion column first still takes the 100 g column', () => {
  const text = [
    'Typical values   Per serving (30 g)   Per 100 g',
    'Energy   502 kJ / 120 kcal   1674 kJ / 400 kcal',
    'Fat   3.0 g   10 g',
    'of which saturates   0.6 g   2.0 g',
    'Carbohydrate   18 g   60 g',
    'of which sugars   6.0 g   20 g',
    'Protein   3.3 g   11 g',
    'Salt   0.15 g   0.5 g',
  ].join('\n');

  const result = parseLabel(text);

  assert.equal(result.values.energyKcal, 400);
  assert.equal(result.values.fat, 10);
  assert.equal(result.values.carbs, 60);
  assert.equal(result.values.sugars, 20);
  assert.equal(result.values.protein, 11);
  assert.equal(result.values.salt, 0.5);
});

test('energy given only in kJ is converted to kcal and rounded', () => {
  const result = parseLabel('Energija 1046 kJ\nProteini 20 g');

  assert.equal(result.values.energyKcal, 250);
});

test('energy in kcal on its own line below the kJ line is found', () => {
  const result = parseLabel('Energetska vrednost 1046 kJ\n250 kcal\nMasti 6 g');

  assert.equal(result.values.energyKcal, 250);
});

test('"<0,5" reads as 0', () => {
  const result = parseLabel('So <0,5 g\nMasti < 0.5 g');

  assert.equal(result.values.salt, 0);
  assert.equal(result.values.fat, 0);
});

test('"of which" rows never fill the main row', () => {
  const result = parseLabel('od kojih šećeri 4 g\nod kojih zasićene masne kiseline 1 g');

  assert.equal(result.values.sugars, 4);
  assert.equal(result.values.saturates, 1);
  assert.equal(result.found.carbs, false);
  assert.equal(result.found.fat, false);
});

test('a field that is missing is marked not found and left empty', () => {
  const result = parseLabel('Proteini 20 g');

  assert.equal(result.found.fibre, false);
  assert.equal(result.values.fibre, null);
  assert.equal(result.foundCount, 1);
});

test('Serbian Cyrillic field words are read', () => {
  const text = 'Енергетска вредност 1046 kJ / 250 kcal\nМасти 6,5 g\nУгљени хидрати 30 g\nПротеини 20 g\nСо 1,1 g';

  const result = parseLabel(text);

  assert.equal(result.values.energyKcal, 250);
  assert.equal(result.values.fat, 6.5);
  assert.equal(result.values.carbs, 30);
  assert.equal(result.values.protein, 20);
  assert.equal(result.values.salt, 1.1);
});

test('a value printed on the line after its field word is used', () => {
  const result = parseLabel('Proteini\n20 g\nMasti\n6 g');

  assert.equal(result.values.protein, 20);
  assert.equal(result.values.fat, 6);
});

test('percentages of the reference intake are ignored', () => {
  const result = parseLabel('Proteini 20 g 40%');

  assert.equal(result.values.protein, 20);
});

test('"belančevine" is read as protein', () => {
  const result = parseLabel('Belančevine 12,5 g');

  assert.equal(result.values.protein, 12.5);
});
