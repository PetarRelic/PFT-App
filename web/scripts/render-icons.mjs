// BRAND-6: renders the PNG app icons from public/favicon.svg, so they always match the favicon.
// Run from web/: node scripts/render-icons.mjs
import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const PUBLIC_DIR = new URL('../public/', import.meta.url);
const favicon = readFileSync(new URL('favicon.svg', PUBLIC_DIR), 'utf8');

/** iOS and Android round the corners themselves, so those icons fill the whole square. */
const fullBleed = (svg) => svg.replace('rx="8"', 'rx="0"');

/** Android crops maskable icons to a circle 80% wide, so the mark shrinks to stay inside it. */
const MASKABLE_SCALE = 0.7;
const maskable = (svg) => {
  const offset = (32 * (1 - MASKABLE_SCALE)) / 2;
  return fullBleed(svg).replace(/transform="[^"]*"/, `transform="translate(${offset} ${offset}) scale(${MASKABLE_SCALE})"`);
};

const ICONS = [
  { file: 'icons/icon-192.png', size: 192, svg: favicon },
  { file: 'icons/icon-512.png', size: 512, svg: favicon },
  { file: 'icons/icon-maskable-512.png', size: 512, svg: maskable(favicon) },
  { file: 'icons/apple-touch-icon.png', size: 180, svg: fullBleed(favicon) },
];

const browser = await chromium.launch();
try {
  for (const { file, size, svg } of ICONS) {
    const page = await browser.newPage({ viewport: { width: size, height: size } });
    const sized = svg.replace('<svg ', `<svg width="${size}" height="${size}" `);
    await page.setContent(`<body style="margin:0;background:transparent">${sized}</body>`);
    await page.screenshot({ path: new URL(file, PUBLIC_DIR).pathname, omitBackground: true });
    await page.close();
    console.log(`wrote public/${file} (${size} px)`);
  }
} finally {
  await browser.close();
}
