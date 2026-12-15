// Klostret på Ugglekullen: de 12 rummen, hur mycket murbruk varje rum kostar, stensorterna och ugglefigurerna som
// låses upp, och hur klostret ritas (ruin → byggs nerifrån och upp → färdigt med levande ljus; nästa rum som skiss).
import { assets, spr, draw, animFrame } from './assets.js';
import { save, persist } from './state.js';
import { owns } from './kop.js';
import { gv } from './gavor.js';

export const ROOMS = [
  { id: 'kapell', name: 'Kapellet', cost: 500 },
  { id: 'ortagard', name: 'Örtagården', cost: 900 },
  { id: 'bibliotek', name: 'Biblioteket', cost: 1400 },
  { id: 'refektorium', name: 'Matsalen', cost: 2000 },
  { id: 'skriptorium', name: 'Skrivarstugan', cost: 2600 },
  { id: 'bageri', name: 'Bageriet', cost: 3300 },
  { id: 'sovsal', name: 'Sovsalen', cost: 4000 },
  { id: 'korsgang', name: 'Korsgången', cost: 4800 },
  { id: 'bikupa', name: 'Bigården', cost: 5600 },
  { id: 'porthus', name: 'Porthuset', cost: 6500 },
  { id: 'observatorium', name: 'Uggletornet', cost: 7500 },
  { id: 'klocktorn', name: 'Klocktornet', cost: 8800 },
];
const START = []; { let a = 0; for (const r of ROOMS) { START.push(a); a += r.cost; } }
export const TOTAL = START[11] + ROOMS[11].cost;
// efter klocktornet: underhåll – var 3000:e murbruk ger en kista med hjälpmedel
export const UPKEEP = 3000;

export const roomsDone = (m = save.mortar) => ROOMS.filter((r, i) => m >= START[i] + r.cost).length;
export const roomFrac = (i, m = save.mortar) => Math.max(0, Math.min(1, (m - START[i]) / ROOMS[i].cost));
export const curRoom = (m = save.mortar) => Math.min(11, roomsDone(m));
export const allDone = (m = save.mortar) => m >= TOTAL;
export const roomLeft = (i, m = save.mortar) => Math.max(0, START[i] + ROOMS[i].cost - m);
export const upkeepFrac = (m = save.mortar) => ((m - TOTAL) % UPKEEP) / UPKEEP;
export const upkeepCount = (m = save.mortar) => (m < TOTAL ? 0 : Math.floor((m - TOTAL) / UPKEEP));
// procent som spelaren ser: aldrig 100 innan rummet faktiskt är klart
export const roomPct = (i, m = save.mortar) => { const f = roomFrac(i, m); return f >= 1 ? 100 : Math.min(99, Math.floor(f * 100)); };

// ---------- stensorter (ramen och blocken) ----------
export const STONES = [
  { id: 'granit', name: 'Granit', need: 0 },
  { id: 'sandsten', name: 'Sandsten', need: 1 },
  { id: 'marmor', name: 'Marmor', need: 3 },
  { id: 'skiffer', name: 'Skiffer', need: 6 },
  { id: 'mossgranit', name: 'Mossig granit', need: 9 },
];
export const STONE_IX = Object.fromEntries(STONES.map((s, i) => [s.id, i]));
export const stoneOpen = (s) => owns('kista') || roomsDone() >= s.need;
export const curStone = () => { const s = STONES.find((x) => x.id === save.stone); return s && stoneOpen(s) ? s : STONES[0]; };

// ---------- ugglefigurerna (serien firas med en ny uggla vid 3, 7, 14 och 30 dagar) ----------
export const OWLS = [
  { id: 'larling', name: 'Lärlingen' },
  { id: 'sno', name: 'Snöugglan', streak: 3 },
  { id: 'katt', name: 'Tornugglan', streak: 7 },
  { id: 'horn', name: 'Hornugglan', streak: 14 },
  { id: 'sparv', name: 'Sparvugglan', streak: 30 },
  { id: 'mastare', name: 'Mästarmuraren', kop: 'kista' },
  { id: 'vinter', name: 'Vinterugglan', fest: true },   // Vinterljus i klostret: fem tända lyktor (vinter.js)
];
export const owlOpen = (o) => o.id === 'larling' || (o.fest && (!!save.owls[o.id] || owns('kista'))) || (!o.fest && (!!save.owls[o.id] || (o.kop && owns(o.kop)) || owns('kista') || (o.streak && gv.best >= o.streak)));
export const curOwl = () => { const o = OWLS.find((x) => x.id === save.owl); return o && owlOpen(o) ? o : OWLS[0]; };
// nya ugglor som serien just har låst upp → lista (och de antecknas)
export function newOwls() {
  const out = [];
  for (const o of OWLS) if (o.streak && gv.best >= o.streak && !save.owls[o.id]) { save.owls[o.id] = 1; out.push(o); }
  if (out.length) persist();
  return out;
}

