// Dagens uppdrag: tre små uppdrag per dag (samma för alla, valda ur datumet), som ger hjälpmedel eller murbruk.
// Visas under Dagens och på slutrutan efter varje omgång («uppdragen och en rad om din serie innan du stänger»).
import { save, persist, dayNo } from './state.js';
import { rng } from './blocks.js';

// typ, mål, text (t() med {0} = mål), belöning
const POOL = [
  { k: 'lines', n: 10, s: 'Rensa {0} rader eller kolumner', r: { chisel: 1 } },
  { k: 'lines', n: 25, s: 'Rensa {0} rader eller kolumner', r: { swap: 1, mortar: 80 } },
  { k: 'multi', n: 1, s: 'Rensa två rader på en gång', r: { mortar: 120 } },
  { k: 'multi', n: 3, s: 'Rensa två rader på en gång {0} gånger', r: { chisel: 1, mortar: 60 } },
  { k: 'combo', n: 3, s: 'Gör en kombo i tre drag i rad', r: { swap: 1 } },
  { k: 'placed', n: 40, s: 'Lägg {0} block', r: { mortar: 100 } },
  { k: 'placed', n: 80, s: 'Lägg {0} block', r: { chisel: 1 } },
  { k: 'score', n: 600, s: 'Få {0} poäng i en omgång', r: { mortar: 120 } },
  { k: 'score', n: 1200, s: 'Få {0} poäng i en omgång', r: { chisel: 1, swap: 1 } },
  { k: 'rounds', n: 2, s: 'Spela {0} omgångar', r: { mortar: 80 } },
  { k: 'big', n: 3, s: 'Lägg {0} stora block (3×3 eller 5 stenar)', r: { swap: 1 } },
  { k: 'daily', n: 1, s: 'Klara dagens pussel', r: { chisel: 1, mortar: 100 } },
];
export function todays(day = dayNo()) {
  if (save.quests?.day === day) return save.quests.list;
  const r = rng(day * 977 + 13), pick = new Set();
  pick.add(11);                                                   // dagens pussel är alltid ett av dem
  while (pick.size < 3) { const i = Math.floor(r() * (POOL.length - 1)); if (![...pick].some((j) => POOL[j].k === POOL[i].k)) pick.add(i); }
  const list = [...pick].map((i) => ({ i, p: 0, done: false, got: false }));
  save.quests = { day, list }; persist();
  return list;
}
export const questDef = (q) => POOL[q.i];
// ev = { lines, multi, combo, placed, score, rounds, big, daily } (räknare för händelsen) → klara uppdrag (nya)
export function questEvent(ev) {
  const list = todays(), out = [];
  for (const q of list) {
    if (q.done) continue;
    const d = POOL[q.i], v = ev[d.k];
    if (!v) continue;
    q.p = d.k === 'score' || d.k === 'combo' ? Math.max(q.p, v) : q.p + v;
    if (q.p >= d.n) { q.p = d.n; q.done = true; out.push(q); }
  }
  persist();
  return out;
}
// ta emot belöningen för ett klart uppdrag → belöningen
export function claimQuest(q) {
  if (!q.done || q.got) return null;
  const r = POOL[q.i].r; q.got = true;
  save.chisel += r.chisel || 0; save.swap += r.swap || 0; save.mortar += r.mortar || 0;
  persist();
  return r;
}
export const questsWaiting = () => todays().some((q) => q.done && !q.got);
