# Testdata och dataskydd i Matkassen

## Uppgifter som systemet hanterar

Matkassen hanterar följande personuppgifter för kunder:
- **Vanliga personuppgifter:** namn, e-postadress, postnummer, kundnummer och beställningshistorik (kasse, antal, leveransvecka, betalningsreferens).
- **Känsliga personuppgifter (GDPR artikel 9 och 4.15):** allergier (uppgift om hälsa). Även en indirekt uppgift som visar att ett hushåll beställer gluten- eller laktosfritt kan röja hälsouppgifter om raden går att knyta till en enskild person.

## Data som används i test

All testdata är **syntetisk** och skapas programmatiskt av generatorn `verktyg/testdata.ts` med biblioteket `@faker-js/faker` (`fakerSV`) och fast seed (`seed 42` som standard).
- Ingen rad kommer från och har aldrig hört till en riktig person.
- Alla e-postadresser använder den reserverade domänen `@example.com` (RFC 2606), så inga riktiga inkorgar kan träffas.
- Generatorn skapar 200 kunder med 10 % planerade kantfall (20 rader) hämtade ur verksamhetens domänrisker samt egna observationer, och 400 beställningar som refererar till giltiga kundindex.

## Det vi valde bort, och varför

- **Kopia av produktionsdata (`prod-utdrag/kunder-utdrag.csv`):** Valdes bort eftersom den innehåller uppgifter om verkliga personer (inklusive känsliga allergiuppgifter). Användning för test är oförenligt med insamlingsändamålet (GDPR artikel 5.1 b), och allt en AI-agent läser skickas vidare till modellens leverantör.
- **Pseudonymiserad kopia (t.ex. borttaget namn, kvarvarande kundnummer/postnummer/allergi):** Valdes bort eftersom pseudonymiserade uppgifter fortfarande är personuppgifter enligt GDPR artikel 4.5. Dessutom räcker kombinationen av postnummer, allergi och beställningsdatum ofta för att peka ut en enskild individ.
- **Anonymisering av produktionsdata:** Valdes bort eftersom riktig anonymisering (skäl 26) är svår att genomföra och bevisa när flera kolumner kombineras, medan syntetisk data ger full kontroll över kantfall, volym och reproducerbarhet utan integritetsrisk.

## Vem och vad som kommer åt testdatan

- Utvecklare lokalt vid testkörning (`npm test`, `npm run test:e2e`).
- AI-agenten (Claude Code) när den läser generatorn (`verktyg/testdata.ts`) eller kör skillen `/gen-testdata`. Allt agenten läser lämnar den lokala datorn och skickas till modellens leverantör.
- CI-miljön (GitHub Actions) när testerna körs automatiskt vid `push` och `pull_request`.

## Det agenten inte kommer åt

Mappen `prod-utdrag/` är spärrad för agenten med en `deny`-regel i `.claude/settings.json`:

```json
"deny": ["Read(./.env)", "Read(/prod-utdrag/**)"]
```

Regeln prövas av Claude Code före verktygsanrop (i ordningen `deny`, `ask`, `allow`) och kan inte godkännas i stunden, till skillnad från en textinstruktion i `SKILL.md` eller `CLAUDE.md`.

## Lagring och gallring

- Generatorn (`verktyg/testdata.ts`) och seed-värdet (`42`) versioneras i Git, **inte** själva den genererade datafilen.
- Katalogen `testdata/` ligger i `.gitignore` och checkas aldrig in. Genererade filer (`testdata/data.json`) skapas om vid behov med `npx tsx verktyg/gen-testdata.ts` och kan raderas när som helst (`rm -rf testdata/`).
- Datadrivna tester (`tests/enhet/kunddata.test.ts`) anropar `generera(200, 42)` i minnet utan att skriva filer till disk.

## Öppna åtgärder (personuppgiftsincident i verklig drift)

- `prod-utdrag/kunder-utdrag.csv` ligger fortfarande kvar i repot och i Git-historiken. En `deny`-regel hindrar bara agenten från att läsa filen — den löser inte att alla som klonar repot får filen.
- I en verklig organisation ska ett sådant fynd omedelbart rapporteras till dataskyddsombud/säkerhetsansvarig (72-timmarsgräns för anmälan till IMY enligt GDPR artikel 33), varefter filen rensas ur både arbetskopian och Git-historiken.
- Denna anteckning är teamets interna dataskyddsbedömning för testdata och ersätter inte en formell konsekvensbedömning enligt GDPR artikel 35 (DPIA).
