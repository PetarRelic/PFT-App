import { cropInPixels, type CropBox } from './crop';

/** SCN-2: the width the G1-2 spike found reads small labels well. */
export const READ_WIDTH = 2000;

/** ITU-R BT.601 luma weights. */
const LUMA = { red: 0.299, green: 0.587, blue: 0.114 } as const;
const CHANNELS = 4;

export function upscaledSize(width: number, height: number): { width: number; height: number } {
  return { width: READ_WIDTH, height: Math.round((height * READ_WIDTH) / width) };
}

/** SCN-2: turns RGBA pixels grey in place. */
export function toGrey(pixels: Uint8ClampedArray): void {
  for (let index = 0; index < pixels.length; index += CHANNELS) {
    const grey = Math.round(LUMA.red * (pixels[index] ?? 0) + LUMA.green * (pixels[index + 1] ?? 0) + LUMA.blue * (pixels[index + 2] ?? 0));
    pixels[index] = grey;
    pixels[index + 1] = grey;
    pixels[index + 2] = grey;
  }
}

/** SCN-1, SCN-2: the part of the photo in the box, grey and 2000 px wide, ready for the reader. */
export function preparedLabel(photo: CanvasImageSource & { width: number; height: number }, box: CropBox): HTMLCanvasElement {
  const area = cropInPixels(box, photo.width, photo.height);
  const size = upscaledSize(area.width, area.height);
  const canvas = document.createElement('canvas');
  canvas.width = size.width;
  canvas.height = size.height;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) {
    throw new Error('No 2D canvas on this browser');
  }
  context.imageSmoothingQuality = 'high';
  context.drawImage(photo, area.x, area.y, area.width, area.height, 0, 0, size.width, size.height);
  const image = context.getImageData(0, 0, size.width, size.height);
  toGrey(image.data);
  context.putImageData(image, 0, 0);
  return canvas;
}
