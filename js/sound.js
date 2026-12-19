// Klostrets ljud: stenknackningar, kyrkklockor, ugglor och kullens vind. Filerna är gjorda med den lokala AI:n
// (Stable Audio Open för effekterna, ACE-Step för musiken, se audio/README.md) och spelas med WebAudio. De laddas i
// bakgrunden efter första trycket; tills en fil finns, eller om den inte går att ladda, låter ett syntljud i stället.
// Inga köpta ljud och inget från molnet.
//
// Uppbyggnad: Bord (mixerbordet med huvud-, effekt- och musikkanal), Arkiv (laddar och avkodar filerna) och
// RECEPT (syntljuden som listor av toner och brus).

const PREFS = { sound: 'owlstone.ljud', music: 'owlstone.musik' };
const readOff = (key) => { try { return localStorage.getItem(key) === 'av'; } catch { return false; } };
const saveOff = (key, off) => { try { localStorage.setItem(key, off ? 'av' : 'pa'); } catch { /* ingen lagring */ } };

// effekterna: namn → [fil i audio/sfx/, volym, slumpad tonhöjd ±, följeljud [[namn, fördröjning s]]]
const EFFEKT = {
  click: ['klick', 0.5, 0.05],                    // knappar och val (knack på stentavla)
  open: ['oppna', 0.45, 0.03],                    // en ruta öppnas (bok)
  close: ['stang', 0.4, 0.03],
  page: ['sida', 0.45, 0.05],
  fel: ['fel', 0.5, 0.03],                        // går inte
  lift: ['lyft', 0.45, 0.08],                     // ett block lyfts från hyllan
  land: ['landa', 0.6, 0.08],                     // ett block landar i ramen
  clear: ['rad', 0.55, 0.05],                     // en rad smulas sönder
  combo: ['kombo', 0.5, 0, [['screech', 0.25]]],  // kyrkklockor och uggleskrik
  bell: ['klocka', 0.45, 0],
  chisel: ['rensa', 0.55, 0.04],                  // mejseln
  swap: ['byt', 0.5, 0.04],                       // byt block
  mortar: ['murbruk', 0.4, 0.1],                  // murbruket når mätaren
  hoo: ['hoo', 0.45, 0.04],                       // Abbot Hoo säger något
  screech: ['skrik', 0.4, 0.06],
  candle: ['ljus', 0.45, 0.05],                   // ett fönster tänds
  room: ['rum', 0.55, 0],                         // ett rum är klart
  record: ['rekord', 0.55, 0],
  over: ['slut', 0.5, 0],                         // omgången är slut
  gift: ['gava', 0.55, 0],
  buy: ['kop', 0.55, 0],
};
const SLINGA = { amb: ['kulle', 0.2] };          // vinden på kullen
const LAT = { meny: ['meny', 0.3], spel: ['spel', 0.24], spel2: ['spel2', 0.24] };
const HUVUD = 0.9, EFFEKTNIVA = 0.36, TONA = 1.2;

// ---------- Bord: ljudgrafen ----------
const bord = { ac: null, main: null, fx: null, mus: null, tyst: readOff(PREFS.sound), musikAv: readOff(PREFS.music) };
const nu = () => bord.ac.currentTime;
function bygg() {
  const Ctor = window.AudioContext || window.webkitAudioContext;
  if (!Ctor) return false;
  const ac = new Ctor(), gain = (v, to) => { const g = ac.createGain(); g.gain.value = v; g.connect(to); return g; };
  bord.ac = ac;
  bord.main = gain(bord.tyst ? 0 : HUVUD, ac.destination);
  bord.fx = gain(EFFEKTNIVA, bord.main);
  bord.mus = gain(bord.musikAv ? 0 : 1, bord.main);
  return true;
}

