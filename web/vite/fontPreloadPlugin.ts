import type { Plugin } from 'vite';

/** PERF-5: the fonts of Today's first view, fetched with the page instead of after the styles. */
const FIRST_VIEW_FONTS = [/^assets\/inter-latin-wght-normal-[\w-]+\.woff2$/, /^assets\/space-grotesk-latin-wght-normal-[\w-]+\.woff2$/];

export function fontPreloadPlugin(): Plugin {
  return {
    name: 'pft-font-preload',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(_, context) {
        const files = Object.keys(context.bundle ?? {}).filter((file) => FIRST_VIEW_FONTS.some((pattern) => pattern.test(file)));
        return files.map((file) => ({
          tag: 'link',
          attrs: { rel: 'preload', as: 'font', type: 'font/woff2', href: `/${file}`, crossorigin: '' },
          injectTo: 'head',
        }));
      },
    },
  };
}
