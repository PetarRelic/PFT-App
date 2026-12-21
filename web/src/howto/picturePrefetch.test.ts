import { prefetchPictures } from './picturePrefetch';

describe('MED-5: pictures of an opened workout are loaded in the background', () => {
  it('MED-5: loads every picture of the exercises once, and nothing for exercises without pictures', () => {
    const load = vi.fn<(url: string) => Promise<Response>>(async () => new Response());

    prefetchPictures(['barbell-bench-press', 'goblet-squat', 'barbell-bench-press', 'own:sled'], { online: true, load });

    expect(load.mock.calls.map(([url]) => url)).toEqual(['/exercise-media/barbell-bench-press-1.webp', '/exercise-media/barbell-bench-press-2.webp']);
  });

  it('MED-5: offline, nothing is loaded', () => {
    const load = vi.fn<(url: string) => Promise<Response>>(async () => new Response());

    prefetchPictures(['barbell-bench-press'], { online: false, load });

    expect(load).not.toHaveBeenCalled();
  });

  it('MED-5: a failed load is ignored', async () => {
    const load = vi.fn(async () => {
      throw new TypeError('offline');
    });

    expect(() => prefetchPictures(['barbell-bench-press'], { online: true, load })).not.toThrow();
    await Promise.resolve();
  });
});
