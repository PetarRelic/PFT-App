import { createWorker, OEM, type Worker } from 'tesseract.js';
import { LABEL_LANGUAGES, SCANNER_PATHS, scannerUrl } from './scannerFiles';

/** SCN-2: reads the text of a prepared label photo on the phone. The photo never leaves it. */
export interface LabelReader {
  read(image: HTMLCanvasElement): Promise<string>;
  close(): Promise<void>;
}

/**
 * SCN-2: Tesseract.js in a Web Worker with the Serbian Latin and English data, all served by our own site.
 * The first start downloads about 10 MB; Tesseract keeps the language data in the browser for the next time.
 */
export async function createLabelReader(origin: string = window.location.origin): Promise<LabelReader> {
  const worker: Worker = await createWorker([...LABEL_LANGUAGES], OEM.LSTM_ONLY, {
    workerPath: scannerUrl(SCANNER_PATHS.worker, origin),
    corePath: scannerUrl(SCANNER_PATHS.core, origin),
    langPath: scannerUrl(SCANNER_PATHS.languages, origin),
    gzip: true,
  });
  return {
    read: async (image) => (await worker.recognize(image)).data.text,
    close: async () => {
      await worker.terminate();
    },
  };
}
