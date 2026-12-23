import { createBackStack } from './backStack';

const depth = () => (window.history.state as { pftBack?: number } | null)?.pftBack ?? 0;
const settled = (expected: number) => vi.waitFor(() => expect(depth()).toBe(expected));

/** A layer that leaves the stack when Back closes it, as a screen does. */
function open(stack: ReturnType<typeof createBackStack>, name: string, closed: string[]) {
  const close = stack.add(() => {
    closed.push(name);
    close();
  });
  return close;
}

/** The browser is back at the entry of Today, at once. history.back() is too slow to come before the stack settles. */
function arriveAtTheFirstEntry() {
  window.history.replaceState(null, '');
  window.dispatchEvent(new PopStateEvent('popstate', { state: null }));
}

describe('ORG-6: Back goes one step back', () => {
  let stack: ReturnType<typeof createBackStack>;

  beforeEach(() => {
    stack = createBackStack(window);
  });
  afterEach(async () => {
    await settled(0);
    stack.stop();
  });

  it('ORG-6a: Back closes the last thing opened first, then the one under it', async () => {
    const closed: string[] = [];
    open(stack, 'sub-page', closed);
    await settled(1);
    open(stack, 'sheet', closed);
    await settled(2);

    window.history.back();
    await vi.waitFor(() => expect(closed).toEqual(['sheet']));
    window.history.back();

    await vi.waitFor(() => expect(closed).toEqual(['sheet', 'sub-page']));
  });

  it('ORG-6a: closing with its own button takes the step out of the history, so the next Back does not do nothing', async () => {
    const closed: string[] = [];
    open(stack, 'sub-page', closed);
    const closeSheet = open(stack, 'sheet', closed);
    await settled(2);

    closeSheet();
    await settled(1);
    expect(closed).toEqual([]);
    window.history.back();

    await vi.waitFor(() => expect(closed).toEqual(['sub-page']));
  });

  it('ORG-6a: one thing replaced by another is still one step', async () => {
    const closed: string[] = [];
    const steps = window.history.length;
    const closeSheet = open(stack, 'sheet', closed);
    closeSheet();
    open(stack, 'scan', closed);
    await settled(1);

    expect(window.history.length).toBeLessThanOrEqual(steps + 1);
    window.history.back();

    await vi.waitFor(() => expect(closed).toEqual(['scan']));
  });

  it('ORG-6a: a quick Back, before the history has the last opened thing, still closes only that one', async () => {
    const closed: string[] = [];
    open(stack, 'tab', closed);
    await settled(1);

    open(stack, 'sub-page', closed);
    arriveAtTheFirstEntry();

    await vi.waitFor(() => expect(closed).toEqual(['sub-page']));
    await settled(1);
    window.history.back();
    await vi.waitFor(() => expect(closed).toEqual(['sub-page', 'tab']));
  });

  it('ORG-6b: a screen that stays open after Back, to ask first, can be left with Back again', async () => {
    const asked: string[] = [];
    const leave = stack.add(() => asked.push('leave?'));
    await settled(1);

    window.history.back();
    await vi.waitFor(() => expect(asked).toEqual(['leave?']));
    await settled(1);
    window.history.back();

    await vi.waitFor(() => expect(asked).toEqual(['leave?', 'leave?']));
    leave();
  });

  it('ORG-6a: Forward does not open a closed thing again', async () => {
    const closed: string[] = [];
    open(stack, 'sheet', closed);
    await settled(1);
    window.history.back();
    await settled(0);

    window.history.forward();

    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(depth()).toBe(0);
    expect(closed).toEqual(['sheet']);
  });
});
