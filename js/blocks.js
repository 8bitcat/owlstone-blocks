// Blockpusslets regler: formerna, ramen 8×8, att lägga ett block, hela rader/kolumner, poäng och den rättvisa slumpen.
// Ingen grafik här – play.js ritar. Allt är rena funktioner så att proven (tools/prov.mjs) kan köra dem direkt.
export const N = 8;

// ---------- formerna ----------
// [namn, rutor (x,y), vikt]; vikterna ger samma känsla som klassiska blockpussel: många mellanstora, få stora
const RAW = [
  ['o1', [[0, 0]], 3],
  ['i2', [[0, 0], [1, 0]], 5], ['i2v', [[0, 0], [0, 1]], 5],
  ['i3', [[0, 0], [1, 0], [2, 0]], 6], ['i3v', [[0, 0], [0, 1], [0, 2]], 6],
  ['i4', [[0, 0], [1, 0], [2, 0], [3, 0]], 4], ['i4v', [[0, 0], [0, 1], [0, 2], [0, 3]], 4],
  ['i5', [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0]], 2], ['i5v', [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4]], 2],
  ['o2', [[0, 0], [1, 0], [0, 1], [1, 1]], 6],
  ['o3', [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1], [0, 2], [1, 2], [2, 2]], 2],
  ['r23', [[0, 0], [1, 0], [0, 1], [1, 1], [0, 2], [1, 2]], 2], ['r32', [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1]], 2],
  // små hörn (3 rutor)
  ['c3a', [[0, 0], [1, 0], [0, 1]], 3], ['c3b', [[0, 0], [1, 0], [1, 1]], 3], ['c3c', [[0, 0], [0, 1], [1, 1]], 3], ['c3d', [[1, 0], [0, 1], [1, 1]], 3],
  // L och J (4 rutor)
  ['l4a', [[0, 0], [0, 1], [0, 2], [1, 2]], 2], ['l4b', [[0, 0], [1, 0], [2, 0], [0, 1]], 2], ['l4c', [[0, 0], [1, 0], [1, 1], [1, 2]], 2], ['l4d', [[2, 0], [0, 1], [1, 1], [2, 1]], 2],
  ['j4a', [[1, 0], [1, 1], [1, 2], [0, 2]], 2], ['j4b', [[0, 0], [0, 1], [1, 1], [2, 1]], 2], ['j4c', [[0, 0], [1, 0], [0, 1], [0, 2]], 2], ['j4d', [[0, 0], [1, 0], [2, 0], [2, 1]], 2],
  // T (4 rutor)
  ['t4a', [[0, 0], [1, 0], [2, 0], [1, 1]], 2], ['t4b', [[1, 0], [0, 1], [1, 1], [2, 1]], 2], ['t4c', [[0, 0], [0, 1], [1, 1], [0, 2]], 2], ['t4d', [[1, 0], [0, 1], [1, 1], [1, 2]], 2],
  // S och Z
  ['s4a', [[1, 0], [2, 0], [0, 1], [1, 1]], 2], ['s4b', [[0, 0], [0, 1], [1, 1], [1, 2]], 2], ['z4a', [[0, 0], [1, 0], [1, 1], [2, 1]], 2], ['z4b', [[1, 0], [0, 1], [1, 1], [0, 2]], 2],
  // stora hörn (5 rutor)
  ['c5a', [[0, 0], [1, 0], [2, 0], [0, 1], [0, 2]], 1], ['c5b', [[0, 0], [1, 0], [2, 0], [2, 1], [2, 2]], 1], ['c5c', [[2, 0], [2, 1], [0, 2], [1, 2], [2, 2]], 1], ['c5d', [[0, 0], [0, 1], [0, 2], [1, 2], [2, 2]], 1],
];
export const SHAPES = RAW.map(([id, cells, w], i) => {
  const wdt = Math.max(...cells.map((c) => c[0])) + 1, hgt = Math.max(...cells.map((c) => c[1])) + 1;
  return { id, ix: i, cells, w: wdt, h: hgt, n: cells.length, weight: w, tint: (i * 7 + cells.length) % 4 };
});
export const SHAPE = Object.fromEntries(SHAPES.map((s) => [s.id, s]));

// ---------- slump med frö (mulberry32): samma frö ger samma block på alla telefoner ----------
export function rng(seed) {
  let a = seed >>> 0;
  const f = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.state = () => a; f.set = (s) => { a = s >>> 0; };
  return f;
}

