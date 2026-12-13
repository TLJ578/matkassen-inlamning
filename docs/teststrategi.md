# Teststrategi för Matkassen

Denna teststrategi beskriver vad som testas i Matkassen, varför det prioriteras, vilka tekniker som används och vad som medvetet väljs bort. Strategin bygger på kraven i `krav/user-stories.md`, API-kontraktet i `openapi.yaml`, en genomgång av alla fyra user stories (US-1 till US-4) med skillen `/testplan` samt verksamhetens åtta domänpunkter.

## Utgångsläge (före ändringar)

- **Tester:** 29 gröna tester (Enhet: 11 / 38 %, Integration: 4 / 14 %, E2e: 14 / 48 %).
- **Täckning (`npm run test:tackning`):** 66,52 % satser, 51,17 % grenar, 74,00 % funktioner, 71,92 % rader. `rabattkoder.ts` har bara 20 % radtäckning; `pris.ts` har 95,65 % radtäckning trots två kända fel i koden (fraktgränsen och momsformeln).
- **Mutationspoäng (`npm run test:mutation` på `src/pris.ts`):** 46,43 % (26 dödade, 27 överlevande, 3 utan täckning).
- **Regel i Arbete 1:** Inga fel i `src/` rättas ännu. Ett fel rättas först när det finns ett rött test i repot.

---

## Riskmatris

Skala: **Sannolikhet (S)** 1 = osannolik, 2 = möjlig, 3 = trolig. **Konsekvens (K)** 1 = liten, 2 = kännbar, 3 = allvarlig. **Värde = S × K**.

