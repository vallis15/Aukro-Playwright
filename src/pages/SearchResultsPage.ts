import { type Page, type Locator, expect } from '@playwright/test';

/**
 * Page Object pro stránku výsledků vyhledávání na Aukro.cz.
 *
 * Zodpovídá za:
 *  - Čekání na dokončení načtení výsledků
 *  - Počítání nalezených položek
 *  - Aserce (ověření) stavu stránky
 */
export class SearchResultsPage {
  readonly page: Page;

  /**
   * Jednotlivé karty/položky nabídek ve výsledcích vyhledávání.
   * CSS multi-selektor pokrývá různé varianty DOM struktury, které Aukro používá:
   *  - article[class*="offer"]  — sémantické elementy nabídky
   *  - [data-testid*="offer"]   — položky s testovacím atributem
   *  - [class*="offerItem"]     — BEM varianty tříd produktových karet
   *  - [class*="listing"] li    — obecná mřížka/seznam výsledků
   */
  private readonly offerCards: Locator;

  /**
   * Kontejner výsledků vyhledávání – slouží jako anchor pro čekání na načtení.
   * Hledáme element s rolí "main" nebo konkrétní wrappery výsledků.
   */
  private readonly resultsContainer: Locator;

  constructor(page: Page) {
    this.page = page;

    // Aukro zobrazuje výsledky jako custom elementy <auk-basic-item-card>
    // s vnitřním odkazem třídy "item-card". Selektor pokrývá obě stránky:
    //   - /mobilni-telefony-apple  (kategoriová stránka)
    //   - /vysledky-vyhledavani    (obecné výsledky vyhledávání)
    this.offerCards = page.locator(
      'auk-basic-item-card, a[class*="item-card"], [class*="item-card"]:not([class*="item-card-"]), li:has(a[class*="item-card"])'
    );

    this.resultsContainer = page.getByRole('main');
  }

  /**
   * Počká na stabilní načtení stránky výsledků vyhledávání.
   *
   * Strategie:
   *  1. Ověří, že URL odpovídá stránce s výsledky vyhledávání.
   *  2. Počká na dokončení síťové aktivity (networkidle).
   *  3. Ověří viditelnost hlavního kontejneru obsahu.
   *
   * @param timeoutMs - Maximální čekací doba v ms, výchozí 20 000
   */
  async waitForResults(timeoutMs: number = 20_000): Promise<void> {
    // Aukro může přesměrovat na různé URL podle dotazu:
    //   - /vysledky-vyhledavani?text=... (obecné výsledky)
    //   - /mobilni-telefony-apple        (kategorie, když dotaz odpovídá přesně)
    // Stačí počkat, až URL opustí domovskou stránku
    await this.page.waitForURL(
      (url) => url.pathname !== '/' && url.pathname !== '',
      { timeout: timeoutMs }
    );

    // Síťový klid – všechny XHR/fetch requesty dokončeny
    await this.page.waitForLoadState('networkidle', { timeout: timeoutMs });

    // Hlavní obsah je viditelný
    await expect(this.resultsContainer).toBeVisible({ timeout: 10_000 });
  }

  /**
   * Vrátí počet nalezených produktových karet na aktuální stránce.
   */
  async getOfferCount(): Promise<number> {
    return this.offerCards.count();
  }

  /**
   * Ověří, že výsledky vyhledávání jsou viditelné a jejich počet
   * je větší nebo roven zadanému minimu.
   *
   * @param minCount - Minimální očekávaný počet výsledků, výchozí 1
   */
  async assertResultsLoaded(minCount: number = 1): Promise<void> {
    // Alespoň první karta musí být viditelná
    await expect(this.offerCards.first()).toBeVisible({ timeout: 10_000 });

    const count = await this.getOfferCount();
    expect(
      count,
      `Očekáváno alespoň ${minCount} výsledek/výsledků, nalezeno: ${count}`
    ).toBeGreaterThanOrEqual(minCount);
  }

  /**
   * Vrátí aktuální URL stránky výsledků (užitečné pro debugging v reportu).
   */
  getCurrentUrl(): string {
    return this.page.url();
  }
}
