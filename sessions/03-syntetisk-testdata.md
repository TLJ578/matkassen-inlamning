# Sessionslogg 3 · Arbete 3: Syntetisk testdata och dataskydd

**Datum:** 2026-12-13  
**Omfattning:** Generator med fördelningar, relationer, kantfall och seed, skillen `/gen-testdata`, datadrivet test, dataskyddsbedömning samt `deny`-regel mot `prod-utdrag/`.

## Läge

- Generatorn `verktyg/testdata.ts` och CLI-skriptet `verktyg/gen-testdata.ts` skapades.
- Skillen `.claude/skills/gen-testdata/SKILL.md` lades till.
- Tre egna kantfall utöver föreläsningens sju lades till med kommenterat ursprung:
  1. Postnummer med inledande och avslutande blanksteg (`" 114 55 "`).
  2. Svenska tecken å/ä/ö i namn (`Åsa Öberg`).
  3. Dubbelt mellanslag i namn (`Förnamn  Efternamn`).
- Datadrivet test `tests/enhet/kunddata.test.ts` (200 syntetiska kunder + 400 beställningar med seed 42) skapades.
- `docs/dataskydd.md` skrevs och `"Read(/prod-utdrag/**)"` lades till under `permissions.deny` i `.claude/settings.json`.

## Vad som fungerade (med bevis)

- **Deterministisk seed:** `npx tsx verktyg/gen-testdata.ts --antal 200 --seed 42` gav exakt samma utfall två gånger i rad: 200 kunder, 20 kantfall (10,0 %), 34 med allergi, 400 beställningar (snabb 53,0 %, vego 30,8 %, familj 16,3 %). Med `--seed 7`: 31 med allergi, snabb 50,2 %, vego 29,0 %, familj 20,8 %.
- **Fel som datan hittade (före rättning):** 6 av 202 tester i `kunddata.test.ts` blev röda — alla sex var kantfall:
  - Rad 10 (`John Andersson, 163 59`), rad 80 (`Inger Johansson,  149 35 `), rad 110 (`186 66`) och rad 180 (` 179 04 `): kastade `OGILTIGT_POSTNUMMER` (bryter mot US-3 / verksamheten p. 2).
  - Rad 20 (`Mohamed, 16016`) och rad 120 (`Monica, 16424`): kraschade med `TypeError: Cannot read properties of undefined (reading 'toUpperCase')` i `etikett()` (bryter mot US-3:6 / verksamheten p. 3).
- **Efter rättning i `src/kunder.ts`:** Alla 202 tester i `kunddata.test.ts` (och hela sviten på 255 tester) är gröna, och `npm run lint` + `npm run typecheck` passerar.
- Ingen fil i `prod-utdrag/` lästes under arbetet.

## Beslut

- Satte kantfallsandelen till 10,0 % (var tionde kund, 20 av 200) så att alla 10 kantfallstyper garanterat förekommer två gånger vid 200 kunder (väl över kravet ≥5 %).
- Använde `.replace(/\s+/g, '')` för postnummer och `.trim().split(/\s+/)` i `etikett()` för att även hantera inledande/avslutande blanksteg och dubbla mellanslag.
- Behöll `testdata/` i `.gitignore` så att bara generatorn och seeden versioneras, inte den genererade JSON-filen.

## Vad som återstår

- Arbete 4: Skriva om de 3 tautologiska testerna (med bevis genom att bryta koden), köra mutationstest före/efter, samt diagnostisera och åtgärda/karantänsätta de 3 instabila testerna.
