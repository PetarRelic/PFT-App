// @vitest-environment node
import { READ_WIDTH, toGrey, upscaledSize } from './labelImage';

describe('SCN-2: the photo is prepared for reading', () => {
  it('SCN-2: is enlarged or shrunk to 2000 px wide, keeping its shape', () => {
    expect(READ_WIDTH).toBe(2000);
    expect(upscaledSize(500, 300)).toEqual({ width: 2000, height: 1200 });
    expect(upscaledSize(4000, 1000)).toEqual({ width: 2000, height: 500 });
  });

  it('SCN-2: is turned grey, keeping the alpha', () => {
    const pixels = new Uint8ClampedArray([255, 0, 0, 255, 10, 200, 30, 128]);

    toGrey(pixels);

    expect([...pixels]).toEqual([76, 76, 76, 255, 124, 124, 124, 128]);
  });
});
