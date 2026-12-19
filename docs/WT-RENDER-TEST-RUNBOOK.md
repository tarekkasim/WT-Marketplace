# Render-testmiljön: start, migrering och kontroll

Den isolerade WT Marketplace-testtjänsten använder endast syntetiska data. Inga betalningar är aktiva. Använd aldrig testdatabasen som produktion.

## Normal start

```sh
cd apps/api/.medusa/server && test -f src/api/wt-test/tasks/route.js && test -f src/api/wt-test/ready/route.js && exec ../../node_modules/.bin/medusa start -H 0.0.0.0 -p "$PORT"
```

Medusa byggs först från repots rot. Starten gör inga schemamutationer, eftersom Neon redan migrerats. Render Free saknar separat Pre-Deploy Command; därför måste en **framtida schemaändring** migreras kontrollerat i en isolerad testdatabas innan tjänsten startas med den nya koden. Vid behov kan den tidigare manuella startsekvensen med `medusa db:migrate && exec medusa start` användas för en uttryckligen godkänd testmigrering, och därefter återställas till normal start. Verifiera migrationsresultatet innan release. Inga migrationsfiler får tas bort eller ändras efter körning.

## Kontroller

- Render HTTP health check: `/wt-test/ready`. Kontrollerar att testmodulens tjänst och kataloghandler kan laddas. Den gör inte databasfrågor vid varje sond, så Neon får gå i vila.
- Funktionellt test: `GET https://wt-marketplace-neon-test.onrender.com/wt-test/tasks` ska ge HTTP 200 och JSON med `mode: "synthetic-read-only"` samt fem testuppdrag från Neon.
- Webbtest: `https://wt-marketplace-preview.onrender.com/` ska visa ”Ansluten till testdatabasen” när API:t svarar, inte reservexempel. Testa även sök/filter och retry vid ett anslutningsfel.
- Automatiska driftsättningar avstängda, endast testgren. Render kan fortfarande gå i vila på gratisplanen; kallstarten bör vara kortare utan migreringssteget men är inte garanterat omedelbar.
