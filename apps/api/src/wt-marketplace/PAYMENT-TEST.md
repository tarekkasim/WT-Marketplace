# WorkTasker – betalningstest

Denna version avser enbart den isolerade testmiljön. Den har ingen aktiv betalningsleverantör, inga riktiga kortuppgifter och inget riktigt penningflöde.

## Simulerat flöde
- Tilldelat uppdrag → testoffert → simulerad reservation.
- Slutfört uppdrag → simulerad betalning.
- Därefter antingen simulerad återbetalning eller simulerad utbetalning.
- Belopp hämtas från uppdragsraden, räknas i heltalsören och lagras med illustrativ serviceavgift (15 %, inte ett beslut om produktionspris).
- Endast uppdragsägaren kan ändra testbetalningen. Uppdragslås och unika händelse-ID:n förhindrar dubbla statushändelser.
- Samma händelse-ID kan återspelas säkert. Ett annat ID för en redan genomförd åtgärd nekas.
- Migrering `002-test-payment.sql` ska först testas på en isolerad Neon-gren och därefter tillämpas på den befintliga testdatabasen innan senaste API-versionen driftsätts.

## Stripe Connect – nästa steg
Adaptern `stripe-test-adapter.ts` är medvetet inte ansluten till HTTP-rutter. Den kan skapa en obekräftad PaymentIntent i Stripe-testläge (med en uttryckligen aktiverad testnyckel) och kontrollerar att svaret inte är live. Den bekräftar aldrig en betalning eller skapar en överföring.

För ett fullständigt Stripe-test återstår en separat Stripe-sandlåda, Connect-testkonton, serverhemligheter i Render, Stripe.js eller Checkout för betalningsmetod, signerade webhooks, idempotent beständig koppling till leverantörens objekt, återbetalning och överföringsavstämning. Därefter ska test av nekad betalning, avbruten betalning, återbetalning och dubbla webhook-händelser genomföras. Inga live-nycklar ska sättas i testmiljön.

Referenser: https://docs.stripe.com/connect/separate-charges-and-transfers, https://docs.stripe.com/api/idempotent_requests, https://docs.stripe.com/keys
