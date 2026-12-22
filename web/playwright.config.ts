import { defineConfig, devices } from '@playwright/test';

/**
 * E2E-1, E2E-2: the sign-up and onboarding journey against the real API and PostgreSQL.
 * The API jar must be built first (cd api && ./mvnw package -DskipTests) and PostgreSQL must be running.
 */
const API_JAR = '../api/app/target/pft-api.jar';
/** E2E-22: the API asks this stub instead of Open Food Facts (BAR-3). */
const OFF_STUB_PORT = 8090;
/** E2E-28: the API asks this stub instead of Anthropic, with a key that is not one. */
const ANTHROPIC_STUB_PORT = 8091;
const SPEED = '**/speed.e2e.ts';

export default defineConfig({
  testDir: './e2e',
  testMatch: '**/*.e2e.ts',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: 'http://localhost:4173',
    locale: 'en-US',
    trace: 'off',
  },
  projects: [
    { name: 'phone-390', testIgnore: SPEED, use: { ...devices['Desktop Chrome'], viewport: { width: 390, height: 844 } } },
    { name: 'desktop-1280', testIgnore: SPEED, use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } } },
    // E2E-15: timed alone, after the journeys, so nothing else competes for the machine.
    {
      name: 'speed',
      testMatch: SPEED,
      dependencies: ['phone-390', 'desktop-1280'],
      fullyParallel: false,
      use: { ...devices['Desktop Chrome'], viewport: { width: 390, height: 844 } },
    },
  ],
  webServer: [
    {
      command: 'node e2e/support/openFoodFactsStub.mjs',
      url: `http://localhost:${OFF_STUB_PORT}/health`,
      reuseExistingServer: !process.env.CI,
      env: { OFF_STUB_PORT: String(OFF_STUB_PORT) },
    },
    {
      command: 'node e2e/support/anthropicStub.mjs',
      url: `http://localhost:${ANTHROPIC_STUB_PORT}/health`,
      reuseExistingServer: !process.env.CI,
      env: { ANTHROPIC_STUB_PORT: String(ANTHROPIC_STUB_PORT) },
    },
    {
      command: `java -jar ${API_JAR}`,
      url: 'http://localhost:8080/api/health',
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
      env: {
        WEB_ALLOWED_ORIGINS: 'http://localhost:4173',
        OFF_BASE_URL: `http://localhost:${OFF_STUB_PORT}`,
        PFT_ANTHROPIC_BASE_URL: `http://localhost:${ANTHROPIC_STUB_PORT}`,
        ANTHROPIC_API_KEY: 'e2e-no-real-key',
      },
    },
    {
      command: 'npm run build && npm run preview -- --port 4173 --strictPort',
      url: 'http://localhost:4173',
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
  ],
});
