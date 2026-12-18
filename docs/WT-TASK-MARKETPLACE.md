# WorkTasker – svensk uppdragsmarknad

## Mål
En gemensam mobilprioriterad webb/PWA för beställare och utförare. Behåll Mercurs backend som utvärderad teknisk grund, men använd WorkTaskers eget varumärke och egen uppdragsdomän. Ingen kopiering av konkurrenters gränssnitt.

## Prototyp
Öppna `apps/storefront/public/wt-preview.html` i en webbläsare eller via `/wt-preview.html` i en lokal storefront. Inga API-nycklar, databaser, betalningar eller riktiga uppdrag behövs. All data är syntetisk och försvinner vid omladdning. Inget skickas till servern. Automatiska Chromium-tester provar mobilbredd 390 px och desktop 1280 px.

## MVP i ordning
1. Godkänn frontendflöden, granska mobil/PWA och verifiera Mercur E2E-grunden.
2. Modellera användare med beställar-/utförarroll, uppdrag, ansökningar och tilldelning i en egen modul. Spara ort och offentlig grov position; exakt adress endast till behörig tilldelad utförare. Servervalidering och auktorisering krävs.
3. Uppdragets tillstånd: utkast, publicerat, tilldelat, pågående, levererat, godkänt, avbrutet och tvist. Ansökningar ska inte själva boka jobbet. Tilldelning ska vara atomär; endast en vinnande utförare. Testa rollbehörigheter, parallella ansökningar och tilldelning.
4. Privat uppdragschatt, notifieringar och rapportering. Filuppladdningar begränsas och åtkomstkontrolleras.
5. Betalning i testläge, plattformsavgift, återbetalning/tvist och avstämning. Utvärdera marknadsplatsbetalningar (exempelvis Stripe Connect); använd inte egna klientberäknade belopp som betalningsunderlag. Granska utbetalningsmodell, användarvillkor, försäkrings- och skattefrågor innan lansering.
6. Pilot i Uppsala med kontrollerade användare. Mät matchningsgrad, tid till tilldelning, genomförda uppdrag, täckningsbidrag och supportärenden.

## Miljöer
- GitHub `develop`: integration, syntetiska testdata och automatiska tester.
- Separat permanent testmiljö: egen databas och hemligheter, inga riktiga betalningar. Den behöver ännu väljas och driftsättas.
- Produktion: separat databas, hemligheter, säkerhetskopiering och manuell godkänd release. Ingen automatisk produktionsdrift från ogenomgångna ändringar.
- PWA kan installeras från HTTPS-webb utan publicering i appbutiker. Native app utvärderas senare om behövligt. Drift och betalningsleverantörer kan fortfarande medföra kostnader.

## Nuvarande avgränsning
Detta är en frontendprototyp och inte en fungerande marknadsplats. Den autentiserar inte användare, sparar inte uppdrag permanent och utför inte bokningar, positionering eller betalningar. Den ska inte kopplas till produktion som färdig funktion; nästa implementation ska flytta validering och domänregler till servern och återanvända de godkända gränssnittsflödena.
