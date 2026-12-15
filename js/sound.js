// Ljud och musik: filer gjorda med vår lokala AI (Stable Audio Open för effekterna, ACE-Step för musiken, se
// audio/README.md), spelade med WebAudio. Filerna laddas i bakgrunden efter första trycket. Tills en fil finns, eller
// om den inte går att ladda, spelas det gamla syntljudet som reserv. Inga köpta ljud, inget från molnet.
let ac = null, master = null, sfxBus = null, musicBus = null, muted = false;
const MASTER = 0.9;
// ljud och musik av/på var för sig (inställningarna) – sparas i telefonen
const LJUD_KEY = 'owlstone.ljud', MUSIK_KEY = 'owlstone.musik';
let musicOff = false;
try { muted = localStorage.getItem(LJUD_KEY) === 'av'; musicOff = localStorage.getItem(MUSIK_KEY) === 'av'; } catch { /* ingen lagring */ }

// ---------- tabellerna ----------
// spelets namn → { f: fil i audio/sfx/, v: volym 0..1, j: slumpad tonhöjd ±, med: [[annat ljud, fördröjning s]] }
const SFX = {
  click: { f: 'klick', v: 0.5, j: 0.05 },         // knappar och val (knack på stentavla)
  open: { f: 'oppna', v: 0.45, j: 0.03 },         // en ruta öppnas (bok)
  close: { f: 'stang', v: 0.4, j: 0.03 },
  page: { f: 'sida', v: 0.45, j: 0.05 },
  fel: { f: 'fel', v: 0.5, j: 0.03 },             // går inte
  lift: { f: 'lyft', v: 0.45, j: 0.08 },          // ett block lyfts från hyllan
  land: { f: 'landa', v: 0.6, j: 0.08 },          // ett block landar i ramen (knackande sten)
  clear: { f: 'rad', v: 0.55, j: 0.05 },          // en rad smulas sönder
  combo: { f: 'kombo', v: 0.5, j: 0, med: [['screech', 0.25]] },   // kyrkklockor och uggleskrik
  bell: { f: 'klocka', v: 0.45, j: 0 },
  chisel: { f: 'rensa', v: 0.55, j: 0.04 },       // mejseln
  swap: { f: 'byt', v: 0.5, j: 0.04 },            // byt block
  mortar: { f: 'murbruk', v: 0.4, j: 0.1 },       // murbruket når mätaren
  hoo: { f: 'hoo', v: 0.45, j: 0.04 },            // Abbot Hoo säger något
  screech: { f: 'skrik', v: 0.4, j: 0.06 },
  candle: { f: 'ljus', v: 0.45, j: 0.05 },        // ett fönster tänds
  room: { f: 'rum', v: 0.55, j: 0 },              // ett rum är klart
  record: { f: 'rekord', v: 0.55, j: 0 },
  over: { f: 'slut', v: 0.5, j: 0 },              // omgången är slut
  gift: { f: 'gava', v: 0.55, j: 0 },
  buy: { f: 'kop', v: 0.55, j: 0 },
};
const LOOPS = { amb: { f: 'kulle', v: 0.2 } };
const MUSIC = { meny: { f: 'meny', v: 0.3 }, spel: { f: 'spel', v: 0.24 }, spel2: { f: 'spel2', v: 0.24 } };