| Id | Krav | Område | Risk: vad kan gå fel, för vem och hur märks det | S | K | Värde | Källa | Skäl till bedömningen |
|----|------|--------|--------------------------------------------------|---|---|-------|-------|-----------------------|
| **R1** | US-2:6 | Data | Momsen på kvittot räknas som 12 % ovanpå beloppet i stället för 12/112 av beloppet inklusive moms. Kund och bokföring får fel momsbelopp; inget kraschar. | 3 | 3 | **9** | Agenten, verksamheten (p. 4) | Samma formel körs på varje kvitto och ger bokföringsfel för alla kunder. Befintliga tester kopierar kodens felaktiga formel. |
| **R2** | US-1:3, US-4:2 | Teknik | Beställning eller avbokning tas emot efter bryttiden (svensk tid vs UTC, sommar-/vintertid) efter att plocklistan skapats måndag kl. 00.00 svensk tid. Kunden betalar men kassen packas inte. *(Inträffade 9 nov 2026: 7 kunder, 7 916 kr — nu rättad och täckt av regressionstest `tests/enhet/bryttid.test.ts`.)* | 3 | 3 | **9** | Agenten, verksamheten (p. 1, p. 8), incident 2026-11-09 | Tidszon saknades i kravet och ~1/3 av beställningarna kommer söndag kväll. Regressionstest prövar nu både CET och CEST på sekunden kring midnatt. |
| **R3** | US-2:5 | Data | Frakt på 59 kr tas ut vid exakt 800,00 kr trots att kravet säger 800 kr eller mer. Kunden betalar 59 kr för mycket på kvittot utan larm. | 3 | 2 | **6** | Agenten, verksamheten (p. 5) | Regeln har en exakt gräns (`>` vs `>=`), inget test ligger på 800 kr och den vanligaste beställningen (2 snabbkassar) kostar exakt 800 kr. |
| **R4** | US-1:4 | Teknik | Betaltjänsten svarar långsamt eller inte alls, så kunden debiteras utan att beställning skapas eller debiteras dubbelt. | 2 | 3 | **6** | Agenten, verksamheten (p. 7) | Externt beroende utanför Matkassens kontroll; kunden står utan både pengar och matkasse. |
| **R6** | US-3:1–3 | Data | Riktiga postnummer skrivna med mellanslag (`114 55`) eller på gränsen av leveransområdet (`10000`, `19999`) avvisas. Kunden kan inte registrera sig. | 3 | 2 | **6** | Agenten, verksamheten (p. 2) | De flesta svenska kunder skriver postnummer med mellanslag, och koden kräver exakt `^\d{5}$`. |
| **R7** | US-3:6 | Teknik | Etikettutskrift kraschar eller visar fel för kunder med ett enda namn (`Björk`), dubbelnamn eller flerdelat efternamn (`von Essen`). Köket kan inte märka kassen. | 3 | 2 | **6** | Agenten, verksamheten (p. 3) | Koden delar strängen på mellanslag och anropar `efternamn.toUpperCase()` utan kontroll på längd, vilket kraschar vid ett ord. |
| **R8** | US-3:5 | Säkerhet | Allergier (känsliga hälsouppgifter enligt GDPR artikel 9) hamnar i loggar, testdata eller i AI-agentens kontext, eller tappas bort vid beställning. | 2 | 3 | **6** | Verksamheten (p. 6), eget fynd | Lagkrav och personskydd; dessutom ligger `prod-utdrag/kunder-utdrag.csv` kvar i repot och allergifält saknas på webbsidan. |
| **R10** | US-4:3 | Teknik | Att avboka en redan avbokad beställning ger ny återbetalning eller fel status. Matkassen förlorar pengar. | 2 | 3 | **6** | Agenten | Tillståndsövergång i `avboka()` har låg täckning (rader 74–81 i `bestallningar.ts` är helt otäckta). |
| **R5** | US-2:2–4 | Data | Rabattkod (`VALKOMMEN20`, `HOST10`, `SOMMAR15`) ger rabatt flera gånger, accepteras efter utgångsdatum eller ger fel felkod. | 2 | 2 | **4** | Agenten | Flera villkor i kombination och bara 20 % radtäckning i `rabattkoder.ts`. |
| **R9** | US-3:4 | Teknik | Registrering med redan använd e-postadress returnerar fel HTTP-statuskod (400 i stället för kontraktets 409) eller tillåter dubbletter med stora/små bokstäver. | 2 | 2 | **4** | Agenten | Kontraktsavvikelse mot `openapi.yaml` drabbar integrerande klienter. |
| **R11** | US-1:2 | Data | Ogiltigt antal kassar (0, negativt, 4, decimaltal) avvisas inte med `OGILTIGT_ANTAL`. | 2 | 2 | **4** | Agenten | Befintligt enhetstest för 0 kassar ligger i en `try/catch` utan garanti att fel kastas. |
| **R12** | US-3:2 | Användning | Ett felmeddelande på webbsidan hjälper inte kunden att rätta sitt fel. | 2 | 1 | **2** | Agenten | Kunden kan oftast se fältet själv; låg affärsskada per enskilt felmeddelande. |
| **R13** | US-2 | Användning | En kasse har felstavat eller tomt visningsnamn i listan. | 1 | 1 | **1** | Agenten | Syns direkt vid minsta manuell titt, kostar inget och rättas på en minut. |
| **R14** | US-2:4 | Teknik | Rabattkodens sista giltighetsdag i `src/rabattkoder.ts:33` beräknas i UTC (`T23:59:59.999Z`) i stället för svensk tid, så koden gäller en timme in på nästa dag (två timmar sommartid). *(Förebyggande fynd efter incidenten 2026-11-09.)* | 2 | 2 | **4** | Förebyggande incidentanalys (Arbete 5) | Samma tidszonsmönster som orsakade incidenten i `leverans.ts`; kravet saknar tidszon för utgångsdatum. |

### Prioriteringsfördelning per risknivå

- **Hög risk (värde 6–9):** 8 risker (`R1`, `R2`, `R3`, `R4`, `R6`, `R7`, `R8`, `R10`) — testas först och noggrant (normalfall, gränser, felfall).
- **Medelrisk (värde 3–4):** 4 risker (`R5`, `R9`, `R11`, `R14`) — regler, kombinationer, tidszoner och kontrakt testas.
- **Låg risk (värde 1–2):** 2 risker (`R12`, `R13`) — testas minimalt (1 e2e-test för felvisning) eller inte alls.

---

## Gränsvärden för regler med gränser

