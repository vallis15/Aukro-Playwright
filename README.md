# Aukro.cz – Playwright E2E testy

Ukázkový projekt demonstrující **Page Object Model** (POM) s Playwright a TypeScriptem.
Pokrývá dva klíčové scénáře: vyhledávání produktů a ověření funkčnosti příhozového formuláře na detailu aukce.

---

## Struktura projektu

```
aukro/
├── src/
│   └── pages/
│       ├── HomePage.ts            # POM – úvodní stránka (cookies, vyhledávání)
│       ├── SearchResultsPage.ts   # POM – stránka výsledků vyhledávání
│       └── ProductDetailPage.ts   # POM – detail aukce (bid formulář)
├── tests/
│   ├── search.spec.ts             # TC-01, TC-02 – vyhledávání
│   └── auction-elements.spec.ts   # TC-03, TC-04 – příhozový formulář
├── playwright.config.ts            # Konfigurace (projekty: chromium, demo)
├── tsconfig.json
├── package.json
└── README.md
```

---

## Požadavky

- **Node.js** ≥ 18 LTS
- **npm** ≥ 9

---

## Instalace

```bash
# 1. Nainstalovat npm závislosti
npm install

# 2. Nainstalovat Playwright prohlížeče
npx playwright install chromium
```

---

## Spuštění testů

### Headless mód (výchozí – bez okna prohlížeče)

```bash
npm test
```

### Headed mód – prohlížeč viditelný na obrazovce

```bash
npm run test:headed
```

---

## 🎬 Demo mód pro pohovor / prezentaci

Demo mód otevře Chrome se **slowMo 600 ms** – každá akce prohlížeče je výrazně zpomalena, takže je přesně vidět, co skript dělá. Navíc nahrává celé video.

```bash
# Spustit VŠECHNY testy v demo módu (headed + slowMo 600ms + video záznam)
npm run test:demo

# Spustit POUZE test příhozu v demo módu (ideální pro ukázku priority #1)
npm run test:auction:demo
```

### Alternativa: vlastní rychlost přes env proměnnou

```bash
# SlowMo 800ms (velmi pomalé, vhodné pro live demo)
SLOWMO=800 npm run test:headed

# SlowMo 300ms (výchozí demo tempo)
SLOWMO=300 npm run test:headed
```

### Spustit pouze auction test (headed, bez slowMo)

```bash
npm run test:auction
```

---

## Interaktivní UI mód (doporučeno pro ladění)

```bash
npm run test:ui
```

Otevře Playwright UI Explorer – lze spouštět jednotlivé testy kliknutím, sledovat každý krok a inspektovat lokátory.

---

## Krokový debug mód

```bash
npm run test:debug
```

---

## HTML report

```bash
npm run report
```

---

## Trace Viewer (analýza selhání)

Pokud test selže, `trace.zip` se uloží do `test-results/`. Demo projekt nahrává trace vždy.

```bash
npx playwright show-trace test-results/<název-testu>/trace.zip
```

---

## Testované scénáře

| ID    | Soubor                   | Popis                                                           | Priorita           |
|-------|--------------------------|-----------------------------------------------------------------|--------------------|
| TC-01 | search.spec.ts           | Vyhledání „iPhone" vrátí neprázdný seznam výsledků              | Smoke / Happy Path |
| TC-02 | search.spec.ts           | Vyhledávání funguje i bez přijetí cookie lišty                  | Edge Case          |
| TC-03 | auction-elements.spec.ts | Pole pro příhoz a tlačítko „Přihodit" jsou přítomné a aktivní   | **Priorita č. 1**  |
| TC-04 | auction-elements.spec.ts | Pole pro příhoz je editovatelné a přijímá číselný vstup          | **Priorita č. 1**  |

---

## Architektura – klíčová rozhodnutí

| Oblast           | Přístup                                                                                    |
|------------------|--------------------------------------------------------------------------------------------|
| **POM**          | `HomePage` + `SearchResultsPage` + `ProductDetailPage` – každá stránka jako vlastní třída |
| **Lokátory**     | `getByRole()`, `getByLabel()` – sémantické a přístupnostní selektory                      |
| **XPath**        | Záměrně vynechán – křehký vůči strukturálním změnám DOM                                   |
| **Cookie lišta** | Resilientní ošetření s graceful fallback – test nekrachuje, pokud banner chybí            |
| **Typování**     | Striktní TypeScript (`"strict": true` v `tsconfig.json`)                                  |
| **Demo projekt** | Dedikovaný `demo` projekt s `slowMo: 600ms`, `headless: false` a plným video záznamem     |
| **Artefakty**    | Screenshot, video a trace ukládány při selhání; demo projekt nahrává vždy                 |
