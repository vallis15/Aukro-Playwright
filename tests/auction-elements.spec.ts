import { test, expect } from '@playwright/test';
import { HomePage } from '../src/pages/HomePage';
import { SearchResultsPage } from '../src/pages/SearchResultsPage';
import { ProductDetailPage } from '../src/pages/ProductDetailPage';

/**
 * Pomocná funkce: najde URL první aukce ve výsledcích vyhledávání
 * a vrátí absolutní URL detailu.
 *
 * Aukro filtr offerTypes[]=AUCTION zajišťuje, že výsledky jsou aukcemi
 * (s odpočítáváním a bid formulářem), nikoli nabídkami s pevnou cenou.
 */
async function getFirstAuctionDetailUrl(page: import('@playwright/test').Page): Promise<string> {
  const AUCTION_SEARCH_URL =
    '/vysledky-vyhledavani?text=iphone&searchAll=true&offerTypes%5B%5D=AUCTION';

  const homePage = new HomePage(page);
  const searchResultsPage = new SearchResultsPage(page);

  await page.goto(AUCTION_SEARCH_URL);
  await page.waitForLoadState('networkidle', { timeout: 20_000 });
  await homePage.acceptCookiesIfPresent();
  await searchResultsPage.waitForResults();

  // Aukro renderuje karty jako custom element <auk-basic-item-card>
  // Odkaz uvnitř má class obsahující "item-card"
  const firstCard = page.locator('auk-basic-item-card a[href], a[class*="item-card"]').first();
  const href = await firstCard.getAttribute('href');

  expect(href, '⚠️ Na stránce výsledků musí existovat alespoň jeden odkaz na detail aukce').toBeTruthy();

  return `https://aukro.cz${href}`;
}

// ─────────────────────────────────────────────────────────────────────────────

/**
 * Testovací suite: Příhozový formulář na detailu aukce (bez přihlášení)
 *
 * Priorita č. 1: Nefunkční příhoz
 * Ověřujeme, že základní UI prvky pro příhoz jsou přítomny a aktivní.
 * Samotné odeslání příhozu vyžaduje přihlášení – tento test pokrývá
 * dostupnost formuláře jako předpoklad funkčnosti.
 */
test.describe('Detail aukce – Příhozový formulář (bez přihlášení)', () => {

  /**
   * TC-03: Happy Path – Ověření existence bid elementů
   *
   * Kroky:
   *  1. Otevřít seznam aktivních aukcí iPhone (s filtr offerTypes=AUCTION)
   *  2. Ošetřit cookie / GDPR lištu
   *  3. Kliknout na první auction kartu → přejít na detail aukce
   *  4. Počkat na inicializaci bid formuláře
   *  5. Ověřit, že pole pro příhoz je viditelné
   *  6. Ověřit, že tlačítko „Přihodit" je viditelné a NENÍ disabled
   */
  test(
    'TC-03: Pole pro příhoz a tlačítko "Přihodit" jsou přítomné a aktivní',
    async ({ page }) => {
      const productDetailPage = new ProductDetailPage(page);

      // ── Arrange & Act ────────────────────────────────────────────────────
      let auctionUrl: string;

      await test.step('Najít URL aktivní aukce ve výsledcích vyhledávání', async () => {
        auctionUrl = await getFirstAuctionDetailUrl(page);
        console.log(`🔗 Testovaná aukce: ${auctionUrl}`);
      });

      await test.step('Přejít na detail aukce a počkat na načtení stránky', async () => {
        await productDetailPage.goto(auctionUrl!);
      });

      await test.step('Počkat na inicializaci příhozového formuláře', async () => {
        await productDetailPage.waitForBidFormReady();
      });

      // ── Assert ───────────────────────────────────────────────────────────
      await test.step('✅ ASERCE: Pole pro zadání příhozu (bid input) je viditelné', async () => {
        await productDetailPage.assertBidInputVisible();
      });

      await test.step('✅ ASERCE: Tlačítko "Přihodit" je viditelné a NENÍ disabled', async () => {
        await productDetailPage.assertBidButtonEnabled();
      });

      console.log('✅ TC-03 PASSED – Příhozový formulář je přítomný a aktivní.');
    }
  );

  /**
   * TC-04: Pole pro příhoz je interaktivní a přijímá číselný vstup
   *
   * Ověřuje, že:
   *  - Pole NENÍ readonly
   *  - Pole NENÍ disabled
   *  - Po vyplnění číslem pole odráží zadanou hodnotu
   *
   * Tato aserce odhalí scénář, kdy je pole viditelné, ale zablokované
   * (např. CSS pointer-events:none nebo disabled attr přidáno skriptem).
   */
  test(
    'TC-04: Pole pro příhoz je editovatelné a přijímá číselný vstup',
    async ({ page }) => {
      const productDetailPage = new ProductDetailPage(page);
      let auctionUrl: string;

      await test.step('Navigace na detail aukce', async () => {
        auctionUrl = await getFirstAuctionDetailUrl(page);
        await productDetailPage.goto(auctionUrl!);
        await productDetailPage.waitForBidFormReady();
      });

      await test.step('✅ ASERCE: Bid input není readonly ani disabled', async () => {
        const bidInput = productDetailPage.bidInput;
        await expect(bidInput, 'Pole nesmí mít atribut readonly').not.toHaveAttribute('readonly');
        await expect(bidInput, 'Pole nesmí být disabled').not.toBeDisabled();
      });

      await test.step('✅ ASERCE: Do pole lze zadat číslo a hodnota je zachována', async () => {
        const bidInput = productDetailPage.bidInput;

        // Klikneme a vyplníme testovací částku
        await bidInput.click();
        await bidInput.fill('99999');

        // Ověříme, že Angular/React model hodnotu neodstranil
        await expect(
          bidInput,
          'Pole musí zachovat zadanou hodnotu – příhoz by byl odmítnut prázdným polem'
        ).toHaveValue('99999');

        console.log('✅ TC-04 PASSED – Příhozové pole přijalo číselný vstup.');
      });
    }
  );

});