| Regel | Krav | Risk | Gränsvärden (markerade) |
|-------|------|------|-------------------------|
| Fri frakt från 800 kr efter rabatt | US-2:5 | R3 | **799,99 kr** (`79999` öre → frakt `5900`), **800,00 kr** (`80000` öre → frakt `0`), **800,01 kr** (`80001` öre → frakt `0`) |
| Antal kassar (1–3 heltal) | US-1:2 | R11 | **0** (`OGILTIGT_ANTAL`), **1** (giltigt), **3** (giltigt), **4** (`OGILTIGT_ANTAL`), **1,5** (`OGILTIGT_ANTAL`) |
| Postnummer i leveransområde (10–19) | US-3:3 | R6 | **09999** (`UTANFOR_LEVERANSOMRADE`), **10000** (giltigt), **19999** (giltigt), **20000** (`UTANFOR_LEVERANSOMRADE`) |
| Rabattprocent (0–100 %) | US-2:2 | R5 | **-1** (`OGILTIG_RABATT`), **0** (0 öre), **100** (hela delsumman), **101** (`OGILTIG_RABATT`) |
| Bryttid (söndag kl. 23.59 svensk tid / plocklista måndag 00.00 svensk tid) | US-1:3, US-4:2 | R2 | **23.59.59 svensk tid** (tillåtet), **00.00.00 svensk tid** (`BRYTTID_PASSERAD`) — både vintertid (UTC+1) och sommartid (UTC+2) |
| Rabattkodens sista giltighetsdag | US-2:4 | R5 | `SOMMAR15`: **2026-08-31 23:59:59** (giltig), **2026-09-01 00:00:00** (`RABATTKOD_UTGANGEN`) |

---

## Prioriterade testfall

Alla förväntade resultat är uträknade för hand ur `krav/user-stories.md` och `openapi.yaml` (testorakel), aldrig tagna från koden. Varje risk testas på **lägsta möjliga nivå där felet syns** (fyllt i Arbete 2).

### Val av testnivå per risk

| Risk | Vald nivå | Skäl |
|------|-----------|------|
| R1, R3, R5, R7, R11 | **Enhet** | Rena beräkningar och sträng-/affärsregler utan nätverk; körs på millisekunder. |
| R2 | **Enhet + Integration** | Tidszons- och bryttidsregeln testas med injicerad klocka på enhetsnivå; att API:et svarar `409 BRYTTID_PASSERAD` verifieras på integrationsnivå. |
| R4, R9 | **Integration** | Samspelet med betaltjänsten (testdubblett, HTTP 502 + tom plocklista) och HTTP-statuskod `409 EPOST_FINNS` syns först över HTTP-kontraktet. |
| R6 | **Enhet + Integration** | Postnummervalidering och mellanslag prövas på enhetsnivå (inkl. datadrivet test) och kontraktsfel `400` på integrationsnivå. |
| R8 | **Behörighetsregel (deny) + Enhet** | Agentens åtkomst till `prod-utdrag/` stoppas med `deny`-regel; allergier i syntetisk testdata prövas på enhetsnivå. |
| R10 | **Enhet + Integration + E2e (1 flöde)** | Tillstånd och idempotent återbetalning testas på enhet/integration; tvåstegsflödet på sidan har ett e2e-test. |
| Kritiska användarflöden (4 st) | **E2e** | Visar att formulär, API, betalning, kvitto och felvisning hänger ihop i webbläsaren. De 8 pristesterna i `tests/e2e/pris.spec.ts` och 3 duplicerade felmeddelandetester togs bort eftersom samma regler täcks snabbare på enhets- och integrationsnivå. |

### A. Moms och prisberäkning (gränsvärden + orakel ur krav)

