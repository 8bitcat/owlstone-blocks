// Owlstone Blocks – servern (Cloudflare Worker + en SQLite-Durable Object, gratisnivån).
// Ingen cron: kontots fem gratis-cron är upptagna, så timjobbet (kom-tillbaka + städning) går på Durable Objectens
// eget larm (alarm), som ställer om sig självt en timme fram.
// Den gör tre saker: vänner (vänkod, ingen inloggning, inga egna namn), dagens pussel (resultat + placering bland
// vännerna + «din vän löste dagens»-push) och kom-tillbaka-push till den som inte öppnat spelet på 6 dagar.
// Allt är POST med JSON och svarar {ok: true, …} eller {ok: false, fel}. id = telefonens slumpade spelar-id (32 hex).
//
//   POST /hej {id, lang, tz, token?, on?}  → skapar/uppdaterar spelaren (tz = getTimezoneOffset i minuter), sedd = nu;
//                                            token = pushkoden; on: false → pushkoden tas bort. Svar {ok, kod, namn}
//   POST /van {id, kod}                    → lägger till en vän (ömsesidigt). Fel: okand_kod, egen_kod, for_manga.
//                                            Svar {ok, van: {kod, namn}, ny}; den nya vännen får en push
//   POST /bort {id, kod}                   → tar bort vännen åt båda håll. {ok}
//   POST /dagens {id, dag, t, h, s}        → sparar första resultatet för dagen (dag = dagar sedan 2026-12-01, bara
//                                            dagens ±1), pushar vännerna som inte löst. Svar {ok, plats, ny, dagens}
//   POST /vanner {id, dag}                 → {ok, kod, namn, dagens, svit, vanner: [{kod, namn, inne, dagens, svit}]}
//   POST /token {token, lang, tz, on, id?} → som förr: sparar bara pushkoden (med id: samma som /hej)
//   POST /av {token}                       → tar bort pushkoden
//   GET  /                                 → {ok, tjanst, spelare, koder}
// Testadresser (kräver nyckel = TEST_NYCKEL):
//   POST /test/plan {nyckel, nu?}          → vilka pushkoder timjobbet skulle skicka kom-tillbaka till vid tiden nu
//   POST /test/larm {nyckel}               → {ok, larm} = när timjobbet går nästa gång (ms)
//   POST /test/skicka {nyckel, token}      → skickar en push till en kod och svarar med Apples svar
//   POST /test/van, /test/dagens           → som /van och /dagens men skickar inget: svaret får push: [{kod, text}]
//   POST /test/stada {nyckel, ids, tokens} → tar bort testspelare (med vänner och resultat) och testkoder helt
// Push: vänpush högst EN per mottagare och dag och aldrig 21–08 hos mottagaren (typ 'van'); kom-tillbaka högst var
// 4:e dag, bara 17–19 hos mottagaren, inget efter 3 veckor (typ 'tillbaka').
// Hemligheter: APNS_KEY (Apples .p8), TEST_NYCKEL. Variabler: TEAM_ID, APNS_KEY_ID, TOPIC.
import { DurableObject } from 'cloudflare:workers';
import { namnAvKod, namnText } from './namn.js';

const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'GET, POST, OPTIONS', 'access-control-allow-headers': 'content-type' };
const svar = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', ...CORS } });
const TOKEN_RE = /^[0-9a-f]{64,200}$/i;
const ID_RE = /^[0-9a-f]{32}$/;
const KOD_RE = /^[A-HJ-NP-Z2-9]{6}$/;
const KODTECKEN = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const H = 3600e3, DAG = 24 * H;
const TYST = 6 * DAG, MELLAN = 4 * DAG, SLUTA = 21 * DAG;
const EPOK = Date.UTC(2026, 11, 1);           // dag 0 = 2026-12-01
const MAX_VANNER = 50, INNE = 5 * 60e3, SPARA_DAGENS = 60, GLOM_SPELARE = 56 * DAG, GLOM_TOKEN = 28 * DAG;   // integritetssidan: vänner 8 veckor, pushkod 4 veckor

