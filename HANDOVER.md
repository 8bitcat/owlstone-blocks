# Owlstone Blocks – överlämning (2026-12-19, efter inskicket)

App Store-namn «Stone Block Puzzle: 8x8 Grid» (NAMNVAL), i spelet Owlstone Blocks. Bundle io.eightbitcat.owlstone,
Apple ID 6846871374. Inga bakgrundsjobb eller vakter körs.

## Läget nu: väntar på Apple
- **1.0 bygge 2 inskickad till App Review** 19 dec, inskick `65fb0b2d-2111-4122-858f-7e6149147dda`, AFTER_APPROVAL.
  I samma inskick: köpen kista/verktyg/larling och Game Center (3 topplistor, 16 prestationer).
- TestFlight: bygge 2 IN_BETA_TESTING, Carl INSTALLED (`node app/tools/asc-testflight.mjs --bundle io.eightbitcat.owlstone`).

## Klart (bevis: BESLUT.md, git log, commit 5932bf0 på main, pushad)
- Apprapporten (https://kingensdator.taildec823.ts.net/rapport/owlstone-blocks/): u1–u7, m4, m7, m11, a1–a6, p1–p6
  klara (22/28 i tornets framsteg).
- 15 språk: spelet (js/i18n/<id>.js), App Store-texterna (app/appstore-<id>.md), köpen, Game Center och händelsen.
- App Privacy med köphändelserna (stats-server/tools/privacy-statistik.rb … lagg-till), privacy.html uppdaterad och pushad.
- Likhetskollen: högst 14 % mot 150 spel (Tipsy Tug, Greenhouse). Kina är otillgängligt (174 länder).
- Proven går igenom: prov, kant-prov, vinter-prov, coach-prov, ledtrad-prov, kop-prov, prova-prov, grund-prov,
  i18n-koll, i18n-sprak (alla 13), smoke (bara det kända 405 från /konfig).

## När du väcks (Apples läge ändrat)
**Godkänd / ute:**
1. Händelsen «Vinterljus i klostret» (utkast 6849489387, bilder klara på 15 språk; slutar 6 jan):
   `node app/tools/asc-event.mjs skapa vinter --start <nu + 1 h, ISO>` och sedan `node app/tools/asc-event.mjs skicka vinter`.
   Efter 6 jan är händelsen meningslös: hoppa över den.
2. PPO «Klostret först» (en-b, sv-b): `node app/tools/asc-ppo.mjs skapa`, `inskick`, `starta`.
3. Apprapportens s1–s6 som självuppdatering (Capgo, app/paket.mjs): bygg, kör proven, `framsteg.mjs --rapport
   owlstone-blocks --klar s<n>` per del, en rad i BESLUT.md per del.
4. Spara release-memory och skicka `klart.mjs --typ slappt`.

**Avslag:** läs avslaget, rätta, för in fallet i D:\GamesProjects\APPLE-FEL.md. Sedan nytt bygge via BYGGKO
(tools/bygg_start.cmd) och `asc-app.mjs skicka`, som skickar om det avslagna inskicket.

## Öppna frågor (inga stoppar något)
- De 13 nya språken visar de engelska butiksbilderna. `tools/shot.mjs --butik --lang <id>` finns, men scenen «drag»
  har Hoos replik bara på sv/en: rätta den först om lokala bilder ska göras.
- `audio/` är tom, så 1.0 har spelets syntljud. Musiken och ljuden kommer senare som självuppdatering.

## Fallgropar från i dag
- Apple tar dagens topplista bara som `PT24H` och med ett startdatum framåt i tiden.
- asc-gamecenter.mjs är långsam (3 s per anrop, 429-pauser). Kör den i bakgrunden med logg, inte med timeout.
- Pusha som 8bitcat utan att byta konto: `gh auth token --user 8bitcat` som http-extraheader.
