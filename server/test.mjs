// Test mot den driftsatta servern (owlstone.8bitcat.io): provar hela kontraktet med påhittade spelare – hej, vänkod,
// lägg till/ta bort vän, felen, dagens pussel, placering, vänlistan, vänpush-planen (via /test/van och /test/dagens, som
// inte skickar något), kom-tillbaka-planen vid olika tider, Apples svar för en påhittad pushkod (BadDeviceToken =
// nyckeln och JWT:n godtas) och städning. Nyckeln läses ur C:/Users/palss/.secrets/owlstone-test.txt och skrivs aldrig ut.
//   node server/test.mjs
import fs from 'node:fs';
import crypto from 'node:crypto';
import { ADJ, VAXT, namnAvKod, namnText } from './src/namn.js';

const URL = process.env.PP_SERVER || 'https://owlstone.8bitcat.io';
const nyckel = fs.readFileSync('C:/Users/palss/.secrets/owlstone-test.txt', 'utf8').trim();
const post = async (p, body) => { const r = await fetch(URL + p, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }); return { status: r.status, ...(await r.json()) }; };
let fel = 0;
const check = (ok, what) => { console.log((ok ? 'OK   ' : 'FEL  ') + what); if (!ok) fel++; };
const lika = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const nyId = () => crypto.randomBytes(16).toString('hex');
const nyTok = () => crypto.randomBytes(32).toString('hex');
const nu = Date.now(), utcH = new Date(nu).getUTCHours();
// tidszon (getTimezoneOffset-minuter) som ger lokal timme L just nu
const tzFor = (L) => { let d = utcH - L; while (d > 12) d -= 24; while (d < -14) d += 24; return d * 60; };
const DAG = Math.floor((nu - Date.UTC(2026, 11, 1)) / 864e5);
const TZ_DAG = tzFor(12), TZ_NATT = tzFor(23);

