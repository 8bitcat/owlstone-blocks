// Notiserna (grundreglerna: notiser som får folk att komma tillbaka + push från vår egen server).
// - Lokala notiser schemaläggs när appen går i bakgrunden: «dagens pussel väntar» nästa dag vid den tid spelaren
//   brukar spela, en räddningsnotis på kvällen om sviten håller på att gå ut, och en sista efter tre och sju dagar.
//   Texterna roteras (15 varianter, texts.js) så att samma inte kommer två gånger i rad.
// - Pushkoden skickas till owlstone.8bitcat.io (server/), som skickar vänpush («X klarade dagens pussel med 12 block»)
//   och en «Abbot Hoo har huggit nya stenar»-push till den som inte öppnat spelet på 6 dagar.
// Regler: högst 2 lokala per dag, inga 21–08, lov frågas efter första lösta banorna (inte vid start) med spelets egen
// ruta före Apples, och efter 14 dagar utan appen kommer inget mer lokalt.
// Läget sparas för sig (owlstone.notis), så att «Börja om» inte frågar om lov igen.
import { t } from './i18n.js';
import { streakNow, giftReady } from './gavor.js';
import { dailyDone } from './state.js';
import { NOTIS_DAILY } from './texts.js';
import { ROOMS, curRoom, roomPct, allDone } from './abbey.js';
import { hello } from './vanner.js';

const KEY = 'owlstone.notis';
const plugins = () => { try { return window.Capacitor?.isNativePlatform?.() ? window.Capacitor.Plugins || {} : {}; } catch { return {}; } };
const TESTN = (() => { try { return new URLSearchParams(location.search).has('testnotis'); } catch { return false; } })();
const LN = () => plugins().LocalNotifications || (TESTN ? { checkPermissions: async () => ({ display: 'prompt' }), requestPermissions: async () => ({ display: 'granted' }) } : null);
const PN = () => plugins().PushNotifications || null;
const H = 3600000, DAY = 24 * H;
const IDS = { tomorrow: 501, streak: 502, back3: 503, back7: 504 };
const st8 = (h) => { try { window.stats8?.h(h); } catch { /* ingen statistik */ } };

