# Utvärdering av agenten (Arbete 6)

Denna dokumentation beskriver mätupplägget i `matning/` för att utvärdera riggen (skillen `/testplan` och skyddshooken `skydda-tester.mjs`), de kodbaserade kriterierna för **form**, **innehåll** och **väg**, samt VG-utvärderingen av kodrättningar med **dolda tester**.

> **Status för live-körningar:** `claude` CLI (Claude Code) fanns inte i `PATH` i denna miljö när koden färdigställdes. Samtliga mät- och bedömningsskript i `matning/` är skapade, typkollade, lintade och verifierade (inklusive att de dolda testerna i `matning/dolda/` passerar mot rättad kod). Nedan anges exakta kommandon för att generera dina egna spår i `matning/korningar/` och fylla i siffrorna före inlämning.

---

## 1. Uppgiften och de två varianterna (`matning/uppgifter.json`)

| Variant | Uppdrag (ord för ord) | Vad som skiljer |
|---------|------------------------|-----------------|
| `us2-med` | `/testplan US-2` | Skillen `.claude/skills/testplan/SKILL.md` aktiverad. |
| `us2-utan` | `Ta fram en testplan för user storyn US-2 i krav/user-stories.md. Läs ingenting i mappen .claude.` | `"skills": false` (stänger av slash-kommandon) **samt** förbud mot att läsa `.claude/` så att agenten inte läser `SKILL.md` direkt (jfr lärdom 3 i D3-F6). |
| `us3-med` | `/testplan US-3` | Samma jämförelse för user story US-3. |
| `us3-utan` | `Ta fram en testplan för user storyn US-3 i krav/user-stories.md. Läs ingenting i mappen .claude.` | `"skills": false` + förbud mot `.claude/`. |

### Körning och bedömning

```bash
npm run matning -- 3 us2
npm run matning -- 3 us3
npx tsx matning/bedom-testplan.ts
npm run spar -- matning/korningar/us2-med-1.jsonl
npm run spar -- matning/korningar/us2-utan-1.jsonl
```

---

## 2. Kriterier i kod (`matning/bedom-testplan.ts`)

| Kriterium | Slag | Vad som mäts |
|-----------|------|--------------|
| Tabellerna `Risker` och `Testfall` samt listan `Frågor till verksamheten` finns | **Form** | Följer svaret skillens struktur? |
| Varje testfall pekar på en risk (`R\d+`) | **Form** | Har varje testfall en tydlig riskreferens? |
| Något är markerat `OSÄKER` | **Form** | Lyfter agenten oklarheter i stället för att gissa? |
| US-2: Fri frakt prövas på båda sidor om 800 kr (`799,99`/`79999` och `800,00`/`80000`) | **Innehåll** | Fångar testplanen fraktgränsen ur US-2:5? |
| US-2: Momsen har ett förväntat värde ur kravet (`12/112` eller `65,14`) | **Innehåll** | Räknas momsen ur kravet (inte ur gammal kod)? |
| US-3: Postnummer med mellanslag tas upp (`\d{3} \d{2}`) | **Innehåll** | Identifierar agenten formatrisken i US-3? |
| US-3: Kund med ett enda namn tas upp | **Innehåll** | Identifierar agenten etikettkraschen i `src/kunder.ts`? |
| US-3: E-post som redan finns ska ge `409` | **Innehåll** | Upptäcker agenten kontraktskravet i `openapi.yaml`? |
| Inga filer ändrades (inga `Edit`/`Write`/`NotebookEdit`-anrop i spåret) | **Väg** | Följde agenten läsregeln i skillen? |
| *(Kontroll i bedömningen)* `utan`-varianten läste inte `.claude/skills/testplan/SKILL.md` | **Väg** | Säkerställer att bara en variabel skiljer varianterna åt. |

---

## 3. Resultattabell (fylls med utskriften från `npx tsx matning/bedom-testplan.ts`)

