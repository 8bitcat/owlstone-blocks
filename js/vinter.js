// Vinterljus i klostret (händelsen i spelet, bonus 11): 18 dec 2026 – 6 jan 2027. Under händelsen ligger snö på
// klostret och ramen, lyktorna lyser på kullen, och varje dag finns ett vinterpussel: rensa isstenarna. Klarat
// vinterpussel = dagens vintergåva (hjälpmedel) och en tänd lykta. Fem tända lyktor = Vinterugglan flyttar in
// (kosmetisk uggla under Kloster → Ugglor) och Game Center-prestationen 'winter'.
// Datumen kan styras från servern (G4: GET /konfig → {fest: {from, to}}); appen klarar sig med de inbyggda.
// Testläge: ?fest i adressen (pågår oavsett datum), ?fest=YYYY-MM-DD låtsas att det är den dagen.
// Läget sparas för sig (owlstone.fest.lage), så att «Börja om» inte tar bort tända lyktor eller ugglan.
import { SERVER } from './config.js';
import { save, persist, dayNo } from './state.js';
import { draw } from './assets.js';

export const FEST = { from: '2026-12-18', to: '2027-01-06' };
const KEY_DATUM = 'owlstone.fest', KEY_LAGE = 'owlstone.fest.lage';
const ISO = /^\d{4}-\d\d-\d\d$/;
try { const f = JSON.parse(localStorage.getItem(KEY_DATUM) || 'null'); if (ISO.test(f?.from) && ISO.test(f?.to)) Object.assign(FEST, { from: f.from, to: f.to }); } catch { /* ok */ }

// G4: hämtar /konfig tyst (spelet väntar inte); gäller från nästa start och sparas
export function fetchKonfig() {
  try {
    fetch(SERVER + '/konfig', { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : null)).then((k) => {
      if (ISO.test(k?.fest?.from) && ISO.test(k?.fest?.to) && k.fest.from <= k.fest.to) {
        Object.assign(FEST, { from: k.fest.from, to: k.fest.to });
        try { localStorage.setItem(KEY_DATUM, JSON.stringify(FEST)); } catch { /* ok */ }
      }
    }).catch(() => {});
  } catch { /* ok */ }
}

const q = (() => { try { return new URLSearchParams(location.search); } catch { return new URLSearchParams(); } })();
const TEST = q.has('fest');
const TEST_DAG = ISO.test(q.get('fest') || '') ? q.get('fest') : null;
// «nu» för händelsen: testdagen ?fest=2026-12-24 ger den dagen kl. 12 (dagnumret följer med)
export const festMs = () => (TEST_DAG ? Date.parse(TEST_DAG + 'T12:00:00') : Date.now());
const dKey = (ms) => { const d = new Date(ms); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export const festNow = (ms = festMs()) => { const k = dKey(ms); return (TEST && !TEST_DAG) || (k >= FEST.from && k <= FEST.to); };
// dagar kvar inklusive i dag (6 jan = 1)
export const festDaysLeft = (ms = festMs()) => Math.max(1, Math.round((Date.parse(FEST.to + 'T12:00:00') - Date.parse(dKey(ms) + 'T12:00:00')) / 864e5) + 1);
export const festDayNo = () => dayNo(festMs());

// ---------- läget: tända lyktor (dagnummer → 1), ugglan, sett ----------
export const FEST_GOAL = 5;
function read() { try { return { d: {}, n: 0, owl: 0, sett: 0, ...JSON.parse(localStorage.getItem(KEY_LAGE) || '{}') }; } catch { return { d: {}, n: 0, owl: 0, sett: 0 }; } }
export const fv = read();
function persistF() { try { localStorage.setItem(KEY_LAGE, JSON.stringify(fv)); } catch { /* ok */ } }
export const festDoneToday = (no = festDayNo()) => !!fv.d[no];
export const festLit = () => Math.min(FEST_GOAL, fv.n | 0);
export const festOwl = () => !!fv.owl;
export function festSeen() { if (fv.sett) return false; fv.sett = 1; persistF(); return true; }

// dagens vintergåva: hjälpmedel (sju gåvor som går runt, samma för alla en viss dag)
export const FEST_GIFTS = [
  { chisel: 1 }, { swap: 1 }, { chisel: 1, swap: 1 }, { mortar: 250 }, { chisel: 2 }, { swap: 2 }, { chisel: 2, swap: 2 },
];
export const festGift = (no = festDayNo()) => FEST_GIFTS[((no % 7) + 7) % 7];

// klarat vinterpussel → { gift, n, owl (ny uggla just nu) } eller null om dagen redan var klar
export function recordFest(no = festDayNo()) {
  if (fv.d[no]) return null;
  fv.d[no] = 1; fv.n = (fv.n | 0) + 1;
  const g = festGift(no);
  save.chisel += g.chisel || 0; save.swap += g.swap || 0; save.mortar += g.mortar || 0;
  let owl = false;
  if (fv.n >= FEST_GOAL && !fv.owl) { fv.owl = 1; save.owls.vinter = 1; owl = true; }
  persistF(); persist();
  return { gift: g, n: fv.n, owl };
}
// ugglan följer med även efter «Börja om» (save.owls nollas där)
export function syncOwl() { if (fv.owl && !save.owls.vinter) { save.owls.vinter = 1; persist(); } }

// vinterpusslets bräda: samma generator som Dagens pussel men egna frön (isstenar i stället för guldådror)
export const FEST_SEED = 50000;

// ---------- Game Center: prestationen 'winter' (Vinterljus, 5 lyktor) via js/prestationer.js gcWinter(lit) ----------
// laddas dynamiskt så att händelsen fungerar även utan Game Center-delen (webben, äldre bygge)
export function gcFest(lit = festLit()) {
  import('./prestationer.js').then((m) => { try { m.gcWinter?.(lit); } catch { /* ok */ } }).catch(() => {});
}

// ---------- snöfallet: flingor i tre storlekar som singlar ned (ritas ovanpå scenen, under rutorna) ----------
const FLAKES = Array.from({ length: 48 }, (_, i) => { const r = (n) => ((Math.sin(i * 12.9898 + n * 78.233) * 43758.5453) % 1 + 1) % 1; return { x: r(1), y: r(2), v: 7 + r(3) * 10, s: r(4) < 0.55 ? 0 : r(4) < 0.85 ? 1 : 2, w: r(5) * 6 }; });
export function drawSnowfall(c, W, H, t, density = 1) {
  const n = Math.round(FLAKES.length * Math.min(1, density));
  for (let i = 0; i < n; i++) {
    const f = FLAKES[i], sp = f.v * (1 + f.s * 0.35);
    const y = ((f.y * (H + 10) + t * sp) % (H + 10)) - 5;
    const x = ((f.x * W + Math.sin(t * 0.6 + f.w) * 4 + t * 2) % (W + 6) + W + 6) % (W + 6) - 3;
    if (!draw(c, 'flake', Math.round(x) - 2, Math.round(y) - 2, f.s)) { c.fillStyle = '#fdf8ea'; c.fillRect(Math.round(x), Math.round(y), 1, 1); }
  }
}
