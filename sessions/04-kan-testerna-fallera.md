# Sessionslogg 4 · Arbete 4: Kan testerna fallera?

**Datum:** 2026-12-13  
**Omfattning:** Omskrivning och verifiering av de tre tautologiska testerna, mutationstest med StrykerJS före/efter, samt mätning, diagnos och rättning av de tre instabila testerna.

## Läge

- Samtliga tre tester som inte kunde bli röda är omskrivna och bevisat kunna fallera genom att koden bröts och återställdes.
- Kompletterande tester i `tests/enhet/pris-mutanter.test.ts` höjde mutationspoängen på `src/pris.ts` från 46,43 % till 96,88 %.
- Samtliga tre instabila tester i `tests/instabila/` har mätts före och efter, diagnostiserats, rättats och flyttats till `tests/enhet/`.
- Karantänsregler och avslutade ärenden dokumenterades i `docs/karantan.md`.

## Vad som fungerade (med bevis)

### 1. Omskrivna tautologier (bevis: bryta koden → rött)
- `tests/enhet/pris.test.ts` (`noll kassar går inte att beställa`): bröt `src/pris.ts:31` (`if (false)`) → testet blev rött (`expected [Function] to throw an error`).
- `tests/enhet/pris.test.ts` (`en vegokasse summeras till 608 kr, varav 65,14 kr moms`): bröt `src/pris.ts:71` (`attBetalaOre = 0`) → testet blev rött (`expected 0 to deeply equal 60800`, `momsOre: 0`).
- `tests/enhet/bestallningar.test.ts` (`kunden debiteras beloppet att betala när beställningen läggs`): bröt `src/bestallningar.ts:48` (`debitera(..., 0)`) → testet blev rött (`expected beloppOre 0 to deeply equal 60800`).

### 2. Mutationstest (`npm run test:mutation` på `src/pris.ts`)
- **Före (startläge):** **46,43 %** (`26` dödade, `27` överlevande, `3` utan täckning).
- **Efter (`pris-mutanter.test.ts`):** **96,88 %** (`62` dödade, `2` överlevande, `0` utan täckning).
- **Medvetet kvarlämnade mutanter:** `src/pris.ts:18` (`namn: ""` för Snabbkassen) och `src/pris.ts:20` (`namn: ""` för Familjekassen) — motsvarar låg risk R13 (värde 1) i `docs/teststrategi.md`.

### 3. Instabila tester (`npm run upprepa -- 20`)
- `avisering.test.ts` (orsak: fast väntan `120 ms` mot `60–140 ms`): **3 av 20 röda (15 %)** före → **0 av 20 (0 %)** efter rättning med synkron `Aviserare`-dubblett.
- `betalning.test.ts` (orsak: `SimuleradBetaltjanst` 15 % slumpfel): **5 av 20 röda (25 %)** före → **0 av 20 (0 %)** efter deterministisk `felandel: 0` respektive `felandel: 1`.
- `kundregister.test.ts` (orsak: delat globalt `standardregister`): **0 av 20** i fast ordning men **12 av 20 röda (60 %)** med `--sequence.shuffle` före → **0 av 20 (0 %)** även med `--sequence.shuffle` efter isolering med nytt `Kundregister` per test.

## Beslut

- Valde att inte jaga 100 % mutationspoäng genom att låsa visningsnamn (`Snabbkassen`, `Familjekassen`), eftersom riskmatrisen redan klassar R13 som värde 1.
- Rättade alla tre instabila tester direkt i stället för att lämna något i aktiv karantän, och dokumenterade karantänsreglerna (max 14 dagar) och mätresultaten i `docs/karantan.md`.

## Vad som återstår

- Arbete 5: Rätta `src/leverans.ts` mot rött regressionstest (`tests/enhet/bryttid.test.ts`), uppdatera riskmatrisen och checka in incidentanalysen + subagenten `felsokare`.
- Arbete 6: Utvärdera agenten, verifiera e2e i Playwright, tagga `inlamning` och fylla i PDF-mallen.