// ---------- ritningen ----------
// vinter = Vinterljus i klostret pågår: snö på kullen, ängen och rummen (scenerna sätter den varje bildruta)
let winter = false;
export const setWinter = (on) => { winter = !!on; };
const SKY_FALL = ['#403d6c', '#665f92', '#a07fac', '#dc8f8d', '#f6b88c', '#ffdca6'];
export function drawSky(ctx, W, H, t, night = false) {
  const ai = assets.sprites[night ? 'ai_sky_night' : 'ai_sky'];
  const s = ai?.img ? ai : spr(night ? 'bg_sky_night' : 'bg_sky');
  if (s) { const sc = Math.max(1, Math.ceil(Math.max(W / s.w, H / s.h))); ctx.drawImage(s.img, Math.round((W - s.w * sc) / 2), 0, s.w * sc, s.h * sc); return; }
  const band = Math.ceil(H / SKY_FALL.length);
  SKY_FALL.forEach((c, i) => { ctx.fillStyle = night ? ['#171c33', '#262f50', '#38466f', '#52639a', '#52639a', '#52639a'][i] : c; ctx.fillRect(0, i * band, W, band + 1); });
}
export function drawHill(ctx, W, groundY) {
  const hn = winter && spr('bg_hills_w') ? 'bg_hills_w' : 'bg_hills', kn = winter && spr('hill_w') ? 'hill_w' : 'hill';
  const hills = spr(hn), hill = spr(kn);
  if (hills) draw(ctx, hn, Math.round((W - hills.w) / 2), groundY - hills.h + 30);
  if (hill) { draw(ctx, kn, Math.round((W - hill.w) / 2), groundY - 14); return groundY - 14 + hill.h; }
  ctx.fillStyle = '#5f8f4e'; ctx.beginPath(); ctx.ellipse(W / 2, groundY + 60, W * 0.7, 70, 0, 0, Math.PI * 2); ctx.fill();
  return groundY + 96;
}
// ängen under kullen: gröna band som mörknar nedåt med ditherkanter, och tuvor och blommor på fasta platser
const MEADOW = ['#456c3b', '#3d6236', '#365731', '#2f4b2c', '#29412a', '#233826'];
const MEADOW_W = ['#b4bdca', '#a2acbc', '#8f9bad', '#7d899d', '#6b7a8f', '#5e6c81'];   // snötäckt äng i kvällsljus
export function drawMeadow(ctx, W, y0, H) {
  y0 = Math.round(y0); if (y0 >= H) return;
  if (winter) return drawSnowField(ctx, W, y0, H);
  const band = Math.max(14, Math.ceil((H - y0) / MEADOW.length));
  MEADOW.forEach((col, i) => { ctx.fillStyle = col; ctx.fillRect(0, y0 + i * band, W, band + 1); });
  for (let i = 1; i < MEADOW.length; i++) {   // dither: rutmönster i två rader över varje bandkant
    const y = y0 + i * band; ctx.fillStyle = MEADOW[i - 1];
    for (let x = 0; x < W; x += 2) { ctx.fillRect(x, y, 1, 1); ctx.fillRect(x + 1, y + 2, 1, 1); }
  }
  let r = 7;
  const rnd = () => { r = (r * 16807) % 2147483647; return r / 2147483647; };
  for (let k = 0; k < Math.floor(W * (H - y0) / 260); k++) {
    const x = Math.floor(rnd() * W), y = y0 + 3 + Math.floor(rnd() * (H - y0 - 4)), kind = rnd();
    const dark = (y - y0) / (H - y0);
    if (kind < 0.55) { ctx.fillStyle = dark < 0.5 ? '#5f8f4e' : '#456c3b'; ctx.fillRect(x, y, 1, 2); ctx.fillRect(x + 2, y + 1, 1, 1); }
    else if (kind < 0.75) { ctx.fillStyle = dark < 0.5 ? '#83ad61' : '#5f8f4e'; ctx.fillRect(x, y, 3, 1); ctx.fillRect(x + 1, y - 1, 1, 1); }
    else if (dark < 0.7) { ctx.fillStyle = ['#f4e6c4', '#e3b04b', '#c9a4d6', '#e88a6a'][Math.floor(rnd() * 4)]; ctx.fillRect(x, y, 1, 1); ctx.fillStyle = '#5f8f4e'; ctx.fillRect(x, y + 1, 1, 1); }
  }
}
function drawSnowField(ctx, W, y0, H) {
  const band = Math.max(14, Math.ceil((H - y0) / MEADOW_W.length));
  MEADOW_W.forEach((col, i) => { ctx.fillStyle = col; ctx.fillRect(0, y0 + i * band, W, band + 1); });
  for (let i = 1; i < MEADOW_W.length; i++) {
    const y = y0 + i * band; ctx.fillStyle = MEADOW_W[i - 1];
    for (let x = 0; x < W; x += 2) { ctx.fillRect(x, y, 1, 1); ctx.fillRect(x + 1, y + 2, 1, 1); }
  }
  let r = 11;
  const rnd = () => { r = (r * 16807) % 2147483647; return r / 2147483647; };
  for (let k = 0; k < Math.floor(W * (H - y0) / 300); k++) {
    const x = Math.floor(rnd() * W), y = y0 + 3 + Math.floor(rnd() * (H - y0 - 4)), kind = rnd();
    if (kind < 0.6) { ctx.fillStyle = '#dfe4ea'; ctx.fillRect(x, y, 2, 1); }   // drivor som fångar ljuset
    else if (kind < 0.85) { ctx.fillStyle = '#515e72'; ctx.fillRect(x, y, 1, 1); ctx.fillRect(x + 2, y + 1, 1, 1); }   // strån genom snön
    else { ctx.fillStyle = '#ffffff'; ctx.fillRect(x, y, 1, 1); }
  }
}
const AREA = () => assets.rooms?.area || [240, 150];
// klostret med övre vänstra hörnet i (x,y); opts.mortar (för filmen), opts.focus (rum som lyfts fram), opts.reveal
export function drawAbbey(ctx, x, y, t, opts = {}) {
  const m = opts.mortar ?? save.mortar, done = roomsDone(m), cur = curRoom(m);
  const R = assets.rooms || {};
  const order = R.order || ROOMS.map((r) => r.id);
  for (const id of order) {
    const i = ROOMS.findIndex((r) => r.id === id); if (i < 0) continue;
    const pos = R.pos?.[id]; if (!pos) { fallbackRoom(ctx, x, y, i, i < done, t); continue; }
    const px = x + pos[0], py = y + pos[1];
    const full = spr('room_' + id), ruin = spr('room_' + id + '_ruin'), sk = spr('room_' + id + '_sketch');
    if (!full) { fallbackRoom(ctx, x, y, i, i < done, t); continue; }
    const fr = opts.override?.[id] ?? (i < done ? 1 : i === cur ? roomFrac(i, m) : 0);
    if (fr >= 1) { draw(ctx, 'room_' + id, px, py, animFrame('room_' + id, 'lit', t + i * 0.37)); if (winter) draw(ctx, 'room_' + id + '_snow', px, py - 2); continue; }
    if (ruin) { draw(ctx, 'room_' + id + '_ruin', px, py); if (winter && fr === 0) draw(ctx, 'room_' + id + '_ruin_snow', px, py - 2); }
    if (fr > 0) {
      const hh = Math.round(full.h * fr), top = py + full.h - hh;
      ctx.save(); ctx.beginPath(); ctx.rect(px, top, full.w, hh); ctx.clip();
      draw(ctx, 'room_' + id, px, py, 0);
      ctx.restore();
      // byggnadsställningen längs byggets överkant och hissen vid sidan
      if (spr('scaffold')) for (let sx = 0; sx < full.w; sx += 16) { ctx.save(); ctx.beginPath(); ctx.rect(px, top - 12, full.w, 14); ctx.clip(); draw(ctx, 'scaffold', px + sx, top - 10); ctx.restore(); }
      else { ctx.fillStyle = '#956a40'; ctx.fillRect(px, top - 1, full.w, 1); }
      if (spr('hoist') && opts.hoist !== false) draw(ctx, 'hoist', px + full.w - 4, Math.max(py - 6, top - 26), animFrame('hoist', 'sway', t));
    }
    if (i === cur + (fr > 0 ? 1 : 0) && sk && i >= done && fr === 0 && opts.sketch !== false) {
      ctx.save(); ctx.globalAlpha = 0.75 + Math.sin(t * 2) * 0.2; draw(ctx, 'room_' + id + '_sketch', px, py); ctx.restore();
    }
  }
}
export const abbeySize = () => AREA();
export function roomRect(i) {
  const id = ROOMS[i].id, pos = assets.rooms?.pos?.[id], s = spr('room_' + id);
  if (!pos || !s) { const a = AREA(); return [(i % 4) * (a[0] / 4), Math.floor(i / 4) * 40 + 20, a[0] / 4 - 4, 36]; }
  return [pos[0], pos[1], s.w, s.h];
}
function fallbackRoom(ctx, x, y, i, built, t) {
  const [rx, ry, rw, rh] = roomRect(i);
  ctx.fillStyle = built ? '#b4bdca' : '#515e72'; ctx.fillRect(x + rx, y + ry + 8, rw, rh - 8);
  ctx.fillStyle = built ? '#cc5f48' : '#3b4556'; ctx.fillRect(x + rx - 1, y + ry, rw + 2, 8);
  if (built) { ctx.fillStyle = Math.floor(t * 3 + i) % 2 ? '#ffe7a3' : '#ffc561'; ctx.fillRect(x + rx + (rw >> 1) - 2, y + ry + 14, 4, 6); }
}