// ---------- ramen ----------
// board = Array(64): 0 = tom, annars 1 + nyans (1–4), eller 9 = guldådrad sten (Dagens pussel)
export const GOLD = 9;
export const empty = () => new Array(N * N).fill(0);
export const at = (b, x, y) => b[y * N + x];
export function canPlace(b, s, x, y) {
  if (x < 0 || y < 0 || x + s.w > N || y + s.h > N) return false;
  for (const [cx, cy] of s.cells) if (b[(y + cy) * N + x + cx]) return false;
  return true;
}
export function fits(b, s) { for (let y = 0; y <= N - s.h; y++) for (let x = 0; x <= N - s.w; x++) if (canPlace(b, s, x, y)) return true; return false; }
export const filled = (b) => b.reduce((a, v) => a + (v ? 1 : 0), 0);

// vilka rader/kolumner blir hela om s läggs i (x,y) → { rows, cols }
export function wouldClear(b, s, x, y) {
  const t = b.slice(); for (const [cx, cy] of s.cells) t[(y + cy) * N + x + cx] = 1;
  return fullLines(t);
}
export function fullLines(b) {
  const rows = [], cols = [];
  for (let y = 0; y < N; y++) { let f = true; for (let x = 0; x < N; x++) if (!b[y * N + x]) { f = false; break; } if (f) rows.push(y); }
  for (let x = 0; x < N; x++) { let f = true; for (let y = 0; y < N; y++) if (!b[y * N + x]) { f = false; break; } if (f) cols.push(x); }
  return { rows, cols };
}
// lägger s i (x,y) och tömmer hela rader/kolumner → { cleared: [index …], rows, cols, gold (antal guldstenar som försvann) }
export function place(b, s, x, y, val) {
  for (const [cx, cy] of s.cells) b[(y + cy) * N + x + cx] = val;
  const { rows, cols } = fullLines(b), set = new Set();
  for (const r of rows) for (let i = 0; i < N; i++) set.add(r * N + i);
  for (const c of cols) for (let i = 0; i < N; i++) set.add(i * N + c);
  let gold = 0;
  const cleared = [...set].map((i) => { if (b[i] === GOLD) gold++; return { i, v: b[i] }; });
  for (const i of set) b[i] = 0;
  return { cleared, rows, cols, gold, lines: rows.length + cols.length };
}

// ---------- poäng ----------
// varje lagd ruta 1 poäng; rader: 10, 30, 60, 100 … och kombo (rader i flera drag i följd) ger +50 % per steg
const LINE_PTS = [0, 10, 30, 60, 100, 150, 210, 280, 360];
export function scoreFor(cells, lines, combo) {
  const base = LINE_PTS[Math.min(lines, 8)];
  return cells + Math.round(base * (1 + 0.5 * Math.max(0, combo - 1)));
}

// ---------- den rättvisa slumpen ----------
// Tre block dras så att minst ett får plats (högst 40 försök). När ramen är full väger små block tyngre.
function pick(r, fill) {
  const small = fill > 0.55 ? 2.2 : fill > 0.4 ? 1.5 : 1;
  let tot = 0; const ws = SHAPES.map((s) => { const w = s.weight * (s.n <= 3 ? small : s.n >= 5 ? 1 / small : 1); tot += w; return w; });
  let v = r() * tot;
  for (let i = 0; i < SHAPES.length; i++) { v -= ws[i]; if (v <= 0) return SHAPES[i]; }
  return SHAPES[0];
}
export function deal(b, r, count = 3) {
  const fill = filled(b) / (N * N);
  let set = null;
  for (let k = 0; k < 40; k++) {
    set = Array.from({ length: count }, () => pick(r, fill));
    if (set.some((s) => fits(b, s))) return set;
  }
  // inget fick plats på 40 försök: byt det första mot det största block som får plats
  const ok = [...SHAPES].sort((a, c) => c.n - a.n).find((s) => fits(b, s));
  if (ok) set[0] = ok;
  return set;
}
// byt-block-kortet: tre nya som ALLA får plats om det går
export function dealFitting(b, r) {
  for (let k = 0; k < 80; k++) { const set = deal(b, r); if (set.every((s) => fits(b, s))) return set; }
  return deal(b, r);
}

// ---------- mejseln: rensar en 3×3-ruta runt (x,y) → rensade index ----------
export function chisel(b, x, y) {
  const out = [];
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
    const xx = x + dx, yy = y + dy;
    if (xx < 0 || yy < 0 || xx >= N || yy >= N) continue;
    const i = yy * N + xx; if (b[i]) { out.push({ i, v: b[i] }); b[i] = 0; }
  }
  return out;
}