const TEXT = {
  tillbaka: {
    sv: 'Abbot Hoo har huggit nya stenar åt dig. Klostret väntar! 🦉',
    en: 'Abbot Hoo has carved new stones for you. The abbey is waiting! 🦉',
  },
  nyvan: {
    sv: (namn) => `${namn} lade till dig som vän i klostret. 🦉`,
    en: (namn) => `${namn} added you as a friend at the abbey. 🦉`,
  },
  dagens: {
    sv: (namn, n) => `${namn} klarade dagens pussel med ${n} block. Kan du slå det?`,
    en: (namn, n) => `${namn} finished today's puzzle with ${n} blocks. Can you beat that?`,
  },
};
const sprak = (l) => (l === 'sv' ? 'sv' : 'en');
const mss = (t) => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
// telefonens lokala timme och lokala dagnummer: tz = Date.getTimezoneOffset() (minuter, UTC − lokal)
const lokalTimme = (nu, tz) => new Date(nu - (tz || 0) * 60000).getUTCHours();
const lokalDag = (nu, tz) => Math.floor((nu - (tz || 0) * 60000 - EPOK) / DAG);
const dagNu = (nu) => Math.floor((nu - EPOK) / DAG);
const vaken = (nu, tz) => { const h = lokalTimme(nu, tz); return h >= 8 && h < 21; };   // aldrig push 21–08
const hel = (v) => (typeof v === 'number' && Number.isInteger(v) ? v : (typeof v === 'string' && /^-?\d{1,9}$/.test(v) ? +v : NaN));
const klampTz = (v) => Math.max(-840, Math.min(720, Math.round(+v || 0)));

// ---------- APNs (samma upplägg som Santa Surfer, Knuffrakan och Earn Your Time) ----------
let jwt = null, jwtT = 0;
const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
async function apnsJwt(env) {
  const s = Math.floor(Date.now() / 1000);
  if (jwt && s - jwtT < 50 * 60) return jwt;
  const pem = String(env.APNS_KEY || '').replace(/-----[^-]+-----/g, '').replace(/\s+/g, '');
  const der = Uint8Array.from(atob(pem), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8', der, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const enc = (o) => b64u(new TextEncoder().encode(JSON.stringify(o)));
  const h = enc({ alg: 'ES256', kid: env.APNS_KEY_ID }), k = enc({ iss: env.TEAM_ID, iat: s });
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, new TextEncoder().encode(`${h}.${k}`));
  jwt = `${h}.${k}.${b64u(sig)}`; jwtT = s;
  return jwt;
}
// typ = 'tillbaka' | 'van' (klienten läser fältet), collapse = apns-collapse-id (en ny notis ersätter den gamla)
async function skickaPush(env, token, body, typ = 'tillbaka', collapse = typ) {
  if (!env.APNS_KEY) return { status: 0, reason: 'ingen APNS_KEY' };
  const r = await fetch(`https://api.push.apple.com/3/device/${token}`, {
    method: 'POST',
    headers: {
      authorization: `bearer ${await apnsJwt(env)}`, 'apns-topic': env.TOPIC, 'apns-push-type': 'alert', 'apns-priority': '5',
      'apns-expiration': String(Math.floor(Date.now() / 1000) + 6 * 3600), 'apns-collapse-id': collapse, 'content-type': 'application/json',
    },
    body: JSON.stringify({ aps: { alert: { title: 'Owlstone Blocks', body }, sound: 'default' }, typ }),
  });
  if (r.status === 200) return { status: 200 };
  const f = await r.json().catch(() => ({}));
  return { status: r.status, reason: f.reason || '' };
}
const borta = (r) => r.status === 410 || /BadDeviceToken|DeviceTokenNotForTopic|Unregistered/.test(r.reason || '');

const hubOf = (env) => env.HUB.get(env.HUB.idFromName('hub'));

