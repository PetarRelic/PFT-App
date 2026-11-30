import { act, renderHook, waitFor } from '@testing-library/react';
import { useLoaded } from './useLoaded';

describe('useLoaded', () => {
  afterEach(() => vi.useRealTimers());

  it('HOME-01i: is loading, then ready with the value', async () => {
    const { result } = renderHook(() => useLoaded(async () => 42, []));

    expect(result.current.state).toEqual({ status: 'loading', slow: false });
    await waitFor(() => expect(result.current.state).toEqual({ status: 'ready', value: 42 }));
  });

  it('HOME-01i: a failed load can be tried again', async () => {
    const load = vi.fn().mockRejectedValueOnce(new Error('down')).mockResolvedValueOnce('back');
    const { result } = renderHook(() => useLoaded(load, []));

    await waitFor(() => expect(result.current.state).toEqual({ status: 'failed' }));
    act(() => result.current.retry());

    await waitFor(() => expect(result.current.state).toEqual({ status: 'ready', value: 'back' }));
  });

  it('PERF-7: a load that takes over 3 seconds is marked slow', async () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useLoaded(() => new Promise<never>(() => undefined), []));

    act(() => vi.advanceTimersByTime(2999));
    expect(result.current.state).toEqual({ status: 'loading', slow: false });
    act(() => vi.advanceTimersByTime(1));
    expect(result.current.state).toEqual({ status: 'loading', slow: true });
  });

  it('HOME-01i: a reload keeps the old value until the new one arrives', async () => {
    let value = 1;
    const { result, rerender } = renderHook(({ key }) => useLoaded(async () => value, [key]), { initialProps: { key: 0 } });
    await waitFor(() => expect(result.current.state).toEqual({ status: 'ready', value: 1 }));

    value = 2;
    rerender({ key: 1 });

    expect(result.current.state).toEqual({ status: 'ready', value: 1 });
    await waitFor(() => expect(result.current.state).toEqual({ status: 'ready', value: 2 }));
  });
});
