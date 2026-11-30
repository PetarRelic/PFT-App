import { watchInstall } from './install';

function fakeWindow({ standalone = false, userAgent = 'Mozilla/5.0 (Linux; Android 14) Chrome/140' } = {}) {
  const target = new EventTarget();
  return Object.assign(target, {
    matchMedia: (query: string) => ({ matches: standalone && query === '(display-mode: standalone)' }),
    navigator: { userAgent, standalone: undefined },
  }) as unknown as Window;
}

function promptEvent() {
  return Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
    prompt: vi.fn(async () => undefined),
    userChoice: Promise.resolve({ outcome: 'accepted' }),
  });
}

describe('PWA-2: installing the app', () => {
  it('PWA-2: when the browser offers it, Install opens its prompt, once', async () => {
    const win = fakeWindow();
    const install = watchInstall(win);
    const event = promptEvent();

    win.dispatchEvent(event);

    expect(event.defaultPrevented).toBe(true);
    const option = install.current();
    expect(option.kind).toBe('prompt');
    if (option.kind === 'prompt') await option.install();
    expect(event.prompt).toHaveBeenCalled();
    expect(install.current().kind).toBe('none');
  });

  it('PWA-2: without the browser offering it there is nothing to show', () => {
    expect(watchInstall(fakeWindow()).current().kind).toBe('none');
  });

  it('PWA-2: on an iPhone in Safari it shows the how-to', () => {
    const iphone = fakeWindow({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) AppleWebKit/605.1.15 Version/19.0 Mobile/15E148 Safari/604.1' });

    expect(watchInstall(iphone).current().kind).toBe('ios');
  });

  it('PWA-2: running installed, neither shows', () => {
    const installed = fakeWindow({ standalone: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X)' });
    const install = watchInstall(installed);

    installed.dispatchEvent(promptEvent());

    expect(install.current().kind).toBe('none');
  });

  it('PWA-2: after the app was installed the button goes away and listeners hear it', () => {
    const win = fakeWindow();
    const install = watchInstall(win);
    const listener = vi.fn();
    install.subscribe(listener);
    win.dispatchEvent(promptEvent());

    win.dispatchEvent(new Event('appinstalled'));

    expect(install.current().kind).toBe('none');
    expect(listener).toHaveBeenCalledTimes(2);
  });
});