// timjobbet (körs av hubbens larm): kom-tillbaka-push + städning
async function tillbaka(env, nu, hub) {
  await hub.stada(nu);
  const lista = await hub.plan(nu);
  const res = await Promise.all(lista.map((p) => skickaPush(env, p.token, TEXT.tillbaka[sprak(p.lang)]).catch((e) => ({ status: 0, reason: String(e) }))));
  await hub.skickat(lista.filter((p, i) => res[i].status === 200).map((p) => p.token), nu);
  const bort = lista.filter((p, i) => borta(res[i])).map((p) => p.token);
  if (bort.length) await hub.glom(bort);
  return { skickade: res.filter((r) => r.status === 200).length, borttagna: bort.length, fel: res.filter((r) => r.status !== 200 && !borta(r)).length };
}

// vänpush: lista = [{id, token, text, collapse, bokad}] – bokad = dagens enda vänpush är redan antecknad hos mottagaren
async function skickaVanpush(env, lista) {
  if (!lista.length) return;
  const hub = hubOf(env);
  const res = await Promise.all(lista.map((p) => skickaPush(env, p.token, p.text, 'van', p.collapse).catch((e) => ({ status: 0, reason: String(e) }))));
  const bort = lista.filter((p, i) => borta(res[i])).map((p) => p.token);
  if (bort.length) await hub.glom(bort);
  // gick den inte fram av annat skäl får mottagaren en ny chans samma dag
  const angra = lista.filter((p, i) => p.bokad && res[i].status !== 200 && !borta(res[i])).map((p) => p.id);
  if (angra.length) await hub.angraVanpush(angra);
}

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    let stig = url.pathname;
    if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
    const hub = hubOf(env);
    if (req.method === 'GET' && stig === '/') return svar({ ok: true, tjanst: 'Owlstone Blocks', ...(await hub.antal()) });
    if (req.method !== 'POST') return svar({ ok: false, fel: 'bara POST' }, 405);
    let d;
    try {
      const txt = await req.text();
      if (txt.length > 20000) return svar({ ok: false, fel: 'for_stort' }, 413);
      d = JSON.parse(txt);
    } catch { return svar({ ok: false, fel: 'trasig JSON' }, 400); }
    if (!d || typeof d !== 'object' || Array.isArray(d)) return svar({ ok: false, fel: 'trasig JSON' }, 400);
    const nu = Date.now();

    // ---------- testadresserna ----------
    let torr = false;   // torr = gör allt utom att skicka pushen (svaret visar vad som skulle ha skickats)
    if (stig.startsWith('/test/')) {
      if (!env.TEST_NYCKEL || String(d.nyckel || '') !== env.TEST_NYCKEL) return svar({ ok: false, fel: 'fel nyckel' }, 403);
      if (stig === '/test/plan') return svar({ ok: true, plan: (await hub.plan(+d.nu || nu)).map((p) => p.token) });
      if (stig === '/test/larm') return svar({ ok: true, larm: await hub.larm() });
      if (stig === '/test/skicka') {
        const tok = String(d.token || '');
        if (!TOKEN_RE.test(tok)) return svar({ ok: false, fel: 'token' }, 400);
        return svar({ ok: true, apple: await skickaPush(env, tok, TEXT.tillbaka.sv) });
      }
      if (stig === '/test/stada') {
        const ids = (Array.isArray(d.ids) ? d.ids : []).slice(0, 500).map(String).filter((i) => ID_RE.test(i));
        const tokens = (Array.isArray(d.tokens) ? d.tokens : []).slice(0, 500).map(String).filter((t) => TOKEN_RE.test(t));
        return svar({ ok: true, borttagna: await hub.tabort(ids, tokens) });
      }
      if (stig !== '/test/van' && stig !== '/test/dagens') return svar({ ok: false, fel: 'okänd adress' }, 404);
      torr = true; stig = stig.slice(5);
    }

    // ---------- pushkoden utan spelare (som förr) ----------
    const id = typeof d.id === 'string' ? d.id.toLowerCase() : '';
    const lang = sprak(d.lang), tz = klampTz(d.tz);
    if (stig === '/av' || (stig === '/token' && !ID_RE.test(id))) {
      const token = String(d.token || '').toLowerCase();
      if (!TOKEN_RE.test(token)) return svar({ ok: false, fel: 'token' }, 400);
      if (stig === '/av') { await hub.glom([token]); return svar({ ok: true }); }
      if (d.on === false) { await hub.glom([token]); return svar({ ok: true, av: true }); }
      await hub.sparaKod(token, lang, tz, nu);
      return svar({ ok: true });
    }

    // ---------- allt annat kräver spelar-id ----------
    if (!ID_RE.test(id)) return svar({ ok: false, fel: 'id' }, 400);
    const kod = String(d.kod || '').trim().toUpperCase().slice(0, 12);

    if (stig === '/hej' || stig === '/token') {
      const tok = typeof d.token === 'string' && TOKEN_RE.test(d.token) ? d.token.toLowerCase() : null;
      if (stig === '/token' && !tok && d.on !== false) return svar({ ok: false, fel: 'token' }, 400);
      const r = await hub.hej(id, lang, tz, tok, d.on === false, nu);
      return svar({ ok: true, kod: r.kod, namn: namnAvKod(r.kod) });
    }
    if (stig === '/van') {
      if (!KOD_RE.test(kod)) return svar({ ok: false, fel: 'okand_kod' });
      const r = await hub.van(id, kod, nu);
      if (r.fel) return svar({ ok: false, fel: r.fel });
      const ut = { ok: true, van: r.van, ny: r.ny };
      if (torr) ut.push = r.push.map((p) => ({ kod: p.kod, text: p.text }));
      else ctx.waitUntil(skickaVanpush(env, r.push));
      return svar(ut);
    }
    if (stig === '/bort') {
      if (KOD_RE.test(kod)) await hub.bort(id, kod, nu);
      return svar({ ok: true });
    }
    if (stig === '/dagens') {
      const dag = hel(d.dag), t = hel(d.t), h = hel(d.h), s = hel(d.s);
      if (!(Math.abs(dag - dagNu(nu)) <= 1)) return svar({ ok: false, fel: 'dag' });
      if (!(t >= 5 && t <= 86400 && h >= 0 && h <= 99 && s >= 1 && s <= 3)) return svar({ ok: false, fel: 'resultat' });
      const r = await hub.losDagens(id, dag, t, h, s, nu);
      const ut = { ok: true, plats: r.plats, ny: r.ny, dagens: r.dagens };
      if (torr) ut.push = r.push.map((p) => ({ kod: p.kod, text: p.text }));
      else ctx.waitUntil(skickaVanpush(env, r.push));
      return svar(ut);
    }
    if (stig === '/vanner') {
      let dag = hel(d.dag);
      if (!(Math.abs(dag - dagNu(nu)) <= 1)) dag = dagNu(nu);
      return svar({ ok: true, ...(await hub.vanner(id, dag, nu)) });
    }
    return svar({ ok: false, fel: 'okänd adress' }, 404);
  },
};

