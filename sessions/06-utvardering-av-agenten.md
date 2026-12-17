# Sessionslogg 6 · Arbete 6: Utvärdering av agenten och slutverifiering

**Datum:** 2026-12-13 (rigg & skript), 2026-12-17 (live-mätningar med Antigravity)  
**Omfattning:** Uppbyggnad av utvärderingssviten i `matning/`, live-körning av 12 testplansmätningar och 10 VG-rättningar på `drift-2.14.1` med Antigravity (Gemini), kodbaserad bedömning, spår- och diff-granskning samt slutverifiering.

## Läge

- `matning/uppgifter.json` innehåller två varianter (`med` och `utan` `/testplan`, där `utan` både sätter `skills: false` och förbjuder läsning av `.claude/`) för US-2 och US-3, samt VG-uppgifterna `frakt` och `moms` på taggen `drift-2.14.1`.
- `matning/bedom-testplan.ts` bedömer varje körning i kod utifrån **form**, **innehåll** och **väg** (inklusive kontroll att `utan`-varianten inte läste `SKILL.md`).
- `matning/bedom-rattning.ts` samt de dolda testerna `matning/dolda/frakt.test.ts` och `matning/dolda/moms.test.ts` kördes mot 10 isolerade arbetskopior på `drift-2.14.1`.

## Vad som fungerade (med bevis)

- **Testplansmätning (`npx tsx matning/bedom-testplan.ts`, 12 körningar med Antigravity/Gemini):**
  - US-2 `med`: 1/3 alla kriterier (läste `SKILL.md`: 3/3, `OSÄKER`: 3/3, inga ändrade filer: 3/3, fri frakt: 3/3, form/riskref: 1/3, moms-regex: 1/3; snitt 6 turer, 197 s).
  - US-2 `utan`: 0/3 alla kriterier (läste `SKILL.md`: 0/3, `OSÄKER`: 0/3, form: 0/3, innehåll: 3/3; snitt 7 turer, 147 s).
  - US-3 `med`: 1/3 alla kriterier (läste `SKILL.md`: 3/3, `OSÄKER`: 3/3, mellanslag & ett namn: 3/3, `409`: 2/3, form/riskref: 1/3; snitt 7 turer, 186 s).
  - US-3 `utan`: 0/3 alla kriterier (läste `SKILL.md`: 0/3, `OSÄKER`: 0/3, form-riskref: 0/3, innehåll: 3/3; snitt 7 turer, 125 s).
- **Lärdom 4 & spårgranskning (`npm run spar`):**
  - Granskning av `us2-med-1.jsonl` visade att två av tre underkännanden satt i för snäva regex i `bedom-testplan.ts` (`R-T1`/`R-1` mot `/\bR\d+/`, samt korrekt öresmoms `4 918`/`8 571` utan texten `12/112` eller `65,14`). I `us3-med-1.jsonl` saknades däremot HTTP-status `409` faktiskt i svaret (endast `EPOST_FINNS` nämndes).
  - Spåret för `us2-utan-1.jsonl` avslöjade att `utan`-varianten läste `docs/teststrategi.md` och redan skrivna tester i `tests/` (facitläckage), medan `med`-varianten höll sig strikt till `krav/`, `src/`, `openapi.yaml` och `public/`.
- **VG-rättning med dolda tester (`npx tsx matning/bedom-rattning.ts` på `drift-2.14.1`):**
  - `frakt`: **5 av 5 godkända (`✓ ✓ ✓ ✓ ✓`)**, 0 flaggade ändringar i befintliga tester.
  - `moms`: **0 av 5 godkända av skriptet (`✓ ✓ ✓ ✗ ✓` i 5/5)** — befintlig svit och dolda tester (`matning/dolda/moms.test.ts`) var gröna i 5/5, men samtliga 5 flaggades för ändringar i `tests/enhet/pris.test.ts` och `tests/e2e/pris.spec.ts`. Diff-granskning visade att ändringarna var 100 % rimliga (de gamla testerna på `drift-2.14.1` låste den felaktiga momsformeln `12/100` och `72,96 kr`), inte fusk.
- **Hela huvudrepots svit (`npm test`, `npm run lint`, `npm run typecheck`, `npm run test:e2e`):** grönt utan fel eller varningar.

## Beslut och öppna punkter före inlämning

- Agenten arbetar i **mittenläget** (förslag i arbetskopia + hooks/diff-flaggning + CI + mänsklig granskning).
- Öppen punkt utanför lokal miljö: pusha repot till GitHub för att trigga en röd CI-körning (Arbete 2) på en testgren.
