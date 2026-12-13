/**
 * SCN-2, BAR-1: the reader files our site serves under /scan/ (no outside CDN). The build copies them from
 * node_modules (vite/scannerFilesPlugin.ts); the Sources page credits every package named here (SRC-3).
 */
export const SCANNER_FOLDER = 'scan';

export interface ScannerFile {
  /** The npm package the file comes from. */
  package: string;
  /** Path inside node_modules. */
  from: string;
  /** Path under /scan/. */
  to: string;
}

const TESSERACT_CORES = ['tesseract-core-lstm.wasm.js', 'tesseract-core-simd-lstm.wasm.js', 'tesseract-core-relaxedsimd-lstm.wasm.js'];
export const LABEL_LANGUAGES = ['srp_latn', 'eng'] as const;
const LANGUAGE_FOLDER = 'lang';

export const SCANNER_FILES: readonly ScannerFile[] = [
  { package: 'tesseract.js', from: 'tesseract.js/dist/worker.min.js', to: 'worker.min.js' },
  ...TESSERACT_CORES.map((file) => ({ package: 'tesseract.js-core', from: `tesseract.js-core/${file}`, to: file })),
  ...LABEL_LANGUAGES.map((language) => ({
    package: `@tesseract.js-data/${language}`,
    from: `@tesseract.js-data/${language}/4.0.0_best_int/${language}.traineddata.gz`,
    to: `${LANGUAGE_FOLDER}/${language}.traineddata.gz`,
  })),
  { package: 'zxing-wasm', from: 'zxing-wasm/reader/zxing_reader.wasm', to: 'zxing_reader.wasm' },
];

/** The packages bundled into the app's own scanning code, besides the files above. */
export const BUNDLED_SCANNER_PACKAGES = ['tesseract.js', 'barcode-detector'] as const;

/** A full address on this site; Tesseract's worker starts from a blob, where a path alone would not resolve. */
export function scannerUrl(path: string, origin: string): string {
  return `${origin}/${SCANNER_FOLDER}/${path}`;
}

export const SCANNER_PATHS = {
  worker: 'worker.min.js',
  core: '',
  languages: LANGUAGE_FOLDER,
  zxingReader: 'zxing_reader.wasm',
} as const;
