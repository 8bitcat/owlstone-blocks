// Sparningen (localStorage 'owlstone.save'): murbruk, klostrets rum, rekord, hjälpmedel, vald sten och uggla,
// pågående omgång, Dagens pussel och uppdragen. Köp, notiser, sviten och betygsfrågan sparas för sig, så att
// «Börja om» aldrig tar bort dem.
const KEY = 'owlstone.save';
const fresh = () => ({
  v: 1, mortar: 0, spent: 0, best: 0, rounds: 0, lines: 0, placed: 0, sessions: 0,
  chisel: 3, swap: 3, stone: 'granit', owl: 'larling', owls: { larling: 1 },
  cur: null, daily: {}, quests: null, days: [], tut: {}, seenRoom: 0, dblUntil: 0, offers: {}, film: 0, sent: {},
});
function read() { try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); return s && s.v === 1 ? { ...fresh(), ...s } : fresh(); } catch { return fresh(); } }
export const save = read();
export function persist() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* full eller privat */ } }
export function resetSave() {
  const f = fresh(); f.sent = save.sent || {}; f.sessions = save.sessions; f.offers = save.offers;   // statistikens engångssteg och erbjudandena går inte om
  for (const k of Object.keys(save)) delete save[k]; Object.assign(save, f); persist();
}

// ---------- dagnumret (Dagens pussel: samma för alla, räknas på telefonens datum) ----------
const EPOCH = Date.UTC(2026, 11, 1);
export function dayNo(ms = Date.now()) { const d = new Date(ms); return Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - EPOCH) / 864e5); }
export const dailyDone = (no = dayNo()) => save.daily[no] || null;
