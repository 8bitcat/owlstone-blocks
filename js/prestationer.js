// Game Center i spelet (bonus 12, 1.0 bygge 2): topplistorna och prestationerna, när de rapporteras och rutan
// «Game Center» (menus.js 'gc'). Transporten till Apple är js/gamecenter.js (no-op på webben och utan Game Center).
// Texterna (sv/how) går genom t() och finns i js/i18n-en.js och språkfilerna; app/gamecenter/gor-data.mjs läser
// TOPPLISTOR och PREST ur den här filen som text, så id:n och texter är desamma i spelet och i App Store Connect.
//
//   gcCheck()          går igenom alla prestationer och skickar de uppfyllda + topplistorna (billigt, kan anropas ofta)
//   gcMove(ev)         efter varje lagt block: { lines, combo }
//   gcRound(score)     när en omgång är slut (bästa poäng, rader totalt)
//   gcDaily(used)      när dagens pussel är klarat (färst block)
//   gcWinter(lit = 5)  vinterhändelsen: lit = tända lyktor av 5 (5 = prestationen 'winter' klar)
// Inget här väntar på Game Center: alla anrop är «skicka och glöm».
import { save, persist } from './state.js';
import { roomsDone, STONES, stoneOpen } from './abbey.js';
import { gv } from './gavor.js';
import { V } from './vanner.js';
import { gcAchieve, gcScore } from './gamecenter.js';

// samma nycklar som GC.lb i gamecenter.js
export const TOPPLISTOR = [
  { id: 'best_score', sv: 'Bästa omgång' },
  { id: 'lines', sv: 'Rader totalt' },
  { id: 'daily', sv: 'Dagens pussel: färst block' },
];

// spelets egna märken (sparas för sig, så att «Börja om» inte tar bort dem)
const KEY = 'owlstone.prest';
const mk = (() => { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch { return {}; } })();
const mark = (k, v = 1) => { if (mk[k] && mk[k] >= v) return; mk[k] = v; try { localStorage.setItem(KEY, JSON.stringify(mk)); } catch { /* ok */ } };
const dagar = () => Object.values(save.daily || {});
// vinterhändelsen (js/vinter.js) sparar läget i owlstone.fest.lage: n = tända lyktor, owl = Vinterugglan
const vinter = () => { try { const f = JSON.parse(localStorage.getItem('owlstone.fest.lage') || '{}') || {}; return Math.max(f.owl ? 5 : 0, f.n | 0, mk.winter | 0); } catch { return mk.winter | 0; } };

// prestationerna: samma nycklar som GC.ach i gamecenter.js OCH app/gamecenter/data.json
// have() = klar; pct() (valfri) = hur långt på väg, 0–100, skickas som delvis klar
export const PREST = [
  { id: 'first_line', sv: 'Första raden', how: 'Rensa din första rad', have: () => !!mk.line || (save.lines | 0) > 0 },
  { id: 'combo_3', sv: 'Kombo ×3', how: 'Gör en kombo i tre drag i rad', have: () => (mk.combo | 0) >= 3 },
  { id: 'lines_3', sv: 'Tre på en gång', how: 'Rensa tre rader eller kolumner med ett block', have: () => (mk.multi | 0) >= 3 },
  { id: 'score_1000', sv: 'Tusen poäng', how: 'Få 1000 poäng i en omgång', have: () => (save.best | 0) >= 1000 },
  { id: 'score_3000', sv: 'Mästarmurare', how: 'Få 3000 poäng i en omgång', have: () => (save.best | 0) >= 3000 },
  { id: 'room_1', sv: 'Kapellet står', how: 'Bygg klart det första rummet', have: () => roomsDone() >= 1 },
  { id: 'room_6', sv: 'Halva klostret', how: 'Bygg klart sex rum', have: () => roomsDone() >= 6, pct: () => roomsDone() / 6 * 100 },
  { id: 'room_12', sv: 'Hela klostret', how: 'Bygg klart alla tolv rum', have: () => roomsDone() >= 12, pct: () => roomsDone() / 12 * 100 },
  { id: 'stones', sv: 'Alla stensorter', how: 'Lås upp alla fem stensorter', have: () => STONES.every((s) => stoneOpen(s)) },
  { id: 'daily_1', sv: 'Dagens pussel', how: 'Klara dagens pussel', have: () => dagar().length > 0 },
  { id: 'daily_master', sv: 'Som mästaren', how: 'Klara dagens pussel med lika få block som mästaren', have: () => !!mk.master || dagar().some((d) => d.stars >= 3) },
  { id: 'daily_7', sv: 'En vecka pussel', how: 'Klara dagens pussel sju olika dagar', have: () => Math.max(mk.days | 0, dagar().length) >= 7, pct: () => Math.max(mk.days | 0, dagar().length) / 7 * 100 },
  { id: 'streak_7', sv: 'En vecka i rad', how: 'Öppna klostret sju dagar i rad', have: () => (gv.best | 0) >= 7, pct: () => (gv.best | 0) / 7 * 100 },
  { id: 'streak_30', sv: 'En månad i rad', how: 'Öppna klostret 30 dagar i rad', have: () => (gv.best | 0) >= 30, pct: () => (gv.best | 0) / 30 * 100 },
  { id: 'friend', sv: 'Första vännen', how: 'Lägg till en vän med vänkoden', have: () => !!mk.friend || (V.lista || []).length > 0 },
  { id: 'winter', sv: 'Vinterljus', how: 'Tänd fem lyktor under vinterhändelsen', have: () => vinter() >= 5, pct: () => vinter() / 5 * 100 },
];
export const prestDone = (p) => { try { return !!p.have(); } catch { return false; } };
export const prestCount = () => PREST.filter(prestDone).length;

let sistaPct = {};
export function gcCheck() {
  try {
    if ((V.lista || []).length) mark('friend');
    const d = dagar().length; if (d > (mk.days | 0)) mark('days', d);
    for (const p of PREST) {
      if (prestDone(p)) { gcAchieve(p.id, 100); continue; }   // skickas om tyst tills Game Center har tagit emot den
      if (!p.pct) continue;
      const pc = Math.floor(Math.max(0, Math.min(99, p.pct())));
      if (pc > 0 && pc !== sistaPct[p.id]) { sistaPct[p.id] = pc; gcAchieve(p.id, pc); }
    }
    if (save.best > 0) gcScore('best_score', save.best);
    if (save.lines > 0) gcScore('lines', save.lines);
  } catch { /* Game Center får aldrig stoppa spelet */ }
}
export function gcMove(ev) {
  try {
    let ny = false;
    if (ev.lines > 0 && !mk.line) { mark('line'); ny = true; }
    if ((ev.combo | 0) > (mk.combo | 0)) { mark('combo', ev.combo | 0); ny = true; }
    if ((ev.lines | 0) > (mk.multi | 0)) { mark('multi', ev.lines | 0); ny = true; }
    if (ny) gcCheck();
  } catch { /* ok */ }
}
export function gcRound() { gcCheck(); }
export function gcDaily(used, stars) {
  try {
    if (stars >= 3) mark('master');
    if (used > 0) gcScore('daily', used);
    gcCheck();
  } catch { /* ok */ }
}
export function gcWinter(lit = 5) {
  try { mark('winter', Math.max(0, Math.min(5, lit | 0))); gcCheck(); } catch { /* ok */ }
}
// provet
export const _prest = { mk, persist };