// ---------- Arkiv: filerna ----------
class Arkiv {
  constructor() { this.klara = new Map(); this.pagar = new Map(); }   // nyckel → AudioBuffer eller null (gick inte)
  avkoda(data) {   // äldre Safari har bara varianten med återanrop
    return new Promise((ja, nej) => { const p = bord.ac.decodeAudioData(data, ja, nej); if (p?.then) p.then(ja, nej); });
  }
  hamta(nyckel, sokvag) {
    if (this.klara.has(nyckel)) return Promise.resolve(this.klara.get(nyckel));
    if (!this.pagar.has(nyckel)) {
      const adress = new URL(sokvag, document.baseURI).href;
      // iPhone: Capacitors filserver svarar ljudfiler med status 0 (ok = false) fast filen kom (APPLE-FEL.md)
      const p = fetch(adress)
        .then((svar) => { if (!svar.ok && svar.status !== 0) throw new Error('status ' + svar.status); return svar.arrayBuffer(); })
        .then((data) => this.avkoda(data))
        .then((ljud) => ljud, () => null)
        .then((ljud) => { this.klara.set(nyckel, ljud); return ljud; });
      this.pagar.set(nyckel, p);
    }
    return this.pagar.get(nyckel);
  }
  fx(fil) { return this.hamta('s_' + fil, `audio/sfx/${fil}.m4a`); }
  lat(namn) { const fil = LAT[namn][0]; return this.hamta('m_' + fil, `audio/music/${fil}.m4a`); }
  har(nyckel) { return this.klara.get(nyckel) || null; }
}
const arkiv = new Arkiv();
// laddningsordning: önskad låt, vinden, effekterna en i taget och sist resten av musiken. Inget väntar på det.
function forladda() {
  const effekter = [...new Set(Object.values(EFFEKT).map((e) => e[0]))];
  (onskad ? arkiv.lat(onskad) : Promise.resolve())
    .then(() => Promise.all(Object.values(SLINGA).map(([fil]) => arkiv.fx(fil))))
    .then(() => effekter.reduce((kedja, fil) => kedja.then(() => arkiv.fx(fil)), Promise.resolve()))
    .then(() => Promise.all(Object.keys(LAT).map((n) => arkiv.lat(n))));
}

// ---------- start, av och på ----------
export function unlockAudio() {
  try {
    if (!bord.ac) {
      if (!bygg()) return;
      forladda();
      if (onskad) { const n = onskad; onskad = null; spelas = null; music(n); }
    }
    if (bord.ac.state === 'suspended' && !document.hidden) bord.ac.resume();
  } catch { /* inget ljud */ }
}
export function setMuted(m) {
  bord.tyst = !!m; saveOff(PREFS.sound, bord.tyst);
  if (bord.main) bord.main.gain.setTargetAtTime(bord.tyst ? 0 : HUVUD, nu(), 0.03);
}
export const isMuted = () => bord.tyst;
export function setMusicOff(m) {
  bord.musikAv = !!m; saveOff(PREFS.music, bord.musikAv);
  if (bord.mus) bord.mus.gain.setTargetAtTime(bord.musikAv ? 0 : 1, nu(), 0.05);
}
export const isMusicOff = () => bord.musikAv;
// i bakgrunden (appen lämnad, skärmen släckt) ska inget låta
document.addEventListener('visibilitychange', () => {
  if (!bord.ac) return;
  try { if (document.hidden) bord.ac.suspend(); else bord.ac.resume(); } catch { /* ok */ }
});

