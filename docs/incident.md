# Incidentrapport: Betalda kassar för vecka 46 saknas hos köket

**Datum för incidenten:** Natten mot måndag 9 november 2026 (larm kl. 09.12 svensk tid)  
**Rapporttyp:** Rapport utan skuld (blameless postmortem)  
**Utredningsunderlag:** `incident/README.md` samt de fyra tjänsteloggarna `api.jsonl`, `order.jsonl`, `betalning.jsonl` och `avisering.jsonl` (totalt 1 177 loggrader).

---

## 1. Sammanfattning och omfattning

- **Symptom:** Kundtjänst larmade kl. 09.12 om att sju kunder betalat och fått orderbekräftelse för leveransvecka `2026-W46`, men att deras beställningar saknades på kökets plocklista (44 packade kassar, sista beställning `b-7457`).
- **Drabbade kunder och belopp:** **7 kunder**, totalt **7 916,00 kr** (`791 600` öre):

| Tid (UTC) | Tid (Svensk tid, CET) | Korrelations-id | Kund | Beställning | Kasse × antal | Belopp | Bankvarning |
|-----------|-----------------------|-----------------|------|-------------|---------------|--------|-------------|
| `2026-11-08T23:03:44Z` | `2026-11-09 00:03:44` | `req-52240d` | `k-2118` | `b-7458` | Familjekassen × 3 | 2 097,00 kr | 1 timeout (gick igenom på försök 2) |
| `2026-11-08T23:11:09Z` | `2026-11-09 00:11:09` | `req-f83605` | `k-2764` | `b-7460` | Snabbkassen × 1 | 459,00 kr | 0 |
| `2026-11-08T23:19:52Z` | `2026-11-09 00:19:52` | `req-fc962e` | `k-2033` | `b-7462` | Vegokassen × 1 | 608,00 kr | 0 |
| `2026-11-08T23:27:30Z` | `2026-11-09 00:27:30` | `req-429882` | `k-2907` | `b-7463` | Vegokassen × 2 | 1 098,00 kr | 0 |
| `2026-11-08T23:38:14Z` | `2026-11-09 00:38:14` | `req-9c8d0b` | `k-2450` | `b-7464` | Familjekassen × 3 | 2 097,00 kr | 0 |
| `2026-11-08T23:46:03Z` | `2026-11-09 00:46:03` | `req-1e4146` | `k-2281` | `b-7466` | Vegokassen × 2 | 1 098,00 kr | 0 |
| `2026-11-08T23:57:48Z` | `2026-11-09 00:57:48` | `req-303a45` | `k-2615` | `b-7467` | Snabbkassen × 1 | 459,00 kr | 0 |

---

## 2. Tidslinje (UTC och svensk tid, CET = UTC+1)

| UTC | Svensk tid (CET) | Tjänst | Korrelations-id | Händelse |
|-----|------------------|--------|-----------------|----------|
| `2026-11-08T21:04:37Z` | `22:04:37` | `order` | `req-57aba7` | Första `bryttid_kontroll` för `2026-W46` under version `2.14.0`: `bryttid="2026-11-09T00:00:00.000Z"`, `resultat="fore_bryttid"`. |
| `2026-11-08T22:41:04Z` | `23:41:04` | `order` | `drift` | `tjanst_stoppas` version `2.14.0`. |
| `2026-11-08T22:41:07Z` | `23:41:07` | `order` | `drift` | `tjanst_startad` version `2.14.1` ("Snabbare utskrift av plocklistan"). |
| `2026-11-08T22:52:22Z` – `23:05:55Z` | `23:52:22` – `00:05:55` | `betalning` | 10 olika anrop | Bankens gateway svarar långsamt: 12 `bank_gateway_timeout`-varningar och 2 `debitering_avbruten`-fel (`req-906135`, `req-d8369e`). |
| `2026-11-08T23:00:00.120Z` | `00:00:00` | `order` | `jobb-plocklista-2026-W46` | `plocklista_startad` (`schema="måndag 00:00 Europe/Stockholm"`). |
| `2026-11-08T23:00:00.480Z` | `00:00:00` | `order` | `jobb-plocklista-2026-W46` | `plocklista_skapad`: `antalBestallningar=44`, `sistaBestallning="b-7457"`. |
| `2026-11-08T23:00:00.900Z` | `00:00:00` | `order` | `jobb-plocklista-2026-W46` | `plocklista_skickad_till_kok`. |
| `2026-11-08T23:03:44Z` – `23:57:48Z` | `00:03:44` – `00:57:48` | `api`, `order`, `betalning`, `avisering` | `req-52240d`, `req-f83605`, `req-fc962e`, `req-429882`, `req-9c8d0b`, `req-1e4146`, `req-303a45` | Sju beställningar (`b-7458` till `b-7467`) tas emot efter att plocklistan skickats. `bryttid_kontroll` jämför mot `2026-11-09T00:00:00.000Z` och svarar `fore_bryttid`. Alla debiteras och får bekräftelse. |
| `2026-11-09T00:04:17Z` | `01:04:17` | `order` | `req-38f553` | Första avvisade beställningen till `2026-W46`: `resultat="efter_bryttid"`. |
| `2026-11-09T06:00:00Z` | `07:00:00` | *(köket)* | – | Köket packar de 44 kassar som stod på plocklistan. |
| `2026-11-09T08:12:00Z` | `09:12:00` | *(kundtjänst)* | – | Kundtjänst larmar om de 7 saknade kassarna. |

