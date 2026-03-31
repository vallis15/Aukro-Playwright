import { type Page, type Locator, expect } from '@playwright/test';

/**
 * Page Object pro detail produktu / aukce na Aukro.cz.
 *
 * Zodpovídá za:
 *  - Navigaci na konkrétní URL aukce
 *  - Lokaci bid formuláře (pole pro příhoz + tlačítko Přihodit)
 *  - Aserce stavu bid elementů
 *
 * Selektory ověřeny DOM inspekcí živé stránky (31. 3. 2026):
 *  - Bid input:  input[type="number"] s aria-label="Zadejte svůj příhoz"
 *  - Bid button: button s textem "Přihodit" (text může mít SVG ikonu jako prefix)
 */
export class ProductDetailPage {
  readonly page: Page;

  /**
   * Vstupní pole pro zadání výše příhozu.
   * Identifikováno přes aria-label – robustní vůči změnám Tailwind CSS tříd.
   */
  readonly bidInput: Locator;

  /**
   * Tlačítko pro odeslání příhozu.
   * Regex /přihodit/i zachytí text i v případě, že před ním je SVG ikona.
   */
  readonly bidButton: Locator;

  /**
   * Odpočítávání do konce aukce – Aukro custom web component.
   * Slouží jako sekundární indikátor, že stránka zobrazuje aktivní aukci.
   */
  readonly auctionCountdown: Locator;

  constructor(page: Page) {
    this.page = page;

    // getByLabel() interně hledá přes aria-label, htmlFor i aria-labelledby
    this.bidInput = page.getByLabel('Zadejte svůj příhoz');

    // getByRole() s fuzzy regex matchem pokryje i varianty s ikonou
    this.bidButton = page.getByRole('button', { name: /přihodit/i });

    // Aukro vlastní web component – nachází se v bid sekci vedle formuláře
    this.auctionCountdown = page.locator('auk-countdown, [class*="countdown"], [class*="timer"]').first();
  }

  /**
   * Přejde na URL aukce a počká na síťový klid.
   * URL může být absolutní nebo relativní (začínající /).
   *
   * @param url - Absolutní nebo relativní URL aukce
   */
  async goto(url: string): Promise<void> {
    await this.page.goto(url);
    await this.page.waitForLoadState('networkidle', { timeout: 25_000 });
  }

  /**
   * Počká, dokud bid input není viditelný – signalizuje, že stránka
   * je plně hydratována a bid formulář je připraven k interakci.
   *
   * @param timeoutMs - Maximální čekací doba v ms, výchozí 15 000
   */
  async waitForBidFormReady(timeoutMs: number = 15_000): Promise<void> {
    await this.bidInput.waitFor({ state: 'visible', timeout: timeoutMs });
  }

  /**
   * Ověří, že pole pro zadání příhozu je viditelné na stránce.
   */
  async assertBidInputVisible(): Promise<void> {
    await expect(
      this.bidInput,
      '❌ Pole pro zadání příhozu (bid input) musí být viditelné'
    ).toBeVisible({ timeout: 10_000 });
  }

  /**
   * Ověří, že tlačítko „Přihodit" je viditelné A zároveň aktivní (not disabled).
   * Toto je klíčová aserce pro bug priority #1 – nefunkční příhoz.
   */
  async assertBidButtonEnabled(): Promise<void> {
    await expect(
      this.bidButton,
      '❌ Tlačítko "Přihodit" musí být viditelné'
    ).toBeVisible({ timeout: 10_000 });

    await expect(
      this.bidButton,
      '❌ Tlačítko "Přihodit" nesmí být disabled – to by znamenalo nefunkční příhoz!'
    ).toBeEnabled();
  }

  /**
   * Ověří, že odpočítávání do konce aukce je na stránce přítomno.
   * Přítomnost timeru potvrzuje, že jde o aktivní (dosud neukončenou) aukci.
   */
  async assertCountdownVisible(): Promise<void> {
    await expect(
      this.auctionCountdown,
      '❌ Odpočítávání aukce musí být viditelné'
    ).toBeVisible({ timeout: 10_000 });
  }
}
