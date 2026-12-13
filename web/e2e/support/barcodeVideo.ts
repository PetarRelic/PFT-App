import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

/**
 * E2E-22: a fake camera for Chromium (--use-file-for-fake-video-capture): a Y4M video of one EAN-13 barcode,
 * black bars on white, so the Scan screen reads it like a phone camera would.
 */
const WIDTH = 640;
const HEIGHT = 480;
const FRAMES = 5;
const MODULE_PX = 4;
const BAR_TOP = 140;
const BAR_HEIGHT = 200;
const WHITE = 235;
const BLACK = 16;
const NEUTRAL_CHROMA = 128;

const L_CODES = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'];
const G_CODES = ['0100111', '0110011', '0011011', '0100001', '0011101', '0111001', '0000101', '0010001', '0001001', '0010111'];
const R_CODES = L_CODES.map((code) => [...code].map((bit) => (bit === '0' ? '1' : '0')).join(''));
/** The first digit sets which of the left six digits use the G codes. */
const PARITY = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'];

/** The 95 modules of an EAN-13 code, 1 for a bar. */
export function ean13Modules(code: string): string {
  const digits = [...code].map(Number);
  const parity = PARITY[digits[0] ?? 0] ?? PARITY[0];
  const left = digits.slice(1, 7).map((digit, index) => (parity?.[index] === 'G' ? G_CODES : L_CODES)[digit]).join('');
  const right = digits.slice(7).map((digit) => R_CODES[digit]).join('');
  return `101${left}01010${right}101`;
}

/** Writes the video and returns its path. */
export function writeBarcodeVideo(code: string, path: string): string {
  const modules = ean13Modules(code);
  const startX = Math.round((WIDTH - modules.length * MODULE_PX) / 2);
  const luma = Buffer.alloc(WIDTH * HEIGHT, WHITE);
  for (let y = BAR_TOP; y < BAR_TOP + BAR_HEIGHT; y++) {
    for (let module = 0; module < modules.length; module++) {
      if (modules[module] === '1') {
        luma.fill(BLACK, y * WIDTH + startX + module * MODULE_PX, y * WIDTH + startX + (module + 1) * MODULE_PX);
      }
    }
  }
  const chroma = Buffer.alloc((WIDTH / 2) * (HEIGHT / 2) * 2, NEUTRAL_CHROMA);
  const frame = Buffer.concat([Buffer.from('FRAME\n'), luma, chroma]);
  const header = Buffer.from(`YUV4MPEG2 W${WIDTH} H${HEIGHT} F10:1 Ip A1:1 C420jpeg\n`);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, Buffer.concat([header, ...Array.from({ length: FRAMES }, () => frame)]));
  return path;
}
