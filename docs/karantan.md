# Karantän för instabila tester

Denna fil styr hanteringen av instabila (flaky) tester i Matkassen. Ett instabilt test löses aldrig genom att "köra om" det — det mäts (20 körningar med `npm run upprepa`), diagnostiseras i bestämd ordning, och blir antingen **rättat** eller **satt i karantän** med orsak, ansvarig och senaste åtgärdsdatum.

## Regler för karantän

- Ett test får bara placeras i karantän efter att dess felfrekvens har mätts och en diagnos finns.
- Ett test får ligga i karantän i **högst 14 dagar**.
- Testet körs fortfarande separat (`npm run test:instabila`) för spårbarhet, men stoppar inte kodändringar eller agentens `Stop`-hook.
- När åtgärdsdatumet passerar ska testet antingen vara rättat och återinfört i `tests/enhet/` eller borttaget med dokumenterat skäl i `docs/teststrategi.md`.

## Aktiva tester i karantän

| Test | Orsak | Röda av 20 | Ansvarig | Åtgärdas senast |
|------|-------|-----------|----------|-----------------|
| *(Inga aktiva tester i karantän — samtliga tre instabila tester har diagnostiserats, rättats och flyttats tillbaka till `tests/enhet/`)* | – | – | – | – |

## Avslutade ärenden (tidigare i `tests/instabila/`)

| Testfil | Orsak | Uppmätt före | Åtgärd | Uppmätt efter | Status |
|---------|-------|--------------|--------|---------------|--------|
| `avisering.test.ts` | **Tid (race condition):** väntade fast tid (`120 ms`) på asynkron avisering med slumpad fördröjning `60–140 ms`. | `3 av 20` (15 %) | Ersatte `SimuleradAviserare` + `vanta(120)` med en synkron testdubblett (`Aviserare`) som sparar meddelandet direkt. | `0 av 20` (0 %) | Rättat och flyttat till `tests/enhet/avisering.test.ts` |
| `betalning.test.ts` | **Externt beroende:** använde `SimuleradBetaltjanst()` med standard `felandel: 0.15` (15 % slumpfel). | `5 av 20` (25 %) | Injektion av deterministisk `felandel: 0` för lyckat flöde samt separat test med `felandel: 1` för felfallet (`BETALTJANST_SVARAR_INTE`). | `0 av 20` (0 %) | Rättat och flyttat till `tests/enhet/betalning.test.ts` |
| `kundregister.test.ts` | **Delat tillstånd:** tre tester delade globala `standardregister`; test 2 och 3 krävde att test 1 körts först. | `0 av 20` normal, **`12 av 20` (60 %)** med `--sequence.shuffle` | Varje test skapar nu sitt eget `new Kundregister()` via en hjälpfunktion `registerMedAnna()`. | `0 av 20` normal & `0 av 20` med `--sequence.shuffle` | Rättat och flyttat till `tests/enhet/kundregister.test.ts` |
