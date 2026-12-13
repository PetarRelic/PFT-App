// @vitest-environment node
import { cropInPixels, DEFAULT_CROP, moveCorner } from './crop';

describe('SCN-1: the crop box', () => {
  it('SCN-1: starts on the middle 80% of the photo', () => {
    expect(DEFAULT_CROP).toEqual({ left: 0.1, top: 0.1, right: 0.9, bottom: 0.9 });
  });

  it('SCN-1: dragging a corner moves only its two sides', () => {
    expect(moveCorner(DEFAULT_CROP, 'topLeft', { x: 0.2, y: 0.3 })).toEqual({ left: 0.2, top: 0.3, right: 0.9, bottom: 0.9 });
    expect(moveCorner(DEFAULT_CROP, 'bottomRight', { x: 0.5, y: 0.6 })).toEqual({ left: 0.1, top: 0.1, right: 0.5, bottom: 0.6 });
  });

  it('SCN-1: a corner stays inside the photo and the box keeps a smallest size', () => {
    expect(moveCorner(DEFAULT_CROP, 'topRight', { x: 1.4, y: -0.2 })).toEqual({ left: 0.1, top: 0, right: 1, bottom: 0.9 });
    expect(moveCorner(DEFAULT_CROP, 'bottomLeft', { x: 0.95, y: 0.05 })).toEqual({ left: 0.8, top: 0.1, right: 0.9, bottom: 0.2 });
  });

  it('SCN-1: the box in the photo pixels', () => {
    expect(cropInPixels(DEFAULT_CROP, 1000, 500)).toEqual({ x: 100, y: 50, width: 800, height: 400 });
  });
});