// ---------- Hubben: allt i SQLite ----------
// spelare  id (32 hex, hemligt), kod (vänkoden, unik), token (pushkoden eller NULL), lang, tz (minuter),
//          sedd (ms, senast appen hördes av), skickat (ms, senaste kom-tillbaka-push),
//          vanpush_dag (mottagarens lokala dagnummer för senaste vänpushen – högst en per dag)
//          En pushkod utan spelare (gamla /token) ligger som en rad med id 'tok:<koden>' och kod NULL.
// vanner   a, b – båda riktningarna sparas (a→b och b→a)
// dagens   id, dag, t (sekunder), h (tips), s (stjärnor) – första resultatet per dag
export class Hub extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS spelare (id TEXT PRIMARY KEY, kod TEXT UNIQUE, token TEXT, lang TEXT NOT NULL, tz INTEGER NOT NULL,
        sedd INTEGER NOT NULL, skickat INTEGER, vanpush_dag INTEGER);
      CREATE INDEX IF NOT EXISTS spelare_sedd ON spelare (sedd);
      CREATE INDEX IF NOT EXISTS spelare_token ON spelare (token);
      CREATE TABLE IF NOT EXISTS vanner (a TEXT NOT NULL, b TEXT NOT NULL, PRIMARY KEY (a, b));
      CREATE TABLE IF NOT EXISTS dagens (id TEXT NOT NULL, dag INTEGER NOT NULL, t INTEGER NOT NULL, h INTEGER NOT NULL, s INTEGER NOT NULL, PRIMARY KEY (id, dag));
      CREATE INDEX IF NOT EXISTS dagens_dag ON dagens (dag);`);
    // timjobbet: larmet sätts första gången hubben vaknar och ställer sedan om sig självt
    ctx.blockConcurrencyWhile(async () => { if ((await ctx.storage.getAlarm()) == null) await ctx.storage.setAlarm(Date.now() + H); });
  }
  async alarm() {
    try { await tillbaka(this.env, Date.now(), this); } catch (e) { console.log('timjobbet: ' + e); }
    await this.ctx.storage.setAlarm(Date.now() + H);
  }
  larm() { return this.ctx.storage.getAlarm(); }
  en(q, ...p) { return this.sql.exec(q, ...p).toArray()[0] || null; }
  alla(q, ...p) { return this.sql.exec(q, ...p).toArray(); }

  antal() {
    return {
      spelare: this.en('SELECT COUNT(*) AS n FROM spelare WHERE kod IS NOT NULL').n,
      koder: this.en('SELECT COUNT(*) AS n FROM spelare WHERE token IS NOT NULL').n,
    };
  }
  nyKod() {
    for (;;) {
      const b = crypto.getRandomValues(new Uint8Array(6));
      const kod = Array.from(b, (x) => KODTECKEN[x & 31]).join('');
      if (!this.en('SELECT 1 AS x FROM spelare WHERE kod = ?', kod)) return kod;
    }
  }
  // spelaren finns (skapas annars med en ny vänkod) och har hörts av nu
  finns(id, nu) {
    const r = this.en('SELECT * FROM spelare WHERE id = ?', id);
    if (r) { this.sql.exec('UPDATE spelare SET sedd = ? WHERE id = ?', nu, id); return r; }
    const kod = this.nyKod();
    this.sql.exec('INSERT INTO spelare (id, kod, lang, tz, sedd) VALUES (?, ?, ?, ?, ?)', id, kod, 'en', 0, nu);
    return { id, kod, token: null, lang: 'en', tz: 0, sedd: nu, skickat: null, vanpush_dag: null };
  }
  // en pushkod hör till högst en rad
  slappKod(token, utomId) {
    this.sql.exec('UPDATE spelare SET token = NULL WHERE token = ? AND id != ?', token, utomId);
    this.sql.exec('DELETE FROM spelare WHERE kod IS NULL AND token IS NULL');
  }
  hej(id, lang, tz, token, av, nu) {
    const r = this.finns(id, nu);
    this.sql.exec('UPDATE spelare SET lang = ?, tz = ? WHERE id = ?', lang, tz, id);
    if (av) this.sql.exec('UPDATE spelare SET token = NULL WHERE id = ?', id);
    else if (token) { this.slappKod(token, id); this.sql.exec('UPDATE spelare SET token = ? WHERE id = ?', token, id); }
    return { kod: r.kod };
  }
  // gamla /token utan spelar-id: bara pushkoden. Hör koden redan till en spelare uppdateras den spelaren.
  sparaKod(token, lang, tz, nu) {
    const r = this.en('SELECT id FROM spelare WHERE token = ?', token);
    if (r) this.sql.exec('UPDATE spelare SET lang = ?, tz = ?, sedd = ? WHERE id = ?', lang, tz, nu, r.id);
    else this.sql.exec('INSERT INTO spelare (id, kod, token, lang, tz, sedd) VALUES (?, NULL, ?, ?, ?, ?)', 'tok:' + token, token, lang, tz, nu);
  }
  // pushkoderna tas bort (spelaren är kvar); svarar med antalet
  glom(tokens) {
    let n = 0;
    for (const t of tokens) {
      n += this.en('SELECT COUNT(*) AS n FROM spelare WHERE token = ?', t).n;
      this.sql.exec('UPDATE spelare SET token = NULL WHERE token = ?', t);
    }
    this.sql.exec('DELETE FROM spelare WHERE kod IS NULL AND token IS NULL');
    return n;
  }
  skickat(tokens, nu) { for (const t of tokens) this.sql.exec('UPDATE spelare SET skickat = ? WHERE token = ?', nu, t); }
  angraVanpush(ids) { for (const i of ids) this.sql.exec('UPDATE spelare SET vanpush_dag = NULL WHERE id = ?', i); }
  // vilka som ska få en kom-tillbaka-push nu: tysta i 6–21 dagar, ingen push på 4 dagar, klockan 17–19 hos dem
  plan(nu) {
    return this.alla('SELECT token, lang, tz FROM spelare WHERE token IS NOT NULL AND sedd < ? AND sedd > ? AND (skickat IS NULL OR skickat < ?) LIMIT 500',
      nu - TYST, nu - SLUTA, nu - MELLAN)
      .filter((r) => { const h = lokalTimme(nu, r.tz); return h >= 17 && h < 20; });
  }
  // timjobbets städning: vi sparar inte mer än funktionen kräver
  stada(nu) {
    this.sql.exec('DELETE FROM dagens WHERE dag < ?', dagNu(nu) - SPARA_DAGENS);
    this.sql.exec('DELETE FROM spelare WHERE kod IS NULL AND sedd < ?', nu - SLUTA - 7 * DAG);   // lösa pushkoder
    this.sql.exec('UPDATE spelare SET token = NULL WHERE token IS NOT NULL AND sedd < ?', nu - GLOM_TOKEN);
    const gamla = this.alla('SELECT id FROM spelare WHERE sedd < ? LIMIT 500', nu - GLOM_SPELARE).map((r) => r.id);
    this.tabort(gamla, []);
  }
  // tar bort spelare helt (vänner och resultat också) och lösa pushkoder; svarar med antalet borttagna rader i spelare
  tabort(ids, tokens) {
    let n = 0;
    for (const i of ids) {
      n += this.en('SELECT COUNT(*) AS n FROM spelare WHERE id = ?', i).n;
      this.sql.exec('DELETE FROM vanner WHERE a = ? OR b = ?', i, i);
      this.sql.exec('DELETE FROM dagens WHERE id = ?', i);
      this.sql.exec('DELETE FROM spelare WHERE id = ?', i);
    }
    for (const t of tokens) {
      n += this.en('SELECT COUNT(*) AS n FROM spelare WHERE id = ?', 'tok:' + t.toLowerCase()).n;
      this.sql.exec('DELETE FROM spelare WHERE id = ?', 'tok:' + t.toLowerCase());
    }
    return n;
  }

  // ---------- vänner ----------
  antalVanner(id) { return this.en('SELECT COUNT(*) AS n FROM vanner WHERE a = ?', id).n; }
  van(id, kod, nu) {
    const jag = this.finns(id, nu);
    const hen = this.en('SELECT * FROM spelare WHERE kod = ?', kod);
    if (!hen) return { fel: 'okand_kod' };
    if (hen.id === id) return { fel: 'egen_kod' };
    const van = { kod: hen.kod, namn: namnAvKod(hen.kod) };
    if (this.en('SELECT 1 AS x FROM vanner WHERE a = ? AND b = ?', id, hen.id)) return { van, ny: false, push: [] };
    if (this.antalVanner(id) >= MAX_VANNER || this.antalVanner(hen.id) >= MAX_VANNER) return { fel: 'for_manga' };
    this.sql.exec('INSERT OR IGNORE INTO vanner (a, b) VALUES (?, ?), (?, ?)', id, hen.id, hen.id, id);
    const push = [];
    if (hen.token && vaken(nu, hen.tz)) {
      const l = sprak(hen.lang);
      push.push({ id: hen.id, kod: hen.kod, token: hen.token, text: TEXT.nyvan[l](namnText(namnAvKod(jag.kod), l)), collapse: 'nyvan', bokad: false });
    }
    return { van, ny: true, push };
  }
  bort(id, kod, nu) {
    this.finns(id, nu);
    const hen = this.en('SELECT id FROM spelare WHERE kod = ?', kod);
    if (hen) this.sql.exec('DELETE FROM vanner WHERE (a = ? AND b = ?) OR (a = ? AND b = ?)', id, hen.id, hen.id, id);
  }

  // ---------- dagens pussel ----------
  losDagens(id, dag, t, h, s, nu) {
    const jag = this.finns(id, nu);
    let rad = this.en('SELECT t, h, s FROM dagens WHERE id = ? AND dag = ?', id, dag);
    const ny = !rad;
    if (ny) { this.sql.exec('INSERT INTO dagens (id, dag, t, h, s) VALUES (?, ?, ?, ?, ?)', id, dag, t, h, s); rad = { t, h, s }; }
    const plats = 1 + this.en('SELECT COUNT(*) AS n FROM vanner v JOIN dagens d ON d.id = v.b WHERE v.a = ? AND d.dag = ? AND d.t < ?', id, dag, rad.t).n;
    const push = [];
    if (ny) {
      const namn = namnAvKod(jag.kod);
      const kandidater = this.alla(`SELECT s.id, s.kod, s.token, s.lang, s.tz, s.vanpush_dag FROM vanner v JOIN spelare s ON s.id = v.b
        WHERE v.a = ? AND s.token IS NOT NULL AND NOT EXISTS (SELECT 1 FROM dagens d WHERE d.id = s.id AND d.dag = ?)`, id, dag);
      for (const r of kandidater) {
        const ld = lokalDag(nu, r.tz);
        if (!vaken(nu, r.tz) || r.vanpush_dag === ld) continue;
        // antecknas direkt, så att två vänner som löser samtidigt inte ger två notiser
        this.sql.exec('UPDATE spelare SET vanpush_dag = ? WHERE id = ?', ld, r.id);
        const l = sprak(r.lang);
        push.push({ id: r.id, kod: r.kod, token: r.token, text: TEXT.dagens[l](namnText(namn, l), rad.t), collapse: 'van', bokad: true });
      }
    }
    return { plats, ny, dagens: rad, push };
  }
  // antal dagar i rad med löst dagens, räknat bakåt från dag (eller dag − 1 om dag inte är löst än)
  svit(id, dag) {
    const dagar = new Set(this.alla('SELECT dag FROM dagens WHERE id = ? AND dag <= ? AND dag > ?', id, dag, dag - SPARA_DAGENS - 2).map((r) => r.dag));
    let d = dagar.has(dag) ? dag : dag - 1, n = 0;
    while (dagar.has(d)) { n++; d--; }
    return n;
  }
  vanner(id, dag, nu) {
    const jag = this.finns(id, nu);
    const lista = this.alla(`SELECT s.id, s.kod, s.sedd, d.t, d.h, d.s FROM vanner v JOIN spelare s ON s.id = v.b
      LEFT JOIN dagens d ON d.id = s.id AND d.dag = ? WHERE v.a = ?`, dag, id)
      .map((r) => ({ kod: r.kod, namn: namnAvKod(r.kod), inne: nu - r.sedd < INNE, dagens: r.t == null ? null : { t: r.t, h: r.h, s: r.s }, svit: this.svit(r.id, dag) }))
      .sort((x, y) => (x.dagens && y.dagens ? x.dagens.t - y.dagens.t || x.dagens.h - y.dagens.h : (x.dagens ? -1 : y.dagens ? 1 : y.svit - x.svit)) || (x.kod < y.kod ? -1 : 1));
    return { kod: jag.kod, namn: namnAvKod(jag.kod), dagens: this.en('SELECT t, h, s FROM dagens WHERE id = ? AND dag = ?', id, dag), svit: this.svit(id, dag), vanner: lista };
  }
}