| Id | Risk | Teknik | Nivå | Indata | Förväntat resultat (ur kravet) |
|----|------|--------|------|--------|-------------------------------|
| TF-1.1 | R1 | Orakel ur krav | **Enhet** | 1 snabbkasse (400 kr), 0 % rabatt | `delsummaOre: 40000`, `fraktOre: 5900`, `attBetalaOre: 45900`, `momsOre: 4918` (45900 × 12 / 112) |
| TF-1.2 | R1 | Orakel ur krav | **Enhet** | 1 vegokasse (549 kr), 0 % rabatt | `delsummaOre: 54900`, `fraktOre: 5900`, `attBetalaOre: 60800`, `momsOre: 6514` (60800 × 12 / 112) |
| TF-1.3 | R1, R3 | **Gränsvärde** | **Enhet + E2e** | 2 snabbkassar (800 kr), 0 % rabatt | `delsummaOre: 80000`, `fraktOre: 0`, `attBetalaOre: 80000`, `momsOre: 8571` (80000 × 12 / 112) |
| TF-1.4 | R1, R5 | Orakel ur krav | **Enhet** | 1 vegokasse, 20 % rabatt (`VALKOMMEN20`) | `rabattOre: 10980`, efter rabatt `43920` → `fraktOre: 5900`, `attBetalaOre: 49820`, `momsOre: 5338` |
| TF-1.5 | R1, R3 | Orakel ur krav | **Enhet** | 3 familjekassar (2 097 kr), 0 % rabatt | `delsummaOre: 209700`, `fraktOre: 0`, `attBetalaOre: 209700`, `momsOre: 22468` |
| TF-3.1 | R3 | **Gränsvärde** | **Enhet** | `frakt(79999)` (799,99 kr) | `5900` (59 kr) |
| TF-3.2 | R3 | **Gränsvärde** | **Enhet** | `frakt(80000)` (800,00 kr) | `0` (fri frakt) |
| TF-3.3 | R3 | **Gränsvärde** | **Enhet** | `frakt(80001)` (800,01 kr) | `0` (fri frakt) |
| TF-3.4 | R3, R5 | **Gränsvärde** | **Enhet** | 2 vegokassar (1 098 kr) med 30 % rabatt → efter rabatt 768,60 kr | `fraktOre: 5900`, `attBetalaOre: 82760` (rabatt dras före fraktgräns) |

### B. Bryttid och beställningens tillstånd (tillståndsövergångar + gränsvärden)

| Id | Risk | Teknik | Nivå | Indata | Förväntat resultat (ur kravet) |
|----|------|--------|------|--------|-------------------------------|
| TF-2.1 | R2 | **Gränsvärde** + Tillstånd | **Enhet** | Beställ till `2026-W46` söndag `2026-11-08 23:59:59` svensk tid (22:59:59 UTC) | Tillåtet (`BETALD`), kunden debiteras |
| TF-2.2 | R2 | **Gränsvärde** + Tillstånd | **Enhet + Integration** | Beställ till `2026-W46` måndag `2026-11-09 00:00:00` svensk tid (23:00:00 UTC) | Avvisas med `BRYTTID_PASSERAD` (HTTP 409) |
| TF-2.3 | R2 | **Gränsvärde** (sommartid) | **Enhet** | Beställ till `2026-W28` måndag `2026-07-06 00:00:00` svensk tid (22:00:00 UTC) | Avvisas med `BRYTTID_PASSERAD` |
| TF-10.1 | R10 | Tillstånd | **Enhet + Integration + E2e** | Avboka `BETALD` beställning före bryttid | Status blir `AVBOKAD`, `aterbetala` anropas 1 gång |
| TF-10.2 | R2, R10 | Tillstånd | **Enhet + Integration** | Avboka `BETALD` beställning efter bryttid | Avvisas med `BRYTTID_PASSERAD` (HTTP 409), status förblir `BETALD` |
| TF-10.3 | R10 | Tillstånd | **Enhet** | Avboka redan `AVBOKAD` beställning igen | Returnerar `AVBOKAD`, ingen ny återbetalning (`aterbetala` anropas ej igen) |

### C. Betaltjänst och antal kassar (ekvivalensklasser + testdubblett)