const A = { id: nyId() }, B = { id: nyId(), tok: nyTok() }, C = { id: nyId(), tok: nyTok() }, E = { id: nyId() };
const alla = [A.id, B.id, C.id, E.id], losa = [];
try {
  // ---------- ordlistorna ----------
  check(ADJ.sv.length === 16 && ADJ.en.length === 16 && VAXT.sv.length === 7 && VAXT.en.length === 7, 'namn.js: 16 adjektiv och 7 växter per språk');

  // ---------- hej ----------
  check((await post('/hej', { id: 'xyz', lang: 'sv', tz: 0 })).status === 400, 'trasigt id nekas');
  let r = await post('/hej', { id: A.id, lang: 'sv', tz: TZ_DAG, okant: 'x'.repeat(50) });
  A.kod = r.kod; A.namn = r.namn;
  check(r.ok && /^[A-HJ-NP-Z2-9]{6}$/.test(r.kod || ''), 'hej: A får en vänkod med 6 tecken');
  check(r.namn && r.namn.a >= 0 && r.namn.a <= 15 && r.namn.v >= 0 && r.namn.v <= 6 && r.namn.n >= 10 && r.namn.n <= 99 && lika(r.namn, namnAvKod(r.kod)), `hej: namnnumret stämmer med koden (${namnText(r.namn, 'sv')} / ${namnText(r.namn, 'en')})`);
  r = await post('/hej', { id: A.id, lang: 'sv', tz: TZ_DAG });
  check(r.kod === A.kod && lika(r.namn, A.namn), 'hej igen: samma kod och namn');
  r = await post('/hej', { id: B.id, lang: 'en', tz: TZ_NATT, token: B.tok }); B.kod = r.kod; B.namn = r.namn;
  r = await post('/hej', { id: C.id, lang: 'sv', tz: TZ_DAG, token: C.tok }); C.kod = r.kod; C.namn = r.namn;
  check(B.kod && C.kod && new Set([A.kod, B.kod, C.kod]).size === 3, 'B och C får egna koder');
  const g = await (await fetch(URL + '/')).json();
  check(g.ok && g.spelare >= 3 && g.koder >= 2, `GET / svarar (${g.spelare} spelare, ${g.koder} koder)`);

  // ---------- vänner ----------
  let okand = 'ZZZZZZ'; while ([A.kod, B.kod, C.kod].includes(okand)) okand = 'ZZZZZ2';
  check((await post('/van', { id: A.id, kod: okand })).fel === 'okand_kod', 'van: okänd kod → okand_kod');
  check((await post('/van', { id: A.id, kod: 'abc' })).fel === 'okand_kod', 'van: trasig kod → okand_kod');
  check((await post('/van', { id: A.id, kod: A.kod })).fel === 'egen_kod', 'van: egen kod → egen_kod');
  r = await post('/test/van', { nyckel, id: A.id, kod: C.kod.toLowerCase() });
  check(r.ok && r.van.kod === C.kod && lika(r.van.namn, C.namn) && r.ny === true, 'van: A lägger till C (små bokstäver går bra)');
  check(r.push.length === 1 && r.push[0].kod === C.kod && r.push[0].text === `${namnText(A.namn, 'sv')} lade till dig som vän i klostret. 🦉`, `van: C får pushen «${r.push?.[0]?.text}»`);
  r = await post('/test/van', { nyckel, id: A.id, kod: C.kod });
  check(r.ok && r.ny === false && r.push.length === 0, 'van: samma vän igen → ok, ingen ny push');
  r = await post('/test/van', { nyckel, id: A.id, kod: B.kod });
  check(r.ok && r.push.length === 0, 'van: A lägger till B, natt hos B → ingen push');
  r = await post('/test/van', { nyckel, id: B.id, kod: C.kod });
  check(r.ok && r.push.length === 1 && r.push[0].text === `${namnText(B.namn, 'sv')} lade till dig som vän i klostret. 🦉`, 'van: B lägger till C, pushen på mottagarens språk');
  check((await post('/test/van', { nyckel: 'fel', id: A.id, kod: B.kod })).status === 403, 'fel testnyckel nekas');

  // ---------- dagens pussel ----------
  check((await post('/dagens', { id: A.id, dag: DAG - 2, t: 100, h: 0, s: 3 })).fel === 'dag', 'dagens: för gammal dag nekas');
  check((await post('/dagens', { id: A.id, dag: DAG + 2, t: 100, h: 0, s: 3 })).fel === 'dag', 'dagens: framtida dag nekas');
  check((await post('/dagens', { id: A.id, dag: DAG, t: 3, h: 0, s: 3 })).fel === 'resultat', 'dagens: 3 sekunder nekas');
  check((await post('/dagens', { id: A.id, dag: DAG, t: 100, h: 0, s: 4 })).fel === 'resultat', 'dagens: 4 stjärnor nekas');
  r = await post('/test/dagens', { nyckel, id: A.id, dag: DAG - 1, t: 200, h: 2, s: 2 });
  check(r.ok && r.plats === 1 && r.ny === true, 'dagens: A löser gårdagens, plats 1');
  check(r.push.length === 1 && r.push[0].kod === C.kod && r.push[0].text === `${namnText(A.namn, 'sv')} klarade dagens pussel med 200 block. Kan du slå det?`, `dagens: bara C får push (natt hos B): «${r.push?.[0]?.text}»`);
  r = await post('/test/dagens', { nyckel, id: A.id, dag: DAG, t: 95, h: 1, s: 3 });
  check(r.ok && r.plats === 1 && r.push.length === 0, 'dagens: A löser dagens – C har redan fått dagens enda vänpush, natt hos B → ingen push');
  r = await post('/test/dagens', { nyckel, id: A.id, dag: DAG, t: 10, h: 0, s: 3 });
  check(r.ok && r.ny === false && r.dagens.t === 95 && r.push.length === 0, 'dagens: bara första resultatet sparas');
  await post('/hej', { id: B.id, lang: 'en', tz: TZ_DAG });   // nu är det dag hos B (pushkoden ligger kvar)
  r = await post('/test/dagens', { nyckel, id: C.id, dag: DAG, t: 60, h: 0, s: 3 });
  check(r.ok && r.plats === 1 && r.push.length === 1 && r.push[0].kod === B.kod && r.push[0].text === `${namnText(C.namn, 'en')} finished today's puzzle with 60 blocks. Can you beat that?`, `dagens: C löser, B får push på engelska (A har löst och saknar pushkod): «${r.push?.[0]?.text}»`);
  r = await post('/test/dagens', { nyckel, id: B.id, dag: DAG, t: 80, h: 0, s: 3 });
  check(r.ok && r.plats === 2 && r.push.length === 0, 'dagens: B löser på 80 s → plats 2, ingen push (alla vänner har löst)');
  r = await post('/dagens', { id: E.id, dag: DAG, t: 86400, h: 99, s: 1 });
  check(r.ok && r.plats === 1, 'dagens (riktiga adressen): spelare utan vänner får plats 1');

  // ---------- vänlistan ----------
  r = await post('/vanner', { id: A.id, dag: DAG });
  check(r.ok && r.kod === A.kod && lika(r.namn, A.namn) && r.svit === 2 && r.dagens.t === 95, 'vanner: A ser sin kod, sitt namn, sin svit (2) och sitt resultat');
  check(r.vanner.length === 2 && r.vanner[0].kod === C.kod && r.vanner[1].kod === B.kod, 'vanner: snabbast först (C 60 s, B 80 s)');
  check(lika(r.vanner[0], { kod: C.kod, namn: C.namn, inne: true, dagens: { t: 60, h: 0, s: 3 }, svit: 1 }), 'vanner: raden har kod, namn, inne, dagens och svit');
  r = await post('/vanner', { id: B.id, dag: DAG + 1 });
  check(r.vanner.length === 2 && r.vanner.every((v) => v.dagens === null) && r.vanner.find((v) => v.kod === A.kod).svit === 2 && r.svit === 1, 'vanner i morgon: ingen har löst, sviten räknas från i går (A 2, B 1)');

  // ---------- ta bort vän ----------
  check((await post('/bort', { id: A.id, kod: B.kod })).ok, 'bort: A tar bort B');
  r = await post('/vanner', { id: A.id, dag: DAG });
  const rb = await post('/vanner', { id: B.id, dag: DAG });
  check(r.vanner.length === 1 && r.vanner[0].kod === C.kod && rb.vanner.length === 1 && rb.vanner[0].kod === C.kod, 'bort: borta åt båda håll');

  // ---------- kom tillbaka ----------
  const om7 = new Date(nu); om7.setUTCDate(om7.getUTCDate() + 7);
  const vid = (h, tz) => Date.UTC(om7.getUTCFullYear(), om7.getUTCMonth(), om7.getUTCDate(), h, 30) + tz * 60000;   // lokal tid h:30 om en vecka
  const plan = async (t) => (await post('/test/plan', { nyckel, nu: t })).plan;
  check(!(await plan(Date.now())).includes(C.tok), 'tillbaka: nyss sedd → ingen push');
  let p = await plan(vid(17, TZ_DAG));
  check(p.includes(C.tok) && p.includes(B.tok), 'tillbaka: tyst i en vecka, 17:30 hos telefonen → push');
  check(!(await plan(vid(22, TZ_DAG))).includes(C.tok), 'tillbaka: 22:30 → ingen push (natt)');
  check(!(await plan(vid(12, TZ_DAG))).includes(C.tok), 'tillbaka: 12:30 → ingen push (bara 17–19)');
  check(!(await plan(vid(17, TZ_DAG) + 20 * 864e5)).includes(C.tok), 'tillbaka: tyst i 27 dagar → ingen push');
  r = await post('/hej', { id: B.id, lang: 'en', tz: TZ_DAG, on: false });
  check(r.ok && r.kod === B.kod && !(await plan(vid(17, TZ_DAG))).includes(B.tok), 'hej med on: false → pushkoden borta, spelaren kvar');

  const larm = (await post('/test/larm', { nyckel })).larm;
  check(larm > Date.now() - 60e3 && larm < Date.now() + 61 * 60e3, 'timjobbets larm är ställt inom en timme');

  // ---------- gamla /token och /av ----------
  const T = nyTok(); losa.push(T);
  check((await post('/token', { token: 'xyz', lang: 'sv', tz: 0 })).status === 400, 'token: trasig kod nekas');
  check((await post('/token', { token: T, lang: 'sv', tz: 0 })).ok && (await plan(vid(17, 0))).includes(T), 'token: lös pushkod sparas och får kom-tillbaka');
  check((await post('/av', { token: T })).ok && !(await plan(vid(17, 0))).includes(T), 'av: pushkoden tas bort');

  // ---------- Apple ----------
  const a = (await post('/test/skicka', { nyckel, token: C.tok })).apple;
  check(a.status === 400 && a.reason === 'BadDeviceToken', `Apple godtar JWT:n (svar ${a.status} ${a.reason})`);

  // ---------- för många vänner ----------
  const M = { id: nyId() }, F = Array.from({ length: 51 }, () => ({ id: nyId() }));
  alla.push(M.id, ...F.map((f) => f.id));
  M.kod = (await post('/hej', { id: M.id, lang: 'sv', tz: 0 })).kod;
  let okAlla = true;
  for (let i = 0; i < 50; i += 10) okAlla = (await Promise.all(F.slice(i, i + 10).map((f) => post('/van', { id: f.id, kod: M.kod })))).every((x) => x.ok) && okAlla;
  check(okAlla && (await post('/vanner', { id: M.id, dag: DAG })).vanner.length === 50, '50 spelare lägger till M');
  check((await post('/van', { id: F[50].id, kod: M.kod })).fel === 'for_manga', 'den 51:a → for_manga');
  F[50].kod = (await post('/hej', { id: F[50].id, lang: 'sv', tz: 0 })).kod;
  check((await post('/van', { id: M.id, kod: F[50].kod })).fel === 'for_manga', 'M kan inte heller lägga till en 51:a');
} catch (e) {
  check(false, 'testet kraschade: ' + (e && e.message));
} finally {
  // ---------- städning ----------
  try {
    const s = await post('/test/stada', { nyckel, ids: alla, tokens: losa });
    check(s.ok && s.borttagna === alla.length, `testspelarna städade (${s.borttagna} av ${alla.length})`);
    const efter = await post('/test/stada', { nyckel, ids: alla, tokens: losa });
    check(efter.borttagna === 0, 'inget kvar efter städningen');
  } catch (e) { check(false, 'städningen kraschade: ' + (e && e.message)); }
}
console.log(fel ? `SERVERTEST UNDERKÄNT (${fel})` : 'SERVERTEST GODKÄNT');
process.exit(fel ? 1 : 0);
