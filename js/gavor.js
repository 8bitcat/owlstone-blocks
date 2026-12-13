// DAGENS GÅVA och serien (dagar i rad). Sju kort, ett per kalenderdag man öppnar klostret. En missad dag tar inte bort
// något: kortserien fortsätter där man var. Serien förlåter: ett frysskydd räddar en missad dag (ett nytt var sjunde
// dag i rad, högst två), och 3, 7, 14 och 30 dagar firas med en ny ugglefigur (abbey.js OWLS).
// Dagen räknas på telefonens lokala datum. Läget sparas för sig (owlstone.gavor), så att «Börja om» inte tar bort serien.
import { save, persist } from './state.js';
const KEY = 'owlstone.gavor';
// chisel = mejslar, swap = byt-block, mortar = murbruk till klostret
export const CARDS = [
  { mortar: 60 }, { chisel: 1 }, { mortar: 100 }, { swap: 1 }, { mystery: true }, { mortar: 150 }, { chisel: 2, swap: 2, mortar: 250, big: true },
];
export const MILESTONES = [{ n: 3, owl: 'sno' }, { n: 7, owl: 'katt' }, { n: 14, owl: 'horn' }, { n: 30, owl: 'sparv' }];
function read() { try { return { ix: 0, last: '', streak: 0, freeze: 1, best: 0, weeks: 0, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return { ix: 0, last: '', streak: 0, freeze: 1, best: 0, weeks: 0 }; } }
export const gv = read();
function persistG() { try { localStorage.setItem(KEY, JSON.stringify(gv)); } catch { /* ingen lagring */ } }

export const dayKey = (ms = Date.now()) => { const d = new Date(ms); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const daysBetween = (a, b) => Math.round((Date.parse(b + 'T12:00:00') - Date.parse(a + 'T12:00:00')) / 864e5);

export const giftReady = (now = Date.now()) => gv.last !== dayKey(now);
// serien som gäller i dag (innan dagens kort tas): bruten först efter fler missade dagar än frysskydden räcker till
export function streakNow(now = Date.now()) {
  if (!gv.last) return 0;
  const gap = daysBetween(gv.last, dayKey(now));
  if (gap <= 1) return gv.streak;
  return gap - 1 <= gv.freeze ? gv.streak : 0;
}
export const freezes = () => gv.freeze;
export const nextMilestone = (n = streakNow()) => MILESTONES.find((m) => m.n > n) || null;

// tar emot dagens kort → { card, ix, chisel, swap, mortar, streak, usedFreeze, milestone } eller null om redan taget
export function claim(now = Date.now()) {
  if (!giftReady(now)) return null;
  const today = dayKey(now), gap = gv.last ? daysBetween(gv.last, today) : 1;
  let usedFreeze = 0;
  if (gap <= 1) gv.streak += 1;
  else if (gap - 1 <= gv.freeze) { usedFreeze = gap - 1; gv.freeze -= usedFreeze; gv.streak += 1; }
  else gv.streak = 1;
  gv.last = today; gv.best = Math.max(gv.best, gv.streak);
  if (gv.streak % 7 === 0) gv.freeze = Math.min(2, gv.freeze + 1);
  const ix = gv.ix % 7, card = CARDS[ix];
  const out = { card, ix, chisel: card.chisel || 0, swap: card.swap || 0, mortar: card.mortar || 0, streak: gv.streak, usedFreeze, milestone: null };
  if (card.mystery) { let h = 0; for (const c of today) h = (h * 31 + c.charCodeAt(0)) >>> 0; if (h % 3 === 0) out.chisel = 2; else if (h % 3 === 1) out.swap = 2; else out.mortar = 300; }
  if (ix === 6) gv.weeks += 1;
  gv.ix = (gv.ix + 1) % 7;
  const ms = MILESTONES.find((m) => m.n === gv.streak);
  if (ms) out.milestone = ms;
  save.chisel += out.chisel; save.swap += out.swap; save.mortar += out.mortar;
  persistG(); persist();
  return out;
}
export const _gavor = { gv, persistG };
