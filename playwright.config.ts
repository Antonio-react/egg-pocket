import { defineConfig } from '@playwright/test'
import type { InstalledAppOptions } from './e2e/installedApp.ts'

/**
 * Pruebas en el navegador con el juego ya compilado: `npm run test:e2e`.
 * WebKit es el motor del iPhone; Chromium, el de Android.
 */
export default defineConfig<InstalledAppOptions>({
  testDir: 'e2e',
  testMatch: '**/*.e2e.ts',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: 2,
  reporter: 'list',
  // La actualización tarda unos 3 s en irse, y el CI puede ir más lento.
  expect: { timeout: 10_000 },
  use: {
    // Dirección inventada: las respuestas salen de `dist/`, sin Internet.
    baseURL: 'https://egg-pocket.test',
    locale: 'es-ES',
    timezoneId: 'Europe/Madrid',
    isMobile: true,
    hasTouch: true,
    // Los colores son los mismos y se espera menos (la eclosión dura 1 s y no 6).
    contextOptions: { reducedMotion: 'reduce' },
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'iPhone 17 Pro Max',
      use: {
        browserName: 'webkit',
        viewport: { width: 440, height: 956 },
        safeArea: { top: 62, bottom: 34 },
      },
    },
    {
      name: 'iPhone SE',
      use: {
        browserName: 'webkit',
        viewport: { width: 375, height: 667 },
        safeArea: { top: 20, bottom: 0 },
      },
    },
    {
      name: 'Android grande',
      use: { browserName: 'chromium', viewport: { width: 412, height: 915 } },
    },
    {
      name: 'Android pequeño',
      use: { browserName: 'chromium', viewport: { width: 360, height: 640 } },
    },
  ],
})