function read() { try { return { asked: false, token: '', hours: [], rot: 0, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return { asked: false, token: '', hours: [], rot: 0 }; } }
const N = read();
function persistN() { try { localStorage.setItem(KEY, JSON.stringify(N)); } catch { /* ingen lagring */ } }
export const pushToken = () => (N.on === false ? '' : N.token);

// roterande texter för «kom tillbaka i morgon» (15 st, texts.js)
const DAILY_TEXTS = NOTIS_DAILY;
function allowed(ms) {
  const d = new Date(ms);
  if (d.getHours() >= 21) { d.setDate(d.getDate() + 1); d.setHours(9, 0, 0, 0); } else if (d.getHours() < 8) d.setHours(9, 0, 0, 0);
  return d.getTime();
}
const at = (daysAhead, h, m = 0) => { const d = new Date(); d.setDate(d.getDate() + daysAhead); d.setHours(h, m, 0, 0); return d.getTime(); };
// tiden spelaren brukar spela (medianen av de senaste starterna), annars nu
function usualHour() {
  const hs = N.hours.slice().sort((a, b) => a - b);
  const h = hs.length ? hs[hs.length >> 1] : new Date().getHours();
  return Math.min(20, Math.max(9, h));
}

// alla notiser som borde ligga i kö just nu: [{ id, t, body }]
export function plan(now = Date.now()) {
  const out = [], n = streakNow(now), todayTaken = !giftReady(now);
  const pick = (k) => t(DAILY_TEXTS[(N.rot + k) % DAILY_TEXTS.length]);
  // i dag: sviten går ut i kväll (bara om dagens kort inte är taget och sviten är värd att rädda)
  if (!todayTaken && n >= 2 && new Date(now).getHours() < 19) out.push({ id: IDS.streak, prio: 0, t: at(0, 19, 30), body: t('Din serie på {0} dagar går ut i kväll. Ett tryck i klostret räddar den!', n) });
  out.push({ id: IDS.tomorrow, prio: 1, t: at(1, usualHour()), body: pick(0) });
  if (todayTaken && n >= 2) out.push({ id: IDS.streak, prio: 0, t: at(1, 19, 30), body: t('Din serie på {0} dagar går ut i kväll. Ett tryck i klostret räddar den!', n) });
  // rummet som nästan är klart: «Biblioteket är 92 % klart. Två rader till?»
  { const i = curRoom(), pc = roomPct(i); out.push({ id: IDS.back3, prio: 2, t: at(3, 17), body: !allDone() && pc >= 50 ? t('{0} är {1} % klart. Två rader till?', t(ROOMS[i].name), pc) : pick(1) }); }
  out.push({ id: IDS.back7, prio: 3, t: at(7, 17, 30), body: t('Abbot Hoo undrar var du är. Klostret och en gåva väntar.') });
  for (const x of out) { x.t = allowed(x.t); x.title = 'Owlstone Blocks'; }
  const perDay = new Map(), keep = [];
  for (const x of out.sort((a, b) => a.prio - b.prio)) { const d = new Date(x.t).toDateString(), c = perDay.get(d) || 0; if (c < 2) { perDay.set(d, c + 1); keep.push(x); } }
  return keep.filter((x) => x.t > now && x.t < now + 14 * DAY).sort((a, b) => a.t - b.t);
}

async function granted() { const ln = LN(); if (!ln) return false; try { return (await ln.checkPermissions())?.display === 'granted'; } catch { return false; } }
async function schedule() {
  const ln = LN(); if (!ln || N.on === false || !(await granted())) return;
  try {
    await ln.cancel({ notifications: Object.values(IDS).map((id) => ({ id })) }).catch(() => {});
    const list = plan();
    N.rot = (N.rot + 2) % DAILY_TEXTS.length; persistN();
    if (list.length) await ln.schedule({ notifications: list.map((x) => ({ id: x.id, title: x.title, body: x.body, extra: { open: x.id === IDS.streak ? 'gava' : 'dagens' }, schedule: { at: new Date(x.t), allowWhileIdle: true } })) });
  } catch (e) { console.warn('notiser:', e?.message || e); }
}
async function clearLocal() { const ln = LN(); if (!ln) return; try { await ln.cancel({ notifications: Object.values(IDS).map((id) => ({ id })) }); } catch { /* ok */ } }

async function registerPush() {
  const pn = PN(); if (!pn) return;
  try {
    const p = await pn.checkPermissions();
    if (p?.receive === 'prompt') await pn.requestPermissions();
    if ((await pn.checkPermissions())?.receive === 'granted') await pn.register();
  } catch { /* ok */ }
}

// efter spelets egen ruta: iOS-rutan en gång (lokala notiser), sedan push
export async function askOnce() {
  const ln = LN(); if (!ln || N.asked) return;
  N.asked = true; persistN();
  try {
    if ((await ln.checkPermissions())?.display === 'prompt') {
      const r = await ln.requestPermissions();
      st8(r?.display === 'granted' ? 'notis_ja' : 'notis_nej');
    }
  } catch { /* ok */ }
  registerPush();
}
export const canAsk = () => !!LN() && !N.asked;
// «Inte nu» i spelets ruta: frågan ställs inte igen (kan slås på i inställningarna)
export function declineAsk() { N.asked = true; persistN(); st8('notis_nej'); }
export const notisOn = () => N.asked && N.on !== false;
export const notisAvailable = () => !!LN();
export function setNotis(on) {
  N.on = !!on; persistN();
  if (on && !N.asked) askOnce(); else if (on) registerPush();
  if (!on) clearLocal();
  hello();
}

// vid start: lyssna på tryck (djuplänk: notisen öppnar dagens pussel eller gåvan), pushkoden till servern,
// schemalägg när appen göms
export function startNotify(G) {
  const h = new Date().getHours(); N.hours.push(h); if (N.hours.length > 14) N.hours.shift(); persistN();
  const ln = LN(), pn = PN();
  const open = (extra) => { st8('notis_oppnad'); const o = extra?.open || (extra?.typ === 'van' ? 'vanner' : 'dagens'); G.deepLink?.(o); };
  if (ln) ln.addListener?.('localNotificationActionPerformed', (e) => open(e?.notification?.extra));
  if (pn) {
    pn.addListener?.('registration', (tok) => { if (tok?.value) { N.token = tok.value; persistN(); hello(); } });
    pn.addListener?.('pushNotificationActionPerformed', (e) => open(e?.notification?.data));
    if (N.asked && N.on !== false) registerPush();
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) schedule(); else { clearLocal(); hello(); } });
  clearLocal();
  hello();
}
export const _notis = { N, plan, DAILY_TEXTS };