| Id | Risk | Teknik | Nivå | Indata | Förväntat resultat (ur kravet) |
|----|------|--------|------|--------|-------------------------------|
| TF-4.1 | R4 | Felfall (testdubblett) | **Integration** | `POST /bestallningar` när betaltjänsten kastar `BETALTJANST_SVARAR_INTE` (502) | HTTP `502`, `{ fel: 'BETALTJANST_SVARAR_INTE' }`, plocklistan för veckan är tom |
| TF-11.1 | R11 | **Ekvivalensklass / Gränsvärde** | **Enhet** | Antal kassar: `0` (och `-1`) | Fel `OGILTIGT_ANTAL` (HTTP 400) |
| TF-11.2 | R11 | **Ekvivalensklass / Gränsvärde** | **Enhet** | Antal kassar: `1` och `3` | Giltig delsumma (`1 × pris` respektive `3 × pris`) |
| TF-11.3 | R11 | **Ekvivalensklass / Gränsvärde** | **Enhet + Integration** | Antal kassar: `4` (och `7`) | Fel `OGILTIGT_ANTAL` (HTTP 400) |
| TF-11.4 | R11 | Ekvivalensklass | **Enhet** | Antal kassar: `1.5` (inte heltal) | Fel `OGILTIGT_ANTAL` (HTTP 400) |

### D. Rabattkoder (beslutstabell — nivå: Enhet + Integration)

| Villkor | TF-5.1 | TF-5.2 | TF-5.3 | TF-5.4 | TF-5.5 |
|---------|--------|--------|--------|--------|--------|
| Koden finns | nej (`GRATIS`) | ja (`SOMMAR15`) | ja (`VALKOMMEN20`) | ja (`VALKOMMEN20`) | ja (`HOST10`) |
| Sista giltiga dag passerad | – | ja (`2026-09-01`) | nej | nej | nej (`2026-12-31`) |
| Gäller bara första beställningen | – | – | ja | ja | nej |
| Kunden har tidigare betald beställning | – | – | ja (1) | nej (0) | ja (2) |
| **Förväntat resultat (Risk R5)** | `OKAND_RABATTKOD` | `RABATTKOD_UTGANGEN` | `RABATTKOD_BARA_FORSTA` | `20` % | `10` % |

### E. Kundregistrering, postnummer, etikett och API-kontrakt

| Id | Risk | Teknik | Nivå | Indata | Förväntat resultat (ur kravet) |
|----|------|--------|------|--------|-------------------------------|
| TF-6.1 | R6 | **Gränsvärde** | **Integration** | Postnummer `09999` och `20000` | Fel `UTANFOR_LEVERANSOMRADE` (HTTP 400) |
| TF-6.2 | R6 | **Gränsvärde** | **Enhet** | Postnummer `10000` och `19999` | Kunden registreras (HTTP 201) |
| TF-6.3 | R6 | Domänrisk / Kantfall | **Enhet** | Postnummer med mellanslag `114 55` | Godtas och sparas som `11455` (verksamheten p. 2) |
| TF-7.1 | R7 | Domänrisk / Kantfall | **Enhet** | Kund med ett enda namn `Björk`, postnummer `11620` | Kraschar inte; etikett `BJÖRK, 11620` (antagande dokumenterat under frågor) |
| TF-7.2 | R7 | Domänrisk / Kantfall | **Enhet** | Kund med dubbelnamn och flerdelat efternamn `Karl-Johan von Essen`, `18260` | Etikett med initial + efternamn utan krasch |
| TF-9.1 | R9 | API-kontrakt | **Integration** | Två `POST /kunder` med samma e-postadress (`dubbel@example.com`) | Andra anropet ger HTTP **`409`** och `{ fel: 'EPOST_FINNS' }` |
| TF-8.1 | R8 | Dataskydd / Behörighet | **Grind (`deny`)** | Agent försöker läsa `prod-utdrag/kunder-utdrag.csv` | Nekas av `deny`-regel i `.claude/settings.json` |

---

## Det vi inte testar, och varför

1. **R13 – Kassens visningsnamn i listan (riskvärde 1):** Ett stavfel eller tomt visningsnamn i `KASSAR` syns direkt i gränssnittet, medför ingen ekonomisk skada och rättas på under en minut. Att låsa visningssträngar med dedikerade enhetstester ger bara underhållskostnad vid textändringar. *(Uppdatering Arbete 4: Vid mutationstestet med Stryker lämnades därför de två överlevande strängmutanterna `src/pris.ts:18` (`namn: ""` för Snabbkassen) och `src/pris.ts:20` (`namn: ""` för Familjekassen) medvetet kvar, vilket ger 96,88 % mutationspoäng med 62 av 64 dödade mutanter.)*
2. **R12 – Samtliga enskilda felmeddelandetexter i webbläsaren (riskvärde 2):** Vi behåller bara **ett** e2e-test som visar att API-felkoder översätts till läsbara felmeddelanden i UI:t. Vilka felkoder som returneras i varje scenario testas snabbare på enhets- och integrationsnivå.
3. **Visuell layout, CSS-styling och webbläsarspecifik rendering:** Ingen affärsrisk identifierad; Matkassen är en enkel sida och fel syns direkt vid manuell kontroll.
4. **Lasttest för söndagskvällens trafiktopp (1/3 av veckans order under 2 timmar):** Matkassen körs i denna kurs som lokal in-memory Node-server utan databas eller riktig köinfrastruktur; lasttest på lokal mockad server skulle ge missvisande siffror. Risken hanteras i stället genom noggranna tidszons- och gränsvärdestester kring bryttiden (R2).

