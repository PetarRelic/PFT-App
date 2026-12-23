import type { SystemDark } from '../theme/theme';

/** The phone's dark mode as a test sets it. */
export function fakeSystemDark(matches = false): SystemDark & { turn: (dark: boolean) => void } {
  const listeners = new Set<() => void>();
  return {
    matches,
    addEventListener: (_type, listener) => void listeners.add(listener),
    removeEventListener: (_type, listener) => void listeners.delete(listener),
    turn(dark) {
      (this as { matches: boolean }).matches = dark;
      listeners.forEach((listener) => listener());
    },
  };
}
