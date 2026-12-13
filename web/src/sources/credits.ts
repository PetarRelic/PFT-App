/** SRC-2: the data and software the app credits, with licences and links. Texts are under sources.* in the translations. */
export interface Credit {
  /** The translation key under sources.data or sources.software. */
  key: string;
  name: string;
  url: string;
  licence: string;
}

export interface SoftwareCredit extends Credit {
  /** npm packages this credit covers (SRC-3). */
  packages: string[];
}

export const DATA_CREDITS: readonly Credit[] = [
  { key: 'usda', name: 'USDA FoodData Central', url: 'https://fdc.nal.usda.gov/', licence: 'CC0' },
  { key: 'off', name: 'Open Food Facts', url: 'https://world.openfoodfacts.org/', licence: 'ODbL' },
];

export const SOFTWARE_CREDITS: readonly SoftwareCredit[] = [
  { key: 'tesseract', name: 'Tesseract.js', url: 'https://github.com/naptha/tesseract.js', licence: 'Apache 2.0', packages: ['tesseract.js', 'tesseract.js-core'] },
  {
    key: 'tessdata',
    name: 'Tesseract language data',
    url: 'https://github.com/naptha/tessdata',
    licence: 'Apache 2.0 (data), MIT (package)',
    packages: ['@tesseract.js-data/srp_latn', '@tesseract.js-data/eng'],
  },
  { key: 'barcode', name: 'barcode-detector', url: 'https://github.com/Sec-ant/barcode-detector', licence: 'MIT', packages: ['barcode-detector'] },
  { key: 'zxing', name: 'zxing-wasm', url: 'https://github.com/Sec-ant/zxing-wasm', licence: 'MIT', packages: ['zxing-wasm'] },
];