// ---------- laddning ----------
const buf = {};            // nyckel → AudioBuffer (null = gick inte att ladda)
const pending = {};
const url = (p) => new URL(p, document.baseURI).href;
function decode(ab) {      // Safari äldre än 14.1 har bara callback-varianten
  return new Promise((res, rej) => { const p = ac.decodeAudioData(ab, res, rej); if (p && p.then) p.then(res, rej); });
}
function load(key, path) {
  if (key in buf) return Promise.resolve(buf[key]);
  if (pending[key]) return pending[key];
  // iPhone: Capacitors filserver svarar ljudfiler med status 0 (ok = false) fast filen kom (APPLE-FEL.md, Beacon Beat 5c97e93).
  return (pending[key] = fetch(url(path)).then((r) => { if ((!r.ok && r.status !== 0)) throw new Error(r.status); return r.arrayBuffer(); })
    .then(decode).then((b) => (buf[key] = b)).catch(() => (buf[key] = null)));
}
const sfxKey = (f) => 's_' + f, musKey = (f) => 'm_' + f;
const loadSfx = (f) => load(sfxKey(f), `audio/sfx/${f}.m4a`);
const loadMusic = (n) => load(musKey(MUSIC[n].f), `audio/music/${MUSIC[n].f}.m4a`);
function preload() {
  // önskad låt och ångans slinga först, sedan effekterna en i taget, sist den andra låten; inget blockerar spelet
  const first = want && MUSIC[want] ? loadMusic(want) : Promise.resolve();
  first.then(() => Promise.all(Object.values(LOOPS).map((l) => loadSfx(l.f))))
    .then(() => [...new Set(Object.values(SFX).map((s) => s.f))].reduce((p, f) => p.then(() => loadSfx(f)), Promise.resolve()))
    .then(() => Promise.all(Object.keys(MUSIC).map(loadMusic)));
}

// ---------- grund ----------
export function unlockAudio() {
  try {
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ac = new AC();
      master = ac.createGain(); master.gain.value = muted ? 0 : MASTER; master.connect(ac.destination);
      sfxBus = ac.createGain(); sfxBus.gain.value = 0.36; sfxBus.connect(master);   // som förut (0,32) med volymtabellen
      musicBus = ac.createGain(); musicBus.gain.value = musicOff ? 0 : 1; musicBus.connect(master);
      preload();
      if (want) { const w = want; want = null; curName = null; music(w); }
    }
    if (ac.state === 'suspended' && !document.hidden) ac.resume();
  } catch { /* inget ljud */ }
}
export function setMuted(m) {
  muted = !!m;
  try { localStorage.setItem(LJUD_KEY, muted ? 'av' : 'pa'); } catch { /* ingen lagring */ }
  if (master) master.gain.setTargetAtTime(muted ? 0 : MASTER, ac.currentTime, 0.03);
}
export const isMuted = () => muted;
export function setMusicOff(m) {
  musicOff = !!m;
  try { localStorage.setItem(MUSIK_KEY, musicOff ? 'av' : 'pa'); } catch { /* ingen lagring */ }
  if (musicBus) musicBus.gain.setTargetAtTime(musicOff ? 0 : 1, ac.currentTime, 0.05);
}
export const isMusicOff = () => musicOff;
// i bakgrunden (appen lämnad, skärmen släckt) ska inget låta
document.addEventListener('visibilitychange', () => {
  if (!ac) return;
  try { if (document.hidden) ac.suspend(); else ac.resume(); } catch { /* ok */ }
});

