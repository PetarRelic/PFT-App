/** SCN-1: the part of the photo that holds the nutrition table, as fractions of its width and height. */
export interface CropBox {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export type Corner = 'topLeft' | 'topRight' | 'bottomLeft' | 'bottomRight';

export interface Point {
  x: number;
  y: number;
}

export const DEFAULT_CROP: CropBox = { left: 0.1, top: 0.1, right: 0.9, bottom: 0.9 };

/** The box is never smaller than this part of the photo, so a corner can still be grabbed. */
const MIN_SIZE = 0.1;

/** SCN-1: drags one corner to a point; the opposite sides stay where they are. */
export function moveCorner(box: CropBox, corner: Corner, point: Point): CropBox {
  const x = clamp(point.x);
  const y = clamp(point.y);
  const moved = { ...box };
  if (corner === 'topLeft' || corner === 'bottomLeft') {
    moved.left = Math.min(x, box.right - MIN_SIZE);
  } else {
    moved.right = Math.max(x, box.left + MIN_SIZE);
  }
  if (corner === 'topLeft' || corner === 'topRight') {
    moved.top = Math.min(y, box.bottom - MIN_SIZE);
  } else {
    moved.bottom = Math.max(y, box.top + MIN_SIZE);
  }
  return roundBox(moved);
}

export function cropInPixels(box: CropBox, width: number, height: number): { x: number; y: number; width: number; height: number } {
  const x = Math.round(box.left * width);
  const y = Math.round(box.top * height);
  return { x, y, width: Math.round(box.right * width) - x, height: Math.round(box.bottom * height) - y };
}

function clamp(value: number): number {
  return Math.min(1, Math.max(0, value));
}

/** Keeps the fractions free of floating point dust such as 0.30000000000000004. */
function roundBox(box: CropBox): CropBox {
  const round = (value: number) => Math.round(value * 10000) / 10000;
  return { left: round(box.left), top: round(box.top), right: round(box.right), bottom: round(box.bottom) };
}
