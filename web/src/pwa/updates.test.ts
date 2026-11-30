import { watchForUpdates } from './updates';

class FakeWorker extends EventTarget {
  state = 'installing';
  postMessage = vi.fn();
  become(state: string) {
    this.state = state;
    this.dispatchEvent(new Event('statechange'));
  }
}

class FakeRegistration extends EventTarget {
  waiting: FakeWorker | null = null;
  installing: FakeWorker | null = null;
}

function setUp(controlled = true) {
  const registration = new FakeRegistration();
  const container = Object.assign(new EventTarget(), {
    controller: controlled ? {} : null,
    register: vi.fn(async () => registration),
  });
  const reload = vi.fn();
  const updates = watchForUpdates(container as unknown as ServiceWorkerContainer, reload);
  return { registration, container, reload, updates };
}

async function settled() {
  await new Promise((resolve) => setTimeout(resolve, 0));
}

describe('PWA-3, PWA-4: service worker updates', () => {
  it('PWA-3: registers the worker for the whole site', async () => {
    const { container } = setUp();
    await settled();

    expect(container.register).toHaveBeenCalledWith('/sw.js', { scope: '/' });
  });

  it('PWA-4: a new version that finished installing is offered, and taking it reloads once it is in charge', async () => {
    const { registration, container, reload, updates } = setUp();
    const ready = vi.fn();
    updates.subscribe(ready);
    await settled();

    const next = new FakeWorker();
    registration.installing = next;
    registration.dispatchEvent(new Event('updatefound'));
    registration.waiting = next;
    next.become('installed');

    expect(ready).toHaveBeenCalledTimes(1);
    ready.mock.calls[0]?.[0]();
    expect(next.postMessage).toHaveBeenCalledWith('SKIP_WAITING');
    expect(reload).not.toHaveBeenCalled();
    container.dispatchEvent(new Event('controllerchange'));
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('PWA-4: a version already waiting when the app opens is offered too', async () => {
    const registration = new FakeRegistration();
    registration.waiting = new FakeWorker();
    const container = Object.assign(new EventTarget(), { controller: {}, register: vi.fn(async () => registration) });
    const ready = vi.fn();

    watchForUpdates(container as unknown as ServiceWorkerContainer, vi.fn()).subscribe(ready);
    await settled();

    expect(ready).toHaveBeenCalledTimes(1);
  });

  it('PWA-4: the very first install is not an update', async () => {
    const { registration, updates } = setUp(false);
    const ready = vi.fn();
    updates.subscribe(ready);
    await settled();

    const first = new FakeWorker();
    registration.installing = first;
    registration.dispatchEvent(new Event('updatefound'));
    first.become('installed');

    expect(ready).not.toHaveBeenCalled();
  });
});
