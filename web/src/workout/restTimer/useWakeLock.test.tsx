import { act, renderHook, waitFor } from '@testing-library/react';
import { useWakeLock } from './useWakeLock';

function fakeWakeLock(refuse = false) {
  const sentinels: { release: ReturnType<typeof vi.fn>; released: boolean }[] = [];
  const request = vi.fn(async () => {
    if (refuse) throw new DOMException('Not allowed', 'NotAllowedError');
    const sentinel = { released: false, release: vi.fn(async () => undefined), addEventListener: vi.fn() };
    sentinels.push(sentinel);
    return sentinel;
  });
  Object.defineProperty(navigator, 'wakeLock', { value: { request }, configurable: true });
  return { request, sentinels };
}

describe('TMR-5: the screen stays on while a workout is open', () => {
  afterEach(() => Object.defineProperty(navigator, 'wakeLock', { value: undefined, configurable: true }));

  it('TMR-5: asks for a screen wake lock and releases it when the workout closes', async () => {
    const { request, sentinels } = fakeWakeLock();

    const { result, unmount } = renderHook(() => useWakeLock(true));

    await waitFor(() => expect(result.current).toBe(true));
    expect(request).toHaveBeenCalledWith('screen');
    unmount();
    expect(sentinels[0]?.release).toHaveBeenCalled();
  });

  it('TMR-5: asks again when the app comes back to the front', async () => {
    const { request } = fakeWakeLock();
    renderHook(() => useWakeLock(true));
    await waitFor(() => expect(request).toHaveBeenCalledTimes(1));

    await act(async () => {
      document.dispatchEvent(new Event('visibilitychange'));
    });

    expect(request).toHaveBeenCalledTimes(2);
  });

  it('TMR-5: with the setting off, or when the browser refuses or has no wake lock, nothing is shown', async () => {
    const { request } = fakeWakeLock(true);
    const refused = renderHook(() => useWakeLock(true));
    await waitFor(() => expect(request).toHaveBeenCalled());
    expect(refused.result.current).toBe(false);

    const off = renderHook(() => useWakeLock(false));
    expect(off.result.current).toBe(false);

    Object.defineProperty(navigator, 'wakeLock', { value: undefined, configurable: true });
    expect(renderHook(() => useWakeLock(true)).result.current).toBe(false);
  });
});