// ---------- syntljuden (reserv) ----------
function tone(f0, f1, dur, type = 'square', vol = 0.5, delay = 0) {
  if (!ac || muted) return;
  const t0 = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t0);
  if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(sfxBus); o.start(t0); o.stop(t0 + dur + 0.02);
}
function noise(dur, vol = 0.3, hp = 800, delay = 0) {
  if (!ac || muted) return;
  const t0 = ac.currentTime + delay, n = Math.floor(ac.sampleRate * dur), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = b; f.type = 'highpass'; f.frequency.value = hp; g.gain.value = vol;
  s.connect(f); f.connect(g); g.connect(sfxBus); s.start(t0);
}
const N = { c4: 262, g4: 392, a4: 440, c5: 523, d5: 587, e5: 659, g5: 784, a5: 880, c6: 1047, d6: 1175, e6: 1319, g6: 1568 };
function bellTone(f, vol, delay) { tone(f, f, 1.1, 'sine', vol, delay); tone(f * 2.76, f * 2.76, 0.5, 'sine', vol * 0.25, delay); tone(f * 5.4, f * 5.4, 0.25, 'sine', vol * 0.1, delay); }
function owl(f, delay) { tone(f * 1.06, f, 0.22, 'sine', 0.22, delay); tone(f * 1.02, f * 0.94, 0.3, 'sine', 0.2, delay + 0.3); }
const SYNTH = {
  click: () => { noise(0.03, 0.18, 1200); tone(320, 260, 0.05, 'triangle', 0.22); },
  open: () => { noise(0.08, 0.1, 1800); tone(392, 523, 0.09, 'triangle', 0.14); },
  close: () => { noise(0.06, 0.1, 900); tone(330, 220, 0.08, 'triangle', 0.14); },
  page: () => noise(0.09, 0.12, 2500),
  fel: () => { tone(180, 140, 0.14, 'triangle', 0.3); noise(0.05, 0.12, 300); },
  lift: () => { noise(0.06, 0.14, 700); tone(260, 300, 0.05, 'triangle', 0.12); },
  land: () => { noise(0.05, 0.3, 400); tone(150, 90, 0.09, 'triangle', 0.35); tone(700, 500, 0.03, 'square', 0.04, 0.01); },
  clear: () => { noise(0.35, 0.22, 500); bellTone(N.g5, 0.1, 0.12); },
  combo: () => { [N.c5, N.e5, N.g5].forEach((f, i) => bellTone(f, 0.14, i * 0.16)); owl(560, 0.5); },
  bell: () => bellTone(N.c4 * 2, 0.18, 0),
  chisel: () => { noise(0.04, 0.3, 2500); tone(2100, 1800, 0.12, 'sine', 0.12); noise(0.25, 0.15, 500, 0.05); },
  swap: () => { noise(0.12, 0.16, 800); tone(300, 420, 0.1, 'triangle', 0.12, 0.05); },
  mortar: () => { noise(0.05, 0.12, 600); tone(240, 200, 0.05, 'sine', 0.1); },
  hoo: () => owl(420, 0),
  screech: () => { tone(900, 1300, 0.12, 'sine', 0.12); tone(1200, 900, 0.14, 'sine', 0.1, 0.12); },
  candle: () => { noise(0.12, 0.15, 3000); noise(0.3, 0.06, 300, 0.1); },
  room: () => { [N.c5, N.g5, N.c6, N.e6, N.g6].forEach((f, i) => tone(f, f, 0.45, 'triangle', 0.16, i * 0.14)); bellTone(N.c5, 0.12, 0.7); },
  record: () => [N.g5, N.c6, N.e6, N.g6].forEach((f, i) => tone(f, f, 0.3, 'triangle', 0.18, i * 0.09)),
  over: () => [N.g5, N.e5, N.d5, N.c5].forEach((f, i) => tone(f, f, 0.4, 'triangle', 0.15, i * 0.16)),
  gift: () => [N.e5, N.g5, N.c6, N.e6].forEach((f, i) => tone(f, f, 0.25, 'triangle', 0.2, i * 0.1)),
  buy: () => { tone(N.g5, N.g5, 0.1, 'sine', 0.22); tone(N.c6, N.c6, 0.1, 'sine', 0.22, 0.08); tone(N.e6, N.e6, 0.3, 'sine', 0.2, 0.16); noise(0.1, 0.08, 4000, 0.05); },
};

// ---------- effekter ----------
const last = {};
function playFile(name, delay) {   // true om filen spelades (eller ljudet är av), annars tar syntljudet över
  const s = SFX[name]; if (!s) return false;
  const b = buf[sfxKey(s.f)]; if (!b) return false;
  if (muted) return true;
  const now = ac.currentTime; if (last[name] && now - last[name] < 0.04) return true; last[name] = now;
  const src = ac.createBufferSource(), g = ac.createGain();
  src.buffer = b; src.playbackRate.value = 1 + (Math.random() * 2 - 1) * (s.j || 0); g.gain.value = s.v;
  src.connect(g); g.connect(sfxBus); src.start(now + delay);
  for (const [n, d] of s.med || []) play(n, { delay: delay + d });
  return true;
}
// play('deg') … ; opts.delay i sekunder
export function play(name, opts = {}) {
  try {
    if (!ac || muted) return;
    const d = opts.delay || 0;
    if (playFile(name, d)) return;
    if (d > 0) setTimeout(() => { try { SYNTH[name]?.(); } catch { /* inget ljud */ } }, d * 1000);
    else SYNTH[name]?.();
  } catch { /* inget ljud */ }
}

