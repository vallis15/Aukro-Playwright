import { defineConfig, devices } from '@playwright/test';

/**
 * Playwright konfigurace pro Aukro.cz E2E testy.
 * Dokumentace: https://playwright.dev/docs/test-configuration
 */
export default defineConfig({
  // Adresář s testovacími soubory
  testDir: './tests',

  // Spuštění testů paralelně (více workerů = rychlejší průběh)
  fullyParallel: true,

  // V CI prostředí zakáže nahrání testu označeného .only (ochrana před zapomenutím)
  forbidOnly: !!process.env.CI,

  // Počet opakování po selhání – v CI 2x, lokálně bez opakování
  retries: process.env.CI ? 2 : 0,

  // Počet paralelních workerů – v CI sekvenčně, lokálně dle CPU
  workers: process.env.CI ? 1 : undefined,

  // Výstupní reporty: HTML report + přehledný výpis v terminálu
  reporter: [
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
    ['list'],
  ],

  use: {
    // Základní URL – přidávána před relativní cesty v page.goto('/')
    baseURL: 'https://aukro.cz',

    // Lokalizace prohlížeče
    locale: 'cs-CZ',
    timezoneId: 'Europe/Prague',

    // Screenshot pouze při selhání testu
    screenshot: 'only-on-failure',

    // Video pouze při selhání testu (šetří místo na disku)
    video: 'retain-on-failure',

    // Trace Viewer – kompletní záznam kroků testu při selhání
    // Zobrazení: npx playwright show-trace trace.zip
    trace: 'retain-on-failure',

    // Výchozí timeout pro jednotlivé akce (kliknutí, fill, atd.)
    actionTimeout: 10_000,

    // Timeout pro navigaci
    navigationTimeout: 30_000,

    // SlowMo – zpomalení každé akce pro vizuální demo / prezentaci
    // Nastavit přes env proměnnou: SLOWMO=500 npm run test:headed
    // Nebo použít připravený skript: npm run test:demo
    launchOptions: {
      slowMo: process.env.SLOWMO ? parseInt(process.env.SLOWMO, 10) : 0,
    },
  },

  // Definice prohlížečů (projektů)
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },

    // ── Demo projekt pro prezentace a pohovory ──────────────────────────────
    // Spuštění: npm run test:demo
    // Otevírá prohlížeč se slowMo 600ms – každá akce je vidět zřetelně
    {
      name: 'demo',
      use: {
        ...devices['Desktop Chrome'],
        headless: false,
        launchOptions: { slowMo: 600 },
        video: 'on',           // Nahrát celé video (hodí se pro ukázku)
        trace: 'on',           // Plný trace pro Trace Viewer
      },
    },
    // Volitelně: spustit i ve Firefoxu nebo Webkitu
    // {
    //   name: 'firefox',
    //   use: { ...devices['Desktop Firefox'] },
    // },
    // {
    //   name: 'webkit',
    //   use: { ...devices['Desktop Safari'] },
    // },
  ],

  // Adresář pro výstupní artefakty (videa, screenshoty, trace)
  outputDir: 'test-results/',
});