// ---------- Dagens pussel ----------
// En startbräda med vanliga stenar och 5–8 guldådrade stenar, och en bestämd följd av block (samma för alla:
// fröet är dagnumret). Målet: rensa alla guldstenar med så få block som möjligt. En sökning (strålsökning) hittar
// en lösning, så att varje dag garanterat går att klara, och dess antal block blir «mästarens» siffra.
export const DAILY_MAX = 36;
function evalBoard(b, goldLeft) {
  // lägre är bättre: guld kvar väger tyngst, sedan fyllnad och «hål»
  let holes = 0;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!b[y * N + x]) {
    let nb = 0; if (x === 0 || b[y * N + x - 1]) nb++; if (x === N - 1 || b[y * N + x + 1]) nb++; if (y === 0 || b[(y - 1) * N + x]) nb++; if (y === N - 1 || b[(y + 1) * N + x]) nb++;
    if (nb >= 3) holes++;
  }
  return goldLeft * 100 + filled(b) * 1.5 + holes * 4;
}
function solve(start, seq, wantPath = false, k0 = 0, used0 = 0) {
  // strålsökning: tillstånd = bräda + vilka av de tre i omgången som är använda
  const goldOf = (b) => b.reduce((a, v) => a + (v === GOLD ? 1 : 0), 0);
  let beam = [{ b: start.slice(), used: used0, k: k0, moves: 0, g: goldOf(start), path: [] }];
  for (let step = k0; step < DAILY_MAX; step++) {
    const next = [];
    for (const st of beam) {
      const base = Math.floor(st.k / 3) * 3;
      for (let j = 0; j < 3; j++) {
        if (st.used & (1 << j)) continue;
        const s = seq[base + j]; if (!s) continue;
        for (let y = 0; y <= N - s.h; y++) for (let x = 0; x <= N - s.w; x++) {
          if (!canPlace(st.b, s, x, y)) continue;
          const b = st.b.slice(); const r = place(b, s, x, y, 1);
          let used = st.used | (1 << j), k = st.k + 1;
          if (used === 7) used = 0;
          const g = st.g - r.gold;
          if (g === 0) return wantPath ? [...st.path, [j, x, y]] : st.moves + 1;
          next.push({ b, used, k, moves: st.moves + 1, g, sc: evalBoard(b, g) - r.lines * 3, path: wantPath ? [...st.path, [j, x, y]] : null });
        }
      }
    }
    if (!next.length) return wantPath ? null : 0;
    next.sort((a, c) => a.sc - c.sc);
    beam = []; const seen = new Set();
    for (const n of next) { const key = n.b.join('') + n.used; if (seen.has(key)) continue; seen.add(key); beam.push(n); if (beam.length >= 24) break; }
  }
  return 0;
}
// provet: mästarens drag för dagens pussel ([fack 0–2, x, y] per block)
export const solvePath = (D) => solve(D.board, D.seq, true);
// ledtråden i dagens pussel: mästarens nästa drag från brädan som den ser ut nu. k = antal lagda block,
// used = vilka av de tre i omgången som är lagda (bitar). Ger [fack 0–2, x, y] eller null.
export function hintMove(board, seq, k, used) { const p = solve(board, seq, true, k, used); return p && p.length ? p[0] : null; }
export function makeDaily(dayNo) {
  for (let tr = 0; tr < 30; tr++) {
    const r = rng(0x0b1 * 1000003 + dayNo * 7919 + tr * 104729);
    const b = empty();
    // vanliga stenar i små klungor (ser ut som rasmassor), sedan guldstenar på tomma rutor bredvid dem
    const clumps = 5 + Math.floor(r() * 4);
    for (let c = 0; c < clumps; c++) {
      let x = Math.floor(r() * N), y = Math.floor(r() * N); const len = 2 + Math.floor(r() * 4);
      for (let k = 0; k < len; k++) { b[y * N + x] = 1 + Math.floor(r() * 4); if (r() < 0.5) x = Math.max(0, Math.min(N - 1, x + (r() < 0.5 ? -1 : 1))); else y = Math.max(0, Math.min(N - 1, y + (r() < 0.5 ? -1 : 1))); }
    }
    const golds = 5 + Math.floor(r() * 4);
    let g = 0, guard = 0;
    while (g < golds && guard++ < 200) { const i = Math.floor(r() * N * N); if (!b[i]) { b[i] = GOLD; g++; } }
    // ingen rad eller kolumn får redan vara hel
    const fl = fullLines(b); if (fl.rows.length || fl.cols.length) continue;
    const seqR = rng(dayNo * 31337 + tr * 7);
    const seq = [];
    let tmp = b.slice();
    for (let k = 0; k < DAILY_MAX; k += 3) seq.push(...deal(tmp, seqR));
    const par = solve(b, seq);
    if (par >= 5) return { board: b, seq, par, day: dayNo, golds: g };
  }
  // reserv (händer i praktiken inte): en enkel bräda
  const b = empty(); for (let x = 0; x < N; x++) b[3 * N + x] = x === 4 ? 0 : 1; b[3 * N + 2] = GOLD;
  const seqR = rng(dayNo); const seq = []; for (let k = 0; k < DAILY_MAX; k += 3) seq.push(...deal(b, seqR));
  return { board: b, seq, par: 5, day: dayNo, golds: 1 };
}
export const dailyStars = (used, par) => (used <= par ? 3 : used <= par + 4 ? 2 : 1);
