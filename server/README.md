# Owlstone Blocks – servern

Cloudflare Worker `owlstone` + en SQLite-Durable Object (`Hub`), gratisnivån. Adress: `https://owlstone.8bitcat.io`
(reserv: `https://owlstone.pixelcity-kbk-push.workers.dev`). Bundle/topic: `io.eightbitcat.owlstone`.

Den gör tre saker: vänner med vänkod, dagens pussel (resultat = antal block, placering, vänpush) och kom-tillbaka-push.
Ingen inloggning och inga namn som spelaren skriver själv: namnet hittas på av vänkoden (`src/namn.js`, som också
kopieras till klienten).

**Ingen cron.** Kontots fem gratis-cron är upptagna (Cloudflare-fel 10072), så timjobbet (kom-tillbaka + städning) går
på Durable Objectens larm, som ställer om sig självt en timme fram. Det kostar ingenting.

## Kontrakt

Allt är POST med JSON och svarar `{ok: true, …}` eller `{ok: false, fel}`. `id` = telefonens slumpade spelar-id
(32 hex). Trasigt id eller trasig JSON ger HTTP 400, övriga fel HTTP 200 med `ok: false`. Okända fält ignoreras.

| Anrop | Gör | Svar |
|---|---|---|
| `POST /hej {id, lang, tz, token?, on?}` | Skapar/uppdaterar spelaren, `sedd` = nu. `token` = pushkoden (64–200 hex), `on: false` tar bort den. | `{ok, kod, namn}` |
| `POST /van {id, kod}` | Lägger till en vän, ömsesidigt. Fel: `okand_kod`, `egen_kod`, `for_manga` (50). | `{ok, van: {kod, namn}, ny}` |
| `POST /bort {id, kod}` | Tar bort vännen åt båda håll. | `{ok}` |
| `POST /dagens {id, dag, t, h, s}` | Sparar första resultatet för dagen. Fel: `dag` (inte dagens ±1), `resultat`. | `{ok, plats, ny, dagens: {t, h, s}}` |
| `POST /vanner {id, dag}` | Vänlistan, dagens snabbaste först. | `{ok, kod, namn, dagens, svit, vanner: [{kod, namn, inne, dagens, svit}]}` |
| `POST /token {token, lang, tz, on}` | Bara pushkoden, utan spelare (som förr). Med `id` = samma som `/hej`. | `{ok}` |
| `POST /av {token}` | Tar bort pushkoden. | `{ok}` |
| `GET /` | | `{ok, tjanst, spelare, koder}` |

- `kod` = 6 tecken ur `ABCDEFGHJKLMNPQRSTUVWXYZ23456789`. `namn` = `{a: 0–15, v: 0–6, n: 10–99}`, text med `namnText(namn, lang)`.
- `dag` = dagar sedan 2026-12-01 (UTC), `t` = sekunder 5–86400, `h` = tips 0–99, `s` = stjärnor 1–3.
- `plats` = placering bland spelaren och vännerna den dagen. `inne` = hördes av inom 5 min. `svit` = dagar i rad,
  räknat bakåt från `dag` (eller `dag − 1` om den inte är löst).
- Alla anrop med `id` sätter `sedd` = nu och skapar spelaren om den saknas.

## Push

| Typ | När | `typ` | `apns-collapse-id` |
|---|---|---|---|
| Ny vän | någon lägger till dig; inte 21–08 hos dig | `van` | `nyvan` |
| Dagens | en vän löser dagens och du har inte löst den; högst en per dag, inte 21–08 | `van` | `van` |
| Kom tillbaka | inte öppnat på 6 dagar; högst var 4:e dag, 17–19, inget efter 3 veckor | `tillbaka` | `tillbaka` |

Svarar Apple 410, `BadDeviceToken` eller `Unregistered` tas pushkoden bort. Timjobbet städar också: dagens-rader
äldre än 60 dagar och spelare som inte hörts av på 400 dagar.

## Driftsättning

```bash
bash tools/server-deploy.sh            # ny kod
bash tools/server-deploy.sh --secrets  # första gången: APNS_KEY och TEST_NYCKEL
```

Kör i Git Bash. Skriptet läser Cloudflare-nyckeln och Apples .p8 själv och skriver aldrig ut dem.

## Test

```bash
node server/test.mjs                   # mot owlstone.8bitcat.io, ska sluta med SERVERTEST GODKÄNT
PP_SERVER=https://owlstone.pixelcity-kbk-push.workers.dev node server/test.mjs
```

Testet skapar påhittade spelare, provar hela kontraktet och städar efter sig. Testadresserna kräver `nyckel`
(= `TEST_NYCKEL`, i `C:/Users/palss/.secrets/owlstone-test.txt`):

- `/test/van`, `/test/dagens` – som `/van` och `/dagens` men skickar inget; svaret får `push: [{kod, text}]`.
- `/test/plan {nu?}` – pushkoderna som skulle få kom-tillbaka vid tiden `nu`.
- `/test/larm` – när timjobbet går nästa gång.
- `/test/skicka {token}` – skickar en push och svarar med Apples svar.
- `/test/stada {ids, tokens}` – tar bort testspelare och lösa pushkoder helt.