---

## 3. Hypoteser och avfärdade spår

### Hypotes 1 (Falskt spår — osannolik / avfärdad av loggbevis): Driftsättningen av version 2.14.1 kl. 23.41
- **Påstående:** Ändringen "Snabbare utskrift av plocklistan" i version `2.14.1` (`22:41:07Z`) ändrade bryttidsberäkningen eller gjorde att plocklistan tappade beställningar.
- **Vad som talade för:** Tidssambandet — driftsättningen skedde 19 minuter före midnatt och gällde plocklistan.
- **Vad som avfärdar den:** Totalt gjordes **57** `bryttid_kontroll` för `2026-W46` under natten: **35 före** driftsättningen (första kl. `21:04:37Z`, `req-57aba7` under version `2.14.0`) och **22 efter**. Samtliga 57 beräknade exakt samma `bryttid="2026-11-09T00:00:00.000Z"`. Plocklistan innehöll dessutom alla 44 beställningar t.o.m. `b-7457` (före `23:00:00Z`), och alla 7 saknade beställningar (`b-7458` och uppåt) skapades **efter** att jobbet `jobb-plocklista-2026-W46` redan skickat listan till köket.

### Hypotes 2 (Falskt spår — helt avfärdad): Bankens gateway-timeouts kl. 23.52–00.06
- **Påstående:** Störningen hos betaltjänsten gjorde att kunder debiterades utan att deras beställning sparades i ordertjänsten.
- **Vad som talade för:** 12 `bank_gateway_timeout`-varningar och 2 `debitering_avbruten`-fel i `betalning.jsonl` runt midnatt (`22:52:22Z`–`23:05:55Z`).
- **Vad som avfärdar den:** Samtliga 10 påverkade anrop följdes upp via korrelations-id:
  - 2 anrop (`req-906135` för `k-2574`, `req-d8369e` för `k-2112`) avbröts helt utan debitering (`debitering_klar` saknas) och utan sparad beställning.
  - 8 anrop lyckades på försök 2 och sparades korrekt.
  - **6 av de 7 drabbade kunderna** (`k-2764`, `k-2033`, `k-2907`, `k-2450`, `k-2281`, `k-2615`) hade **inga varningar alls**, och alla 7 fick sina beställningar sparade i ordertjänsten.

### Hypotes 3 (Verifierad grundorsak): Tidszonsfel mellan plocklistejobbet (svensk tid) och ordertjänstens bryttid (UTC)
- **Påstående:** Plocklistan körs måndag kl. `00:00` svensk tid (`23:00:00Z` vintertid), medan ordertjänstens `bryttid()` räknar måndag kl. `00:00` i UTC (`01:00` svensk vintertid, `02:00` sommartid). Det skapar ett en timme långt fönster (`00:00`–`01:00` CET) där beställningar fortfarande godkänns efter att plocklistan redan skickats till köket.
- **Vad som bekräftar den:**
  - `jobb-plocklista-2026-W46` loggar `ts="2026-11-08T23:00:00.120Z"` och `schema="måndag 00:00 Europe/Stockholm"`.
  - Alla 7 drabbade beställningar ligger i fönstret `23:03:44Z`–`23:57:48Z` (`00:03`–`00:57` CET), med `bryttid="2026-11-09T00:00:00.000Z"` och `resultat="fore_bryttid"`.
  - Första avvisade anropet (`req-38f553`, `resultat="efter_bryttid"`) kommer kl. `00:04:17Z` (`01:04:17` CET) — precis efter `00:00:00Z`.
  - Koden i `src/leverans.ts:39-41` (`bryttid()`) returnerar `mandagIVecka(vecka)` som skapas med `Date.UTC(ar, 0, 4)` → alltid `00:00:00.000Z` (UTC), aldrig `Europe/Stockholm`.
- **Vad som kunde ha avfärdat den:** Om någon drabbad beställning hade lagts före `23:00:00Z` eller om beställningar hade avvisats redan mellan `23:00Z` och `00:00Z`. Inget sådant finns i loggarna.

---

## 4. Verifiering och regressionstest

