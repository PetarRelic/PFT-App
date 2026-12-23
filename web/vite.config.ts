/// <reference types="vitest/config" />
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import { fontPreloadPlugin } from './vite/fontPreloadPlugin';
import { precachePlugin, SERVICE_WORKER_ENTRY } from './vite/precachePlugin';
import { scannerFilesPlugin } from './vite/scannerFilesPlugin';
import { SECURITY_HEADERS } from './src/build/securityHeaders';
import { startBudgetPlugin } from './vite/startBudgetPlugin';

const fromHere = (path: string) => fileURLToPath(new URL(path, import.meta.url));

/** ORG-7d: logging food, which the Food screen and the Log button share. The Allow for the AI is read at start. */
const FOOD_LOGGING = /[\\/]src[\\/](scan[\\/]|aiFood[\\/](?!aiConsent)|meals[\\/](FoodLogger|FoodSearchSheet|MealSelect|WaysToLogFood))/;

export default defineConfig({
  plugins: [react(), tailwindcss(), precachePlugin(fromHere('./public')), fontPreloadPlugin(), startBudgetPlugin(), scannerFilesPlugin()],
  build: {
    rollupOptions: {
      // PWA-3: the service worker is built next to the app and served at /sw.js, so it controls the whole site.
      input: { main: fromHere('./index.html'), [SERVICE_WORKER_ENTRY]: fromHere('./src/pwa/serviceWorker.ts') },
      output: {
        entryFileNames: (chunk) => (chunk.name === SERVICE_WORKER_ENTRY ? 'sw.js' : 'assets/[name]-[hash].js'),
        // PERF-1: code shared by the start and the lazy screens goes in one file, not a dozen small ones.
        // HOW-1: the how-to cues and picture list load with the Plan and Workout screens, not at start.
        // PERF-4: neither does logging food.
        codeSplitting: {
          groups: [
            { name: 'howto', test: /[\\/]src[\\/]howto[\\/](howtoCatalogue\.ts|catalogue[\\/])/, priority: 3 },
            { name: 'shared', test: (id) => !FOOD_LOGGING.test(id), minShareCount: 2, priority: 2 },
            { name: 'food', test: FOOD_LOGGING, minShareCount: 2, priority: 1 },
          ],
        },
      },
    },
  },
  server: {
    proxy: {
      '/api': 'http://localhost:8080',
    },
  },
  // PROD-6: the end-to-end tests run against the built app with the production headers.
  preview: {
    headers: { ...SECURITY_HEADERS },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
  },
});
