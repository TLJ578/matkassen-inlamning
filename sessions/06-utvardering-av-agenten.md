# Sessionslogg 6 · Arbete 6: Utvärdering av agenten och slutverifiering

**Datum:** 2026-12-13  
**Omfattning:** Uppbyggnad av utvärderingssviten i `matning/`, kodbaserade bedömare för testplan och VG-rättning med dolda tester, verifiering av Playwright e2e och fullständig slutkontroll.

## Läge

- `matning/uppgifter.json` innehåller två varianter (`med` och `utan` `/testplan`, där `utan` både sätter `skills: false` och förbjuder läsning av `.claude/`) för US-2 och US-3, samt VG-uppgifterna `frakt` och `moms` på taggen `drift-2.14.1`.
- `matning/bedom-testplan.ts` bedömer varje körning i kod utifrån **form**, **innehåll** och **väg** (inklusive kontroll att `utan`-varianten inte läste `SKILL.md`).
- `matning/bedom-rattning.ts` samt de dolda testerna `matning/dolda/frakt.test.ts` och `matning/dolda/moms.test.ts` är på plats och verifierade.
- `docs/matning.md` dokumenterar upplägg, kriterier, beslutsramverk (`pass@k` / `pass^k`, tumregeln $3 / p_{\text{fel}}$) samt kommandon för att köra live-mätningar i Claude Code.

## Vad som fungerade (med bevis)

- **Dolda tester verifierade mot nuvarande `src/pris.ts`:** både `matning/dolda/frakt.test.ts` och `matning/dolda/moms.test.ts` passerar.
- **Playwright e2e (`npm run test:e2e`):** 4 av 4 kärnflöden passerade på **~1,8 s** (tidigare 14 e2e-tester på ~19,3 s).
- **Hela sviten (`npm test`, `npm run lint`, `npm run typecheck`):** grönt utan fel eller varningar.

## Beslut och öppna punkter före inlämning

- `claude` CLI (Claude Code) fanns inte installerat på `PATH` i denna miljö, så live-körningarna av `npm run matning -- 3` och `npm run matning -- 5 frakt` (och `moms`) har inte körts ännu — inga siffror har fabricerats.
- Kör `npm run matning -- 3 us2`, `npx tsx matning/bedom-testplan.ts`, `npm run matning -- 5 frakt`, `npx tsx matning/bedom-rattning.ts frakt` (samt `moms`) lokalt när Claude Code CLI är tillgängligt, uppdatera tabellen i `docs/matning.md` och mallen, pusha till GitHub för att visa en röd CI-körning, och flytta vid behov taggen `inlamning`.
