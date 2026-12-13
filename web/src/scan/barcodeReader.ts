import { SCANNER_PATHS, scannerUrl } from './scannerFiles';

/** BAR-1: the barcodes food packs carry. */
const FORMATS = ['ean_13', 'ean_8', 'upc_a'];

export type BarcodeSource = HTMLVideoElement | HTMLCanvasElement | ImageBitmap;

/** BAR-1: reads a barcode from a camera frame on the phone. */
export interface BarcodeReader {
  read(source: BarcodeSource): Promise<string | undefined>;
}

interface Detector {
  detect(source: BarcodeSource): Promise<{ rawValue: string }[]>;
}

interface DetectorClass {
  new (options: { formats: string[] }): Detector;
  getSupportedFormats(): Promise<string[]>;
}

/** BAR-1: the browser's own BarcodeDetector where it reads EAN-13, otherwise ZXing in WebAssembly from our site. */
export async function createBarcodeReader(origin: string = window.location.origin): Promise<BarcodeReader> {
  const Detector = (await nativeDetector()) ?? (await zxingDetector(origin));
  const detector = new Detector({ formats: FORMATS });
  return { read: async (source) => (await detector.detect(source))[0]?.rawValue };
}

async function nativeDetector(): Promise<DetectorClass | undefined> {
  const native = (globalThis as { BarcodeDetector?: DetectorClass }).BarcodeDetector;
  if (!native) {
    return undefined;
  }
  const formats: string[] = await native.getSupportedFormats().catch(() => []);
  return formats.includes('ean_13') ? native : undefined;
}

async function zxingDetector(origin: string): Promise<DetectorClass> {
  const { BarcodeDetector, prepareZXingModule } = await import('barcode-detector/ponyfill');
  prepareZXingModule({
    overrides: {
      locateFile: (path: string, prefix: string) => (path.endsWith('.wasm') ? scannerUrl(SCANNER_PATHS.zxingReader, origin) : prefix + path),
    },
  });
  return BarcodeDetector as unknown as DetectorClass;
}
