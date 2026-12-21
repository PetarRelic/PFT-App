import { prepareRestSound, restEndAlert } from './restAlert';

class FakeAudioContext {
  static made = 0;
  state = 'running';
  currentTime = 0;
  destination = {};
  started = 0;
  constructor() {
    FakeAudioContext.made += 1;
  }
  resume = vi.fn(async () => undefined);
  createOscillator() {
    return { frequency: { value: 0 }, connect: vi.fn(), start: () => (this.started += 1), stop: vi.fn() };
  }
  createGain() {
    return { gain: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() }, connect: vi.fn() };
  }
}

describe('TMR-3: the alert at the end of the rest', () => {
  beforeEach(() => {
    FakeAudioContext.made = 0;
    vi.stubGlobal('AudioContext', FakeAudioContext);
  });
  afterEach(() => vi.unstubAllGlobals());

  it('TMR-3: vibrates where the browser allows it and beeps once with the sound on', () => {
    const vibrate = vi.fn(() => true);
    Object.defineProperty(navigator, 'vibrate', { value: vibrate, configurable: true });

    prepareRestSound();
    const beeps = restEndAlert(true);

    expect(vibrate).toHaveBeenCalledWith([200, 100, 200]);
    expect(beeps).toBe(true);
    expect(FakeAudioContext.made).toBe(1);
  });

  it('TMR-3: with the sound setting off there is no beep', () => {
    prepareRestSound();

    expect(restEndAlert(false)).toBe(false);
  });

  it('TMR-3: a browser without sound or vibration does nothing and does not fail', () => {
    vi.stubGlobal('AudioContext', undefined);
    Object.defineProperty(navigator, 'vibrate', { value: undefined, configurable: true });

    expect(() => prepareRestSound()).not.toThrow();
    expect(restEndAlert(true)).toBe(false);
  });
});
