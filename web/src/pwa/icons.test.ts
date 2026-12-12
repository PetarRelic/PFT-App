// @vitest-environment node
import { readFileSync } from 'node:fs';
import { PLATE, STEM } from '../shell/logoMark';

const publicFile = (path: string) => new URL(`../../public/${path}`, import.meta.url);
const favicon = readFileSync(publicFile('favicon.svg'), 'utf8');
const manifest = JSON.parse(readFileSync(publicFile('manifest.webmanifest'), 'utf8')) as {
  icons: { src: string; sizes: string }[];
};
const indexHtml = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');

/** Width and height from a PNG's IHDR chunk. */
function pngSize(path: string): string {
  const header = readFileSync(publicFile(path)).subarray(16, 24);
  return `${header.readUInt32BE(0)}x${header.readUInt32BE(4)}`;
}

describe('favicon and app icons', () => {
  it('BRAND-5: the favicon draws the same mark as the header', () => {
    expect(favicon).toContain(
      `<rect x="${STEM.x}" y="${STEM.y}" width="${STEM.width}" height="${STEM.height}" rx="${STEM.width / 2}"`,
    );
    expect(favicon).toContain(`<circle cx="${PLATE.cx}" cy="${PLATE.cy}" r="${PLATE.r}" fill="none"`);
    expect(favicon).toContain(`stroke-width="${PLATE.thickness}"`);
  });

  it('BRAND-5: the favicon sits on the dark tile with the dark-theme colours', () => {
    expect(favicon).toContain('fill="#11110F"');
    expect(favicon).toContain('fill="#F3F0E8"');
    expect(favicon).toContain('stroke="#FF6A2E"');
  });

  it('BRAND-7: every manifest icon has the size it claims', () => {
    for (const icon of manifest.icons) {
      expect(pngSize(icon.src.replace(/^\//, ''))).toBe(icon.sizes);
    }
  });

  it('BRAND-7: the Apple touch icon is 180 px', () => {
    expect(indexHtml).toContain('href="/icons/apple-touch-icon.png"');
    expect(pngSize('icons/apple-touch-icon.png')).toBe('180x180');
  });
});
