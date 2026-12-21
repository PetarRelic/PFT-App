/**
 * TMR-3: at the end of the rest the phone vibrates where the browser allows it (not on iPhone Safari) and, with the
 * sound setting on, plays one short beep made by the browser (Web Audio), so there is no sound file.
 */
const VIBRATION_MS = [200, 100, 200];
const BEEP_HZ = 880;
const BEEP_SECONDS = 0.25;

let sound: AudioContext | undefined;

/** Browsers only allow sound that a tap started, so the tap that starts the rest prepares it. */
export function prepareRestSound(): void {
  try {
    sound = typeof AudioContext === 'function' ? (sound ?? new AudioContext()) : undefined;
    void sound?.resume().catch(() => undefined);
  } catch {
    sound = undefined;
  }
}

/** Returns whether a beep was played. */
export function restEndAlert(soundOn: boolean): boolean {
  navigator.vibrate?.(VIBRATION_MS);
  return soundOn && beep();
}

function beep(): boolean {
  if (!sound) {
    return false;
  }
  try {
    const oscillator = sound.createOscillator();
    const gain = sound.createGain();
    const start = sound.currentTime;
    oscillator.frequency.value = BEEP_HZ;
    gain.gain.setValueAtTime(0.4, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + BEEP_SECONDS);
    oscillator.connect(gain);
    gain.connect(sound.destination);
    oscillator.start(start);
    oscillator.stop(start + BEEP_SECONDS);
    return true;
  } catch {
    return false;
  }
}
