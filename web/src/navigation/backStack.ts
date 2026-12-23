export interface BackStack {
  /** Adds an open thing (a sheet, a sub-page, a tab); Back calls onBack to close it. Returns how to take it out. */
  add: (onBack: () => void) => () => void;
  /** Stops listening to the browser. */
  stop: () => void;
}

interface Layer {
  onBack: () => void;
}

/** The number of open things a history entry stands for; the entry of Today itself has none. */
function depthOf(state: unknown): number {
  const depth = (state as { pftBack?: unknown } | null)?.pftBack;
  return typeof depth === 'number' ? depth : 0;
}

/**
 * ORG-6a: the phone's Back, the browser's Back and the iPhone swipe close what was opened last. The browser's history
 * holds one entry for each open thing. An entry is added when a thing opens and taken out when it is closed with its
 * own button, so Back never does nothing and leaves the app from Today.
 */
export function createBackStack(browser: Window): BackStack {
  const { history } = browser;
  let layers: Layer[] = [];
  let depth = depthOf(history.state);
  /** Set while the browser goes back on our own request, which closes nothing. */
  let travelling = false;

  /** Waits for the screens to finish changing, so a sheet that opens another screen counts as one step. */
  function settleSoon() {
    setTimeout(settle, 0);
  }

  function settle() {
    if (travelling) {
      return;
    }
    if (layers.length < depth) {
      travelling = true;
      history.go(layers.length - depth);
      return;
    }
    while (depth < layers.length) {
      depth += 1;
      history.pushState({ pftBack: depth }, '');
    }
  }

  /** Counts from the thing opened last, as a quick Back can come before the history has an entry for it. */
  function closeLast(count: number) {
    if (count > 0) {
      layers
        .slice(-count)
        .reverse()
        .forEach((layer) => layer.onBack());
    }
  }

  function onPopState(event: PopStateEvent) {
    const reached = depthOf(event.state);
    const stepsBack = travelling ? 0 : depth - reached;
    travelling = false;
    depth = reached;
    closeLast(Math.min(stepsBack, layers.length - reached));
    settleSoon();
  }

  browser.addEventListener('popstate', onPopState);
  settleSoon();
  return {
    add(onBack) {
      const layer = { onBack };
      layers = [...layers, layer];
      settleSoon();
      return () => {
        layers = layers.filter((other) => other !== layer);
        settleSoon();
      };
    },
    stop: () => browser.removeEventListener('popstate', onPopState),
  };
}