- **Återskapande (rött test före rättning):** Regressionstestet `tests/enhet/bryttid.test.ts` skrevs på lägsta möjliga nivå (**enhetstest** på `src/leverans.ts`) och spelade upp händelsen för kunden `k-2764` kl. `2026-11-08T23:11:09.006Z` (`00:11:09` svensk tid), gränsvärdena `23:59:59` / `00:00:00` svensk vintertid samt motsvarande sommartidsgräns i juli (`2026-W28`, UTC+2). Mot koden i drift föll testet (returnerade `true` i stället för `false`).
- **Rättning (grönt efter rättning):** `bryttid()` i `src/leverans.ts` rättades till att beräkna måndag `00:00:00` i tidszonen `Europe/Stockholm` (fungerar både för vintertid UTC+1 och sommartid UTC+2 med `Intl.DateTimeFormat`). Efter rättningen blev samtliga tester i `bryttid.test.ts` och hela testsviten gröna.
- **Val av testnivå:** Enhetsnivå valdes eftersom felet sitter i en ren tidsfunktion (`bryttid` / `arForeBryttid`) med injicerad tidpunkt (`nu: Date`). Ett enhetstest kör på millisekunder och pekar ut exakt rätt funktion vid framtida regression.

---

## 5. Fem varför

1. **Varför fick sju kunder ingen matkasse trots att de betalat?**  
   Beställningarna kom in mellan kl. 00.03 och 00.57 svensk tid, efter att kökets plocklista redan skapats kl. 00.00.
2. **Varför tog ordertjänsten emot beställningarna efter kl. 00.00?**  
   `arForeBryttid()` svarade `true` ända fram till kl. 01.00 svensk vintertid.
3. **Varför låg bryttiden kl. 01.00 i stället för kl. 00.00?**  
   `bryttid()` i `src/leverans.ts` använde `Date.UTC` (midnatt UTC) i stället för `Europe/Stockholm`.
4. **Varför skrev koden midnatt i UTC?**  
   Kravet i `krav/user-stories.md` (US-1:3) sa bara *"söndag kl. 23.59 veckan före leveransveckan"* utan att ange tidszon.
5. **Varför fångade inget befintligt test felet?**  
   Det enda bryttidstestet i `tests/enhet/leverans.test.ts` prövade fredag kl. 12.00 och onsdag kl. 12.00 — mer än två dygn från gränsen.

---

## 6. Åtgärder: Lindra, Bota och Förebygga

| Typ | Åtgärd | Ansvar / Status |
|-----|--------|-----------------|
| **Lindra (begränsa skadan)** | Kontakta de 7 drabbade kunderna (`k-2118`, `k-2764`, `k-2033`, `k-2907`, `k-2450`, `k-2281`, `k-2615`, totalt 7 916,00 kr) och erbjud efterleverans eller återbetalning. | Verksamheten / kundtjänst |
| **Bota (korrigerande)** | Rätta `bryttid()` i `src/leverans.ts` till `Europe/Stockholm` (både CET och CEST) och behåll regressionstestet `tests/enhet/bryttid.test.ts` i CI-sviten. | Klart i repot |
| **Förebygga (förebyggande)** | 1) Förtydliga tidszon (`Europe/Stockholm`) i `krav/user-stories.md` (US-1:3, US-2:4, US-4:2).<br>2) Inventera koden efter samma sorts fel: `src/rabattkoder.ts:33` använder också UTC (`${rabattkod.giltigTill}T23:59:59.999Z`) för rabattkoders utgångsdatum — dokumenterat som ny risk **R14** i `docs/teststrategi.md`.<br>3) Lägg till kontroll av avbokning efter svensk midnatt (US-4:2 använder samma `arForeBryttid()`). | Uppdaterat i `docs/teststrategi.md` |

---

## 7. Uppdatering av riskmatrisen (`docs/teststrategi.md`)

- **R2 (Bryttid):** Uppdaterad med konstaterad incident (9 nov 2026), nu täckt av regressionstest på enhetsnivå för både vintertid (UTC+1) och sommartid (UTC+2) samt gränsvärden sekunden före och på midnatt svensk tid.
- **Ny risk R14 (Rabattkodens utgångstid i UTC vs svensk tid, värde 4 — S=2, K=2):** Samma tidszonsmönster hittades i `src/rabattkoder.ts:33` (`T23:59:59.999Z`), vilket gör att rabattkoder i Sverige gäller en timme in på nästa dag (två timmar på sommaren). Tillagd i `docs/teststrategi.md` som förebyggande fynd.

---

## 8. Vad agenten föreslog och hur det kontrollerades

Subagenten `felsokare` (`.claude/agents/felsokare.md`, enbart läsverktyg) styrde utredningen till att bygga tidslinjen i UTC + svensk tid, rangordna tre hypoteser och inte läsa `src/` förrän loggarna analyserats. Varje siffra (1 177 rader, 7 kunder, 7 916 kr, 57 `bryttid_kontroll`-rader, 10 bankvarnade anrop) verifierades direkt mot `incident/*.jsonl` och med `npm run logg`, och grundorsaken verifierades genom att regressionstestet i `tests/enhet/bryttid.test.ts` först blev rött mot `src/leverans.ts` och sedan grönt efter rättningen.
