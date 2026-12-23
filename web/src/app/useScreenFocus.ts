import { useEffect, useRef } from 'react';

/** A11Y-4: after a change of screen, focus goes to the new screen's title, so screen readers start there. */
export function useScreenFocus(screen: string) {
  const ref = useRef<HTMLDivElement>(null);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return undefined;
    }
    return ref.current ? whenTitleShows(ref.current, focusTitle) : undefined;
  }, [screen]);
  return ref;
}

function focusTitle(title: HTMLHeadingElement) {
  title.tabIndex = -1;
  title.focus({ preventScroll: false });
}

/** PERF-4: a screen opened for the first time loads before its title shows, so this waits for it. */
function whenTitleShows(screen: HTMLElement, act: (title: HTMLHeadingElement) => void): () => void {
  const title = screen.querySelector('h1');
  if (title) {
    act(title);
    return () => undefined;
  }
  const observer = new MutationObserver(() => {
    const shown = screen.querySelector('h1');
    if (shown) {
      observer.disconnect();
      act(shown);
    }
  });
  observer.observe(screen, { childList: true, subtree: true });
  return () => observer.disconnect();
}