// ---------- RECEPT: syntljuden som reserv ----------
// ['t', från Hz, till Hz, längd s, vågform, volym, fördröjning]  en ton med glidning
// ['b', längd s, volym, högpass Hz, fördröjning]                  brus som klingar av
// ['k', Hz, volym, fördröjning]                                     en klocka (grundton och två övertoner)
// ['u', Hz, fördröjning]                                            ugglans tvåstaviga hoande
const HZ = { c4: 262, c5: 523, d5: 587, e5: 659, g5: 784, c6: 1047, e6: 1319, g6: 1568 };
const arpeggio = (toner, steg, len, vol, typ = 'triangle') => toner.map((f, i) => ['t', f, f, len, typ, vol, i * steg]);
const RECEPT = {
  click: [['b', 0.03, 0.18, 1200], ['t', 320, 260, 0.05, 'triangle', 0.22]],
  open: [['b', 0.08, 0.1, 1800], ['t', 392, 523, 0.09, 'triangle', 0.14]],
  close: [['b', 0.06, 0.1, 900], ['t', 330, 220, 0.08, 'triangle', 0.14]],
  page: [['b', 0.09, 0.12, 2500]],
  fel: [['t', 180, 140, 0.14, 'triangle', 0.3], ['b', 0.05, 0.12, 300]],
  lift: [['b', 0.06, 0.14, 700], ['t', 260, 300, 0.05, 'triangle', 0.12]],
  land: [['b', 0.05, 0.3, 400], ['t', 150, 90, 0.09, 'triangle', 0.35], ['t', 700, 500, 0.03, 'square', 0.04, 0.01]],
  clear: [['b', 0.35, 0.22, 500], ['k', HZ.g5, 0.1, 0.12]],
  combo: [['k', HZ.c5, 0.14, 0], ['k', HZ.e5, 0.14, 0.16], ['k', HZ.g5, 0.14, 0.32], ['u', 560, 0.5]],
  bell: [['k', HZ.c4 * 2, 0.18, 0]],
  chisel: [['b', 0.04, 0.3, 2500], ['t', 2100, 1800, 0.12, 'sine', 0.12], ['b', 0.25, 0.15, 500, 0.05]],
  swap: [['b', 0.12, 0.16, 800], ['t', 300, 420, 0.1, 'triangle', 0.12, 0.05]],
  mortar: [['b', 0.05, 0.12, 600], ['t', 240, 200, 0.05, 'sine', 0.1]],
  hoo: [['u', 420, 0]],
  screech: [['t', 900, 1300, 0.12, 'sine', 0.12], ['t', 1200, 900, 0.14, 'sine', 0.1, 0.12]],
  candle: [['b', 0.12, 0.15, 3000], ['b', 0.3, 0.06, 300, 0.1]],
  room: [...arpeggio([HZ.c5, HZ.g5, HZ.c6, HZ.e6, HZ.g6], 0.14, 0.45, 0.16), ['k', HZ.c5, 0.12, 0.7]],
  record: arpeggio([HZ.g5, HZ.c6, HZ.e6, HZ.g6], 0.09, 0.3, 0.18),
  over: arpeggio([HZ.g5, HZ.e5, HZ.d5, HZ.c5], 0.16, 0.4, 0.15),
  gift: arpeggio([HZ.e5, HZ.g5, HZ.c6, HZ.e6], 0.1, 0.25, 0.2),
  buy: [['t', HZ.g5, HZ.g5, 0.1, 'sine', 0.22], ['t', HZ.c6, HZ.c6, 0.1, 'sine', 0.22, 0.08], ['t', HZ.e6, HZ.e6, 0.3, 'sine', 0.2, 0.16], ['b', 0.1, 0.08, 4000, 0.05]],
};
function ton(f0, f1, len, typ = 'square', vol = 0.5, vanta = 0) {
  const ac = bord.ac, start = nu() + vanta, osc = ac.createOscillator(), env = ac.createGain();
  osc.type = typ; osc.frequency.setValueAtTime(f0, start);
  if (f1 !== f0) osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), start + len);
  env.gain.setValueAtTime(0.0001, start);
  env.gain.exponentialRampToValueAtTime(vol, start + 0.008);
  env.gain.exponentialRampToValueAtTime(0.0001, start + len);
  osc.connect(env).connect(bord.fx);
  osc.start(start); osc.stop(start + len + 0.02);
}
function brus(len, vol = 0.3, hogpass = 800, vanta = 0) {
  const ac = bord.ac, rate = ac.sampleRate, n = Math.floor(rate * len), buf = ac.createBuffer(1, n, rate), x = buf.getChannelData(0);
  for (let i = 0; i < n; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const src = ac.createBufferSource(), filt = ac.createBiquadFilter(), env = ac.createGain();
  src.buffer = buf; filt.type = 'highpass'; filt.frequency.value = hogpass; env.gain.value = vol;
  src.connect(filt).connect(env).connect(bord.fx);
  src.start(nu() + vanta);
}
const ROST = {
  t: (f0, f1, len, typ, vol, vanta) => ton(f0, f1, len, typ, vol, vanta),
  b: (len, vol, hp, vanta) => brus(len, vol, hp, vanta),
  k: (f, vol, vanta) => { ton(f, f, 1.1, 'sine', vol, vanta); ton(f * 2.76, f * 2.76, 0.5, 'sine', vol * 0.25, vanta); ton(f * 5.4, f * 5.4, 0.25, 'sine', vol * 0.1, vanta); },
  u: (f, vanta) => { ton(f * 1.06, f, 0.22, 'sine', 0.22, vanta); ton(f * 1.02, f * 0.94, 0.3, 'sine', 0.2, vanta + 0.3); },
};
function syntes(namn) { for (const [typ, ...a] of RECEPT[namn] || []) ROST[typ](...a); }

// ---------- effekterna ----------
const senast = {};
function franFil(namn, vanta) {   // true om filen spelades (eller ljudet är av); false = syntljudet tar över
  const e = EFFEKT[namn], ljud = e && arkiv.har('s_' + e[0]);
  if (!ljud) return false;
  if (bord.tyst) return true;
  const t = nu();
  if (t - (senast[namn] || -1) < 0.04) return true;   // samma ljud två gånger samma ögonblick låter som ett
  senast[namn] = t;
  const src = bord.ac.createBufferSource(), env = bord.ac.createGain();
  src.buffer = ljud; src.playbackRate.value = 1 + (Math.random() * 2 - 1) * e[2]; env.gain.value = e[1];
  src.connect(env).connect(bord.fx); src.start(t + vanta);
  (e[3] || []).forEach(([annat, d]) => play(annat, { delay: vanta + d }));
  return true;
}
// play('land'), play('room', { delay: 0.3 })
export function play(name, opts = {}) {
  try {
    if (!bord.ac || bord.tyst) return;
    const vanta = opts.delay || 0;
    if (franFil(name, vanta)) return;
    if (vanta > 0) setTimeout(() => { try { syntes(name); } catch { /* inget ljud */ } }, vanta * 1000);
    else syntes(name);
  } catch { /* inget ljud */ }
}

// ---------- slingorna (vinden på kullen) ----------
const slingor = {};   // namn → { src, g, synth, lv }
// AAC kan ha tystnad i början och slutet; slingan hoppar över den så att den inte klickar. Ger startpunkten.
function trimma(src, ljud) {
  const x = ljud.getChannelData(0), tyst = (i) => Math.abs(x[i]) < 1e-4;
  let a = 0, b = x.length - 1;
  while (a < b && tyst(a)) a++;
  while (b > a && tyst(b)) b--;
  if (b - a > ljud.sampleRate * 0.5) { src.loopStart = a / ljud.sampleRate; src.loopEnd = (b + 1) / ljud.sampleRate; }
  return src.loopStart || 0;
}
function vindReserv() {   // mycket lågt, mjukt brus med enstaka knaster
  const rate = bord.ac.sampleRate, buf = bord.ac.createBuffer(1, rate * 2, rate), x = buf.getChannelData(0);
  let y = 0;
  for (let i = 0; i < x.length; i++) { y = 0.97 * y + 0.03 * (Math.random() * 2 - 1); x[i] = y * 3 + (Math.random() < 0.0008 ? Math.random() - 0.5 : 0); }
  return buf;
}
// loop('amb', 1) på kullen, loop('amb', 0) annars
export function loop(name, level = 1) {
  const def = SLINGA[name];
  if (!bord.ac || !def) return;
  const fil = arkiv.har('s_' + def[0]);
  let s = slingor[name];
  if (!s && level <= 0) return;
  if (!s || (s.synth && fil)) {   // starta, eller byt reserven mot filen när den har laddats
    const g = s ? s.g : bord.ac.createGain();
    if (!s) { g.gain.value = 0; g.connect(bord.fx); }
    try { s?.src.stop(nu() + 0.05); } catch { /* redan stoppad */ }
    const src = bord.ac.createBufferSource();
    src.buffer = fil || vindReserv(); src.loop = true; src.connect(g);
    src.start(0, fil ? trimma(src, fil) : 0);
    s = slingor[name] = { src, g, synth: !fil };
  }
  const v = Math.min(1, Math.max(0, level)) * (s.synth ? 0.012 : def[1]);
  if (s.lv !== v) { s.g.gain.setTargetAtTime(v, nu(), 0.15); s.lv = v; }
}

// ---------- musiken ----------
let onskad = null, spelas = null, aktiv = null, varv = 0;
// music('spel') i ramen, music('meny') på startskärmen: tonar över och slingar utan glapp
export function music(name) {
  if (name && !LAT[name]) name = null;
  if (!bord.ac) { onskad = name; return; }
  if (name === spelas) return;
  spelas = name;
  const mitt = ++varv, t = nu();
  if (aktiv) {
    const { src, g } = aktiv;
    g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + TONA);
    try { src.stop(t + TONA + 0.05); } catch { /* redan stoppad */ }
    aktiv = null;
  }
  if (!name) return;
  arkiv.lat(name).then((ljud) => {
    if (!ljud || mitt !== varv) return;
    const src = bord.ac.createBufferSource(), g = bord.ac.createGain(), t0 = nu();
    src.buffer = ljud; src.loop = true;
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(LAT[name][1], t0 + TONA);
    src.connect(g).connect(bord.mus); src.start(t0, trimma(src, ljud));
    aktiv = { src, g };
  });
}

// för proven: vilka filer som laddats och vilka som inte gick
window.__obSound = {
  status() {
    const nycklar = [...arkiv.klara.keys()];
    return {
      ctx: !!bord.ac, muted: bord.tyst, musicOff: bord.musikAv, music: spelas, master: bord.main ? bord.main.gain.value : 0,
      loaded: nycklar.filter((k) => arkiv.klara.get(k)), failed: nycklar.filter((k) => !arkiv.klara.get(k)),
      loops: Object.fromEntries(Object.entries(slingor).map(([n, s]) => [n, s.lv || 0])),
      loopSynth: Object.fromEntries(Object.entries(slingor).map(([n, s]) => [n, s.synth])),
    };
  },
};
