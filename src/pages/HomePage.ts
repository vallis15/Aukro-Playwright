import { type Page, type Locator } from '@playwright/test';

/**
 * Page Object pro úvodní stránku Aukro.cz.
 *
 * Zodpovídá za:
 *  - Navigaci na domovskou stránku
 *  - Ošetření cookie lišty (pokud se zobrazí)
 *  - Zadání vyhledávacího dotazu a jeho odeslání
 */
export class HomePage {
  readonly page: Page;

  /** Vyhledávací vstupní pole ve vrchní navigaci */
  private readonly searchInput: Locator;

  /**
   * Tlačítko pro přijetí cookies / GDPR souhlasu.
   * Regex pokrývá různé varianty textu, které Aukro/třetí strany používají.
   */
  private readonly cookieAcceptButton: Locator;

  /** Záložní selektor pro cookie banner – hledá tlačítko dle atributu ID */
  private readonly cookieAcceptButtonFallback: Locator;

  constructor(page: Page) {
    this.page = page;

    // Vyhledávací pole – Aukro používá role="search" uvnitř nav
    // getByRole('searchbox') je robustní vůči změnám tříd
    this.searchInput = page.getByRole('searchbox');

    // Primární selektor: text tlačítka cookie banneru
    // Pokrývá varianty: Aukro nativní banner + CMP overlay (Quantcast/OneTrust)
    this.cookieAcceptButton = page.getByRole('button', {
      name: /přijmout vše|přijmout cookies|souhlasím se vším|souhlasim a pokračovat|souhlasím a pokračovat|accept all/i,
    });

    // Záložní selektor pro případ iframe-based cookie bannerů (OneTrust apod.)
    this.cookieAcceptButtonFallback = page.locator(
      '#onetrust-accept-btn-handler, [data-testid="cookie-accept"], [id*="accept"][id*="cookie"]'
    );
  }

  /**
   * Přejde na úvodní stránku a počká na načtení obsahu.
   */
  async goto(): Promise<void> {
    await this.page.goto('/');
    await this.page.waitForLoadState('domcontentloaded');
  }

  /**
   * Ošetří cookie lištu – klikne na "Přijmout vše", pokud se zobrazí.
   * Pokud se lišta v daném čase nezobrazí, tiše pokračuje dál.
   *
   * @param timeoutMs - Jak dlouho čekat na zobrazení banneru (ms), výchozí 6 000
   */
  async acceptCookiesIfPresent(timeoutMs: number = 6_000): Promise<void> {
    try {
      // Nejprve zkusíme primární selektor
      await this.cookieAcceptButton.waitFor({ state: 'visible', timeout: timeoutMs });
      await this.cookieAcceptButton.click();
      // Počkáme na zmizení banneru, aby nepřekrýval stránku
      await this.cookieAcceptButton.waitFor({ state: 'hidden', timeout: 3_000 });
    } catch {
      // Primární selektor nenalezen – zkusíme záložní
      try {
        await this.cookieAcceptButtonFallback.first().waitFor({ state: 'visible', timeout: 2_000 });
        await this.cookieAcceptButtonFallback.first().click();
      } catch {
        // Cookie banner se nezobrazil vůbec – pokračujeme bez akce
      }
    }
  }

  /**
   * Vyplní vyhledávací pole a odešle dotaz klávesou Enter.
   *
   * @param query - Vyhledávaný text (např. "iPhone")
   */
  async searchFor(query: string): Promise<void> {
    await this.searchInput.fill(query);
    await this.searchInput.press('Enter');
  }
}
