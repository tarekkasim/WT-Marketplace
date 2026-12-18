# WT-Marketplace — installerbar webbapp

Första PWA-etappen: manifest, preliminär WT-appikon i PNG-format, installation från webbläsaren samt offline-meddelande.

- Ingen appbutiksregistrering krävs. Installation sker från WorkTaskers webbplats.
- Kräver HTTPS i test/produktion (localhost går bra vid lokal testning).
- Service worker cachar endast den statiska offline-sidan. Inga konton, uppdrag, betalningar, API-svar eller autentiserade sidor lagras av den.
- Pushnotiser, GPS-funktioner, slutlig appikon, svensk uppdragsförmedling och BankID ingår inte i denna etapp.
- Mercurs befintliga butik och API förblir oförändrade i funktion; de måste anpassas separat för uppdrag.

## Verifiering
1. Kör `node --test apps/storefront/tests/wt-pwa.test.cjs` från repots rot.
2. Starta storefront med en fungerande test-backend.
3. Besök manifestet, ikonerna och service worker direkt; kontrollera 200-status, manifest och PNG-dimensioner.
4. Testa installation i Android Chrome samt iOS Safari (Dela → Lägg till på hemskärmen).
5. Kontrollera fristående visning, återanslutning och att inga privata svar hamnar i Cache Storage.
6. Verifiera inloggning och betalningsflöden när de implementerats för den svenska tjänsten.