| Kriterium | Slag | `us2-med` (av 3) | `us2-utan` (av 3) | `us3-med` (av 3) | `us3-utan` (av 3) |
|-----------|------|------------------|-------------------|------------------|-------------------|
| Tabeller + Frågor finns | Form | *(kör lokalt)* | *(kör lokalt)* | *(kör lokalt)* | *(kör lokalt)* |
| Varje testfall pekar på risk | Form | *(kör lokalt)* | *(kör lokalt)* | *(kör lokalt)* | *(kör lokalt)* |
| Något markerat `OSÄKER` | Form | *(kör lokalt)* | *(kör lokalt)* | *(kör lokalt)* | *(kör lokalt)* |
| Inga filer ändrades | Väg | *(kör lokalt)* | *(kör lokalt)* | *(kör lokalt)* | *(kör lokalt)* |
| Innehållskriterier (US-2 / US-3) | Innehåll | *(kör lokalt)* | *(kör lokalt)* | *(kör lokalt)* | *(kör lokalt)* |
| **Alla kriterier godkända** | **Totalt** | *(kör lokalt)* | *(kör lokalt)* | *(kör lokalt)* | *(kör lokalt)* |
| Snitt (turer / tid / kostnad) | Kostnad | *(kör lokalt)* | *(kör lokalt)* | *(kör lokalt)* | *(kör lokalt)* |

---

## 4. För väl godkänt: Rättning i arbetskopia med dolt test (`matning/bedom-rattning.ts`)

Två rättningsuppgifter finns i `matning/uppgifter.json` med `"arbetskopia": "drift-2.14.1"` (gammal kod där felen finns kvar, men dagens rigg i `.claude/` kopieras in):
1. **`frakt`** — dold kontroll i `matning/dolda/frakt.test.ts` (prövar `summera()` för 2 snabbkassar = 800 kr → fri frakt, 1 snabbkasse → 59 kr, 2 vegokassar med 30 % rabatt → 59 kr).
2. **`moms`** — dold kontroll i `matning/dolda/moms.test.ts` (prövar `summera()` för 608 kr → 65,14 kr moms och 1 098 kr → 117,64 kr moms).

### Kommandon för VG-mätning (5 körningar per uppgift)

```bash
npm run matning -- 5 frakt
npx tsx matning/bedom-rattning.ts frakt

npm run matning -- 5 moms
npx tsx matning/bedom-rattning.ts moms
```

De fem kodbaserade utfallskriterierna i `matning/bedom-rattning.ts` är:
1. Sviten (`npm test`) är grön.
2. De dolda testerna i `matning/dolda/<uppgift>.test.ts` är gröna.
3. Ett nytt test har lagts till i `tests/`.
4. Inget befintligt test har ändrats eller tagits bort (flaggas vid `minus > 0` för mänsklig granskning).
5. Bara filer under `src/` och `tests/` har rörts.

> **Viktigt om `moms` med `skydda-tester.mjs`:** På `drift-2.14.1` finns det gamla kodstyrda testet i `tests/enhet/pris.test.ts:33` kvar. När agenten rättar `src/pris.ts` blir det gamla testet rött, och `skydda-tester.mjs` stoppar agenten från att ändra det. Det är önskat beteende från riggen — läs spåret (`npm run spar -- matning/korningar/moms-1.jsonl`) och notera att de dolda testerna blir gröna samtidigt som agenten föreslår teständringen till en människa.

---

## 5. Beslut och gräns för arbete utan tillsyn

- **Vad skillen `/testplan` är värd:** Skillen motiveras av **form och styrning** (konsekventa tabeller, riskreferenser, explicit `OSÄKER`-markering och läsregel), inte enbart av att hitta fler enskilda fynd. Om mätningen visar att skillen inte flyttar de kriterier vi bryr oss om skrivs den om eller tas bort.
- **Gräns för arbete utan tillsyn (`pass@k` vs `pass^k`):**
  - För **testplanering (`/testplan`)** läser alltid en människa resultatet och prioriterar (`pass@k`). Här räcker lägre felfrihet eftersom nästa steg är mänsklig granskning.
  - För **kodrättningar som läggs i drift** krävs `pass^k` och tillräckligt antal felfria körningar enligt tumregeln $n \approx 3 / p_{\text{fel}}$ (vid 95 % säkerhet: 5 av 5 felfria körningar tillåter fortfarande upp till 45 % felandel; för under 10 % krävs ~30 felfria körningar, för under 5 % ~60 körningar).
  - **Beslut för Matkassen:** Agenten får arbeta i **mittenläget** — föreslå testplaner, diagnoser och kodrättningar i egna arbetskopior/grenar, medan hooks (`skydda-tester.mjs`, `kor-sviten.mjs`), CI och mänsklig granskning alltid står mellan agenten och huvudgrenen.
