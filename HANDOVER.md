# Owlstone Blocks – överlämning (uppdaterad 2026-12-19)

## Läget 19 dec
- Apprapporten (5 flikar) är byggd: u1–u7, m4, m7, m11, a1–a6, p1–p6 klara (se BESLUT.md). s1–s6 går som
  självuppdatering (Capgo) när 1.0 är ute. Rapporten: https://kingensdator.taildec823.ts.net/rapport/owlstone-blocks/
- 15 språk i spelet och i App Store (namnet «Stone Block Puzzle: 8x8 Grid» enligt NAMNVAL, undertiteln översatt).
- Game Center skapat i ASC (3 topplistor, 16 prestationer, 15 språk, påslaget för 1.0). Köpen på 15 språk.
- 1.0 bygge 2 VALID, i TestFlight (Carl INSTALLED), kopplat till 1.0. Likhetskollen: högst 14 % (Tipsy Tug, Greenhouse).
- Händelsen «Vinterljus i klostret» ligger som utkast (6849489387) med bilder på 15 språk. **Efter godkännandet:**
  `node app/tools/asc-event.mjs skapa vinter --start <nu + 1 h>` och `… skicka vinter`; PPO «Klostret först» med
  app/tools/asc-ppo.mjs (`skapa` / `inskick` / `starta`).

## Ljudfelet på iPhone (16 dec, superprio, LJUDFIX-16-DEC.md) – rättat, följer med bygge 2
- 7b3b4eb: `js/sound.js` godtar status 0 från Capacitors filserver. Det är spelets enda ljudhämtning (grep `\.ok` i js/:
  resten är JSON, servern och statistiken). `tools/ljud-status0-prov.mjs` låtsas att varje ljudfil kommer med status 0:
  ny kod 12 av 12 avkodade, gamla raden 0 av 25. Kör provet före bygge 2.
- Inget släpp nu: 1.0 är aldrig inskickad och ingen version ligger i granskning, så ingen självuppdatering och inget
  eget bygge. Bygge 1 i TestFlight har syntljuden ändå (`audio/` är tom tills job-000023 har kört). Rättningen följer
  med bygge 2 och med AI-ljudet när det kommer som självuppdatering.
- `tools/prov.mjs` faller i WIP-koden: steg 3 (dagens pussel) får `window.__ob.play.D` = null efter
  `G.goto('play', { mode: 'daily' })` (play.js/scenes.js ändrade för vinterhändelsen). Rätta innan bygge 2.
  `smoke.mjs` går igenom; enda felet är 405 från `owlstone.8bitcat.io/konfig` (vinter.js, servern saknar vägen än).

Uppdrag: Kontrolltornet «Bygg om och skicka in» (D:\GamesProjects\kontrolltorn\app\data\start-1797363960861.txt):
15 språk, händelse + In-App Event, Game Center, PPO → 1.0 bygge 2 → BYGGKO → TestFlight → inskick (AFTER_APPROVAL,
köpen i samma inskick). 1.0 har aldrig skickats in; bygge 1 ligger i TestFlight. Svar till tornet: «KLAR» med bygge
och inskicks-id till appstore-oversikt-e8 (eller den appstore-oversikt-* som ListAgents visar).

## Klart och committat
- f5af9b1 PPO: app/tools/asc-ppo.mjs + tools/ppo-bilder.mjs, variant «Klostret först» (en-b, sv-b). Apple 409: kräver
  att appen är ute → `skapa` / `inskick` / `starta` efter godkännandet. asc-app.mjs läser appstore-<id>.md för 13 språk.
- 60d88bc BESLUT: 1.0 utan AI-ljud (job-000023 → självuppdatering senare).
- 4a47a34 Butikstexter en/sv + granskningsnot (vinterhändelsen, Game Center, 15 språk, ljudet senare).
  KOLLA mot det som byggs: texterna säger isstenar, fem dagar → Vinterugglan, Game Center från Inställningar.
- 1991963 typsnitten har tecknen för 15 språk; 5b23d15 i18n-grunden (js/i18n.js, js/i18n/<id>.js) + språkvalet.
- 3c326d7 Game Center-pluginen (owlstone-gamecenter), entitlement, GAME_CENTER i signeringen.
- 2cff030 vintergrafiken (tools/pix/v, assets/vinter).

## WIP-commit (halvfärdigt, se `git show --stat HEAD`)
Tre delagenter (språk, Game Center, vinterhändelse) stoppades av kontots 5-timmarsgräns ~22:15 (släpper 01:10).
Deras ocommittade ändringar ligger i WIP-commiten «wip: pausad …»: js/prestationer.js, js/vinter.js,
app/gamecenter/, app/tools/asc-gamecenter.mjs, tools/vinter-prov.mjs och ändringar i js/abbey.js, assets.js,
i18n-en.js, main.js, menus.js, play.js, scenes.js, tools/i18n-lista.mjs, tools/pix/v/vinter.py. Koden kan vara trasig:
kör `node tools/i18n-koll.mjs`, `node tools/smoke.mjs`/`prov.mjs` innan något byggs.

## Nästa steg (i ordning)
1. Gör klart Game Center: prestationer kopplade i spelet, knapp i Inställningar, app/gamecenter/data.json (sv+en),
   gor-data.mjs fyller övriga språk ur js/i18n/<id>.js, skapa i ASC med app/tools/asc-gamecenter.mjs (APP 6846871374).
2. Gör klart vinterhändelsen «Vinterljus i klostret» 18 dec–6 jan (js/vinter.js): dagligt vinterpussel, gåva per dag,
   Vinterugglan efter 5 dagar, gcAchieve('winter'), stats8-händelser, testläge via URL. App Store-händelsen:
   app/tools/asc-event.mjs (kopia från Tipsy Tug) + bilder app/store/event/ (kort 1920×1080, sida 1080×1920), skapa som
   utkast, skicka efter godkännandet.
3. Översätt till 13 språk (de fr es it pt nl nb da fi pl tr id cs): js/i18n/<id>.js (kolla med tools/i18n-sprak.mjs),
   app/appstore-<id>.md (samma format som appstore-en.md), händelsens och Game Centers texter, köpens namn (köpen är
   aldrig godkända, så alla 15 språk går bra). Förlaga: Tipsy Tug / Greenhouse.
4. Grundregel 1c (tornet bad om det): genomgången i första omgången tonar ner allt utom hyllan och ramen (som
   tipsy-tug js/play.js drawGuide), och på startskärmen efter första omgången: «Tryck på Kloster» och «Tryck på Dagens»
   som bara går vidare när knappen trycks, med «Hoppa över». «Visa genomgången igen» i Inställningar.
5. Skärmbilder (tools/shot.mjs --butik) om något synligt ändrats, `asc-app.mjs version/info/bilder/granskning`.
6. Bygge 2 via _lock/BYGGKO.md (jobb.mjs, tools/bygg_start.cmd) → inskickskoll i bygg.sh → VALID →
   `asc-testflight.mjs --bundle io.eightbitcat.owlstone` (Carl ACCEPTED/INSTALLED) → `asc-app.mjs bygge` → `skicka`
   (AFTER_APPROVAL, köpen i samma reviewSubmission) → klart.mjs + KLAR till tornet. Uppdatera memory.
