import type { BarcodeReader } from './barcodeReader';
import type { CropBox } from './crop';
import type { LabelReader } from './labelReader';
import { preparedLabel } from './labelImage';

/** What the Scan screen needs from the phone: camera, barcode reader, label reader. Tests pass fakes. */
export interface ScanTools {
  openCamera(): Promise<MediaStream>;
  barcodeReader(): Promise<BarcodeReader>;
  /** SCN-2: reads the text in the box of the photo on the phone; onReading runs once the reader is ready. */
  readLabel(photo: Blob, box: CropBox, onReading: () => void): Promise<string>;
  photoUrl(photo: Blob): string;
  /** Frees the memory of a photo shown with photoUrl. */
  forgetPhoto(url: string): void;
}

/** BAR-1: the back camera, wide enough for a barcode at arm's length. */
const CAMERA: MediaStreamConstraints = { audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 } } };

let labelReader: Promise<LabelReader> | undefined;

/** SCN-2: one reader for the session; the reader files load only when the first label is read. */
function sharedLabelReader(): Promise<LabelReader> {
  labelReader ??= import('./labelReader').then(({ createLabelReader }) => createLabelReader()).catch((error: unknown) => {
    labelReader = undefined;
    throw error;
  });
  return labelReader;
}

export const phoneScanTools: ScanTools = {
  openCamera: () => navigator.mediaDevices.getUserMedia(CAMERA),
  barcodeReader: () => import('./barcodeReader').then(({ createBarcodeReader }) => createBarcodeReader()),
  readLabel: async (photo, box, onReading) => {
    const [reader, image] = await Promise.all([sharedLabelReader(), createImageBitmap(photo)]);
    onReading();
    try {
      return await reader.read(preparedLabel(image, box));
    } finally {
      image.close();
    }
  },
  photoUrl: (photo) => URL.createObjectURL(photo),
  forgetPhoto: (url) => URL.revokeObjectURL(url),
};