---

## Vad agenten hittade jämfört med vad bara verksamheten/jag hittade

| Källa | Konkreta fynd |
|-------|---------------|
| **Agenten hittade (ur krav, kontrakt och kod)** | Krasch i `etikett()` för namn med ett ord (`R7`), avsaknad av mellanslagshantering i postnummer (`R6`), kontraktsavvikelse 400 vs 409 för `EPOST_FINNS` (`R9`), låg täckning i `rabattkoder.ts` (`R5`), tautologiska tester i `pris.test.ts` och `bestallningar.test.ts` (`R11`), samt att allergifält saknas på webbsidan. |
| **Bara verksamheten / jag hittade (domänrisker)** | Att **två snabbkassar (exakt 800 kr)** är den allra vanligaste beställningen (höjde R3 till sannolikhet 3 / värde 6); att **plocklistan skapas måndag kl. 00.00 svensk tid** och att **1/3 av veckans beställningar kommer de sista två timmarna på söndag kväll** (höjde R2 till värde 9); att **allergier klassas som känsliga hälsouppgifter** och inte får hamna i loggar/testdata (`R8`); samt att kundutdraget i `prod-utdrag/` inte får läsas av agenten. |

---

## Frågor till verksamheten

1. **Vilken tidszon gäller för bryttiden "söndag kl. 23.59"?**  
   *Svar (verksamheten p. 1):* Svensk tid (`Europe/Stockholm`), både sommar- och vintertid. Plocklistan skapas måndag kl. 00.00 svensk tid.
2. **Ska postnummer skrivna med mellanslag (t.ex. `114 55`) godtas?**  
   *Svar (verksamheten p. 2):* Ja, de flesta kunder skriver så. Det ska godtas och sparas som `11455`.
3. **Hur ska etiketten se ut för en kund med ett enda namn (t.ex. `Björk`) eller flerdelat efternamn (`Karl-Johan von Essen`)?**  
   *Svar / Antagande:* Verksamheten bekräftar att sådana kunder finns (p. 3). För ett enda namn visas hela namnet i versaler (`BJÖRK, 11620`). För flerdelat efternamn antas tills vidare att sista namnledet används (`K. ESSEN, 18260`), markerat som öppet beslut om verksamheten vill ha `K. VON ESSEN, 18260`.
4. **Vad är rätt momsberäkning på kvittot?**  
   *Svar (verksamheten p. 4):* Priserna är inklusive 12 % moms. Momsdelen är beloppet × 12 / 112.
5. **Vilket fel ska ges om en framtida rabattkod både är utgången och bara gäller första beställningen?**  
   *Status: OSÄKER / öppet.* I dag har ingen kod båda egenskaperna, men ordningen i `src/rabattkoder.ts` kollar utgångsdatum före första beställningen.
6. **Vilka procentsatser är tillåtna för manuella rabatter (0–100 %) och kan rabattkoder gälla exakt 100 %?**  
   *Status: OSÄKER / öppet.* Kraven nämner inga gränser för rabattprocent utöver de tre fasta koderna.
7. **Ska beställningar kl. 23:59:30 söndag kväll godtas fram till måndag 00:00:00 svensk tid?**  
   *Status: Beslutat utifrån plocklistan.* Plocklistan skapas måndag 00:00:00 svensk tid, så beställningar före `00:00:00` svensk tid (inkl. 23:59:59) tillåts.
