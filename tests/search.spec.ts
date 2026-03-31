import { test, expect } from '@playwright/test';
import { HomePage } from '../src/pages/HomePage';
import { SearchResultsPage } from '../src/pages/SearchResultsPage';

/**
 * Testovací suite: Vyhledávání na Aukro.cz
 *
 * Pokrývá základní happy-path scénář:
 * otevření webu → ošetření cookies → vyhledání → validace výsledků.
 */
test.describe('Vyhledávání na Aukro.cz', () => {
  /**
   * TC-01: Happy Path – Vyhledání produktu "iPhone"
   *
   * Kroky:
   *  1. Otevře úvodní stránku https://aukro.cz
   *  2. Ošetří cookie lištu (přijme, pokud se zobrazí)
   *  3. Do vyhledávacího pole zadá "iPhone" a potvrdí Enterem
   *  4. Ověří, že URL odpovídá stránce výsledků
   *  5. Ověří, že počet nalezených produktů je větší než 0
   */
  test('TC-01: Vyhledání "iPhone" vrátí neprázdný seznam výsledků', async ({ page }) => {
    // ── Arrange ─────────────────────────────────────────────────
    const homePage = new HomePage(page);
    const searchResultsPage = new SearchResultsPage(page);

    // ── Act ──────────────────────────────────────────────────────
    // Krok 1: Přejít na domovskou stránku
    await test.step('Otevřít úvodní stránku Aukro.cz', async () => {
      await homePage.goto();
    });

    // Krok 2: Ošetřit cookie lištu
    await test.step('Ošetřit cookie lištu (pokud se zobrazí)', async () => {
      await homePage.acceptCookiesIfPresent();
    });

    // Krok 3: Zadat vyhledávací dotaz
    await test.step('Zadat "iPhone" do vyhledávacího pole a potvrdit Enterem', async () => {
      await homePage.searchFor('iPhone');
    });

    // Krok 4 & 5: Ověřit výsledky vyhledávání
    await test.step('Ověřit, že stránka výsledků obsahuje alespoň 1 nabídku', async () => {
      // ── Assert ─────────────────────────────────────────────────
      // Počkáme na načtení stránky výsledků
      await searchResultsPage.waitForResults();

      // URL se musí změnit z domovské stránky – Aukro může přesměrovat na
      // kategoriovou stránku (např. /mobilni-telefony-apple) nebo na listing
      expect(
        searchResultsPage.getCurrentUrl(),
        'URL by se měla změnit z úvodní stránky po vyhledání'
      ).not.toMatch(/^https:\/\/aukro\.cz\/?$/);

      // Hlavní aserce: výsledky musí existovat a být viditelné
      await searchResultsPage.assertResultsLoaded(1);

      // Volitelný výpis pro přehlednost v CI logu
      const count = await searchResultsPage.getOfferCount();
      console.log(`✅ Nalezeno ${count} nabídek pro dotaz "iPhone" na aktuální stránce výsledků.`);
    });
  });

  /**
   * TC-02: Edge case – Vyhledávání je přístupné bez přijetí cookies
   *
   * Ověřuje, že uživatelé, kteří odmítnou/přeskočí cookies,
   * mohou stále vyhledávat (základní funkčnost nesmí být blokována).
   */
  test('TC-02: Vyhledávání funguje i bez interakce s cookie lištou', async ({ page }) => {
    const homePage = new HomePage(page);
    const searchResultsPage = new SearchResultsPage(page);

    await test.step('Otevřít úvodní stránku bez ošetření cookies', async () => {
      await homePage.goto();
      // Záměrně nepřijímáme cookies – otestujeme průchodnost bez souhlasu
    });

    await test.step('Vyhledat "iPhone" přímo bez přijetí cookies', async () => {
      await homePage.searchFor('iPhone');
    });

    await test.step('Ověřit přítomnost výsledků vyhledávání', async () => {
      await searchResultsPage.waitForResults();
      await searchResultsPage.assertResultsLoaded(1);
    });
  });
});