// ---------- slingor ----------
const loops = {};          // namn → { src, g, synth }
function trimLoop(src, b) { // AAC kan ha tystnad i början/slutet; hoppa över den så att slingan inte klickar
  const x = b.getChannelData(0), eps = 1e-4; let a = 0, e = x.length - 1;
  while (a < e && Math.abs(x[a]) < eps) a++; while (e > a && Math.abs(x[e]) < eps) e--;
  if (e - a > b.sampleRate * 0.5) { src.loopStart = a / b.sampleRate; src.loopEnd = (e + 1) / b.sampleRate; }
  return src.loopStart || 0;
}
function synthCrackle() {  // reserv för vinden på kullen: mycket lågt brus
  const sr = ac.sampleRate, b = ac.createBuffer(1, sr * 2, sr), x = b.getChannelData(0); let y = 0;
  for (let i = 0; i < x.length; i++) { y = 0.97 * y + 0.03 * (Math.random() * 2 - 1); x[i] = y * 3 + (Math.random() < 0.0008 ? (Math.random() - 0.5) : 0); }
  return b;
}
// loop('amb', 1) på kullen, loop('amb', 0) annars
export function loop(name, level = 1) {
  if (!ac) return;
  const L0 = LOOPS[name]; if (!L0) return;
  let L = loops[name];
  const b = buf[sfxKey(L0.f)];
  if (!L && level <= 0) return;
  if (!L || (L.synth && b)) {   // starta, eller byt reserven mot filen när den har laddats
    const g = L?.g || ac.createGain();
    if (!L) { g.gain.value = 0; g.connect(sfxBus); }
    if (L?.src) try { L.src.stop(ac.currentTime + 0.05); } catch { /* ok */ }
    const src = ac.createBufferSource(); src.buffer = b || synthCrackle(); src.loop = true; src.connect(g);
    src.start(0, b ? trimLoop(src, b) : 0);
    L = loops[name] = { src, g, synth: !b };
  }
  const v = Math.max(0, Math.min(1, level)) * (L.synth ? 0.012 : L0.v);
  if (L.lv !== v) { L.g.gain.setTargetAtTime(v, ac.currentTime, 0.15); L.lv = v; }
}
function quietLoops() { for (const n in loops) loop(n, 0); }

// ---------- musik ----------
let want = null, cur = null, curName = null, token = 0;
const FADE = 1.2;
// music('spel') i ramen, music('meny') på startskärmen; byter med övertoning och slingar utan glapp
export function music(name) {
  if (name && !MUSIC[name]) name = null;
  if (!ac) { want = name; return; }
  if (name === curName) return;
  curName = name; const my = ++token, t = ac.currentTime;
  if (cur) {
    const o = cur; o.g.gain.cancelScheduledValues(t); o.g.gain.setValueAtTime(o.g.gain.value, t); o.g.gain.linearRampToValueAtTime(0, t + FADE);
    try { o.src.stop(t + FADE + 0.05); } catch { /* ok */ }
    cur = null;
  }
  if (!name) return;
  loadMusic(name).then((b) => {
    if (!b || my !== token) return;
    const src = ac.createBufferSource(), g = ac.createGain(), t0 = ac.currentTime;
    src.buffer = b; src.loop = true;
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(MUSIC[name].v, t0 + FADE);
    src.connect(g); g.connect(musicBus); src.start(t0, trimLoop(src, b)); cur = { src, g };
  });
}

// för testerna: vilka filer som laddats och vilka som inte gick
window.__obSound = {
  status: () => ({
    ctx: !!ac, muted, musicOff, music: curName, master: master ? master.gain.value : 0,
    loaded: Object.keys(buf).filter((k) => buf[k]), failed: Object.keys(buf).filter((k) => !buf[k]),
    loops: Object.fromEntries(Object.entries(loops).map(([n, L]) => [n, L.lv || 0])),
    loopSynth: Object.fromEntries(Object.entries(loops).map(([n, L]) => [n, L.synth])),
  }),
};
