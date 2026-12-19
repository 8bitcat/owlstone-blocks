// Klostrets gränssnitt i canvas, ritat i hela spelpixlar. Allt ritas om varje bildruta (omedelbart läge):
// stentavlor med gyllene initial, pergament, trä med nitar och huggna stenknappar. Tre egna pixeltypsnitt.
// Delarna: Skrift (typsnitten), Tavla (9-slice), Tryck (träffytor, rullning, klippning) och knapparna ovanpå.
import { assets, spr, draw } from './assets.js';
import { play } from './sound.js';

// ---------- färgerna ----------
const INK = '#2b2a3a', NIGHT = '#1d1c28', GOLD = '#e0a43c', GOLD_LIGHT = '#f7d57f', TERRA = '#cc5f48', TERRA_DEEP = '#9c4035';
const MOSS = '#5f8f4e', MOSS_LIGHT = '#83ad61', MOSS_DEEP = '#456c3b';
export const C = {
  ink: INK, ink2: NIGHT, dark: NIGHT, warm: '#3e2a22', cream: '#f3ead4', cream2: '#e8dcc0', paper: '#fdf8ea', sand: '#cfbf9a',
  stone: '#6b7a8f', stone2: '#8f9bad', stone3: '#b4bdca', stone4: '#515e72', leaf: '#acca7c', wood: '#956a40', candle: '#ffe7a3',
  moss: MOSS, moss2: MOSS_LIGHT, moss3: MOSS_DEEP, green: MOSS, green2: MOSS_LIGHT, green3: MOSS_DEEP,
  gold: GOLD, gold2: GOLD_LIGHT, gold3: '#b97c27', sun: GOLD, sun2: GOLD_LIGHT,
  red: TERRA, red2: TERRA_DEEP, terra: TERRA, terra2: TERRA_DEEP,
  blue: '#5b8cbf', blue2: '#3a5f91', sky: '#9cc6e6', white: '#ffffff', grey: '#a99872',
};

// ---------- Skrift: ett pixeltypsnitt med färgade kopior av glyfbladet ----------
const SIZES = {   // reserv när typsnittsbilden inte är laddad: [teckenbredd, versalhöjd, radhöjd, monospace-storlek]
  small: [4, 5, 8, 6], med: [6, 7, 10, 8], big: [9, 11, 15, 12],
};
const sizeOf = (font) => SIZES[font] || SIZES.med;
const atlasOf = (font) => assets.fonts['font_' + (SIZES[font] ? font : 'med')] || null;
const sysMeasure = { ctx: null, w: new Map() };
const sysFace = (a) => `bold ${a.cap + 2}px -apple-system, 'Segoe UI', sans-serif`;
// tecken som pixeltypsnittet saknar (valutatecken i App Stores priser, andra alfabet) ritas med systemets typsnitt
function sysWidth(ch, a) {
  const key = a.cap + ch;
  if (!sysMeasure.w.has(key)) {
    let w = a.space;
    try { sysMeasure.ctx ||= document.createElement('canvas').getContext('2d'); sysMeasure.ctx.font = sysFace(a); w = Math.max(2, Math.ceil(sysMeasure.ctx.measureText(ch).width)); } catch { /* ingen canvas */ }
    sysMeasure.w.set(key, w);
  }
  return sysMeasure.w.get(key);
}
function inColor(a, color) {   // glyfbladet omfärgat (source-in), sparat per färg
  if (!a.tint.has(color)) {
    const cv = document.createElement('canvas'); cv.width = a.img.width; cv.height = a.img.height;
    const g = cv.getContext('2d');
    g.drawImage(a.img, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = color; g.fillRect(0, 0, cv.width, cv.height);
    a.tint.set(color, cv);
  }
  return a.tint.get(color);
}
const advance = (a, ch) => (ch === ' ' ? a.space : a.glyphs[ch] ? a.glyphs[ch][1] : sysWidth(ch, a) + 1);   // glyfbredden har redan mellanrummet

export function tw(s, font = 'med') {
  s = String(s);
  const a = atlasOf(font);
  if (!a) return s.length * sizeOf(font)[0];
  let w = 0;
  for (const ch of s) w += advance(a, ch);
  return w > 0 ? w - 1 : 0;
}
export const capH = (font = 'med') => atlasOf(font)?.cap || sizeOf(font)[1];
export const lineH = (font = 'med') => atlasOf(font)?.lh || sizeOf(font)[2];

// ytterkontur: åtta grannar och en extra rad under (ser huggen ut mot himlen)
const RIM = [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1], [0, 2], [-1, 2], [1, 2]];
// text(ctx, s, x, y, { font, color, align, shadow, outline }) – y är versalhöjdens överkant. Ger bredden.
export function text(ctx, s, x, y, o = {}) {
  s = String(s);
  const font = o.font || 'med', a = atlasOf(font), w = tw(s, font);
  const left = Math.round(o.align === 'center' ? x - w / 2 : o.align === 'right' ? x - w : x), y0 = Math.round(y);
  if (!a || !a.img) {
    ctx.fillStyle = o.color || C.ink; ctx.font = sizeOf(font)[3] + 'px monospace'; ctx.textBaseline = 'top'; ctx.fillText(s, left, y0);
    return w;
  }
  const glyphTop = y0 - (a.base - a.cap);
  const stamp = (color, dx, dy) => {
    const sheet = inColor(a, color);
    let pen = left + dx;
    for (const ch of s) {
      const g = a.glyphs[ch];
      if (ch === ' ') pen += a.space;
      else if (g) { ctx.drawImage(sheet, g[0], 0, g[1], a.h, pen, glyphTop + dy, g[1], a.h); pen += g[1]; }
      else { ctx.fillStyle = color; ctx.font = sysFace(a); ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left'; ctx.fillText(ch, pen, y0 + dy + a.cap); pen += sysWidth(ch, a) + 1; }
    }
  };
  if (o.outline) RIM.forEach(([dx, dy]) => stamp(o.outline, dx, dy));
  else if (o.shadow) stamp(o.shadow, 0, 1);
  stamp(o.color || C.ink, 0, 0);
  return w;
}
// radbrytning på ord (och \n); ett ord som är längre än raden får en egen rad
export function wrap(s, maxW, font = 'med') {
  const rows = [];
  String(s).split('\n').forEach((stycke) => {
    const words = stycke.split(/\s+/);
    let row = words.shift() ?? '';
    for (const word of words) {
      const longer = row ? `${row} ${word}` : word;
      if (!row || tw(longer, font) <= maxW) row = longer;
      else { rows.push(row); row = word; }
    }
    rows.push(row);
  });
  return rows;
}
export function fit(s, maxW, font = 'med') {
  let t = String(s);
  if (tw(t, font) <= maxW) return t;
  if (t.length > 1) do t = t.slice(0, -1); while (t.length > 1 && tw(t + '…', font) > maxW);
  return t + '…';
}
// ett stycke med radbrytning; ger höjden
export function para(ctx, s, x, y, maxW, o = {}) {
  const font = o.font || 'med', step = o.lh || lineH(font), rows = wrap(s, maxW, font);
  const ax = o.align === 'center' ? x + maxW / 2 : x;
  rows.forEach((row, i) => text(ctx, row, ax, y + i * step, o));
  return rows.length * step;
}
export const paraH = (s, maxW, font = 'med', lh = 0) => wrap(s, maxW, font).length * (lh || lineH(font));

// ---------- Tavla: 9-slice (hörnen som de är, kanterna och mitten utdragna eller lagda som plattor) ----------
export function box(ctx, x, y, w, h, fill, edge) {
  ctx.fillStyle = edge; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill; ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
}
// lägger källrutan (sx, sy, sw, sh) som plattor över målrutan, utan att dra ut den
function tiles(ctx, im, sx, sy, sw, sh, x, y, w, h) {
  for (let oy = 0; oy < h; oy += sh) for (let ox = 0; ox < w; ox += sw) {
    const pw = Math.min(sw, w - ox), ph = Math.min(sh, h - oy);
    ctx.drawImage(im, sx, sy, pw, ph, x + ox, y + oy, pw, ph);
  }
}
export function nine(ctx, name, x, y, w, h, fallback) {
  [x, y, w, h] = [x, y, w, h].map(Math.round);
  const s = spr(name);
  if (!s) { (fallback || ((c, X, Y, W, H) => box(c, X, Y, W, H, C.cream, C.ink)))(ctx, x, y, w, h); return; }
  const im = s.img, cut = s.slice || 8;
  const kx = Math.min(cut, (s.w - 1) >> 1, w >> 1), ky = Math.min(cut, (s.h - 1) >> 1, h >> 1);   // hörnens storlek
  const midW = s.w - 2 * kx, midH = s.h - 2 * ky, innerW = Math.max(0, w - 2 * kx), innerH = Math.max(0, h - 2 * ky);
  const rx = x + w - kx, by = y + h - ky, srx = s.w - kx, sby = s.h - ky;
  ctx.drawImage(im, 0, 0, kx, ky, x, y, kx, ky);
  ctx.drawImage(im, srx, 0, kx, ky, rx, y, kx, ky);
  ctx.drawImage(im, 0, sby, kx, ky, x, by, kx, ky);
  ctx.drawImage(im, srx, sby, kx, ky, rx, by, kx, ky);
  if (s.tile) {   // mönstrade paneler: kanterna och mitten läggs som plattor
    tiles(ctx, im, kx, 0, midW, ky, x + kx, y, innerW, ky);
    tiles(ctx, im, kx, sby, midW, ky, x + kx, by, innerW, ky);
    tiles(ctx, im, 0, ky, kx, midH, x, y + ky, kx, innerH);
    tiles(ctx, im, srx, ky, kx, midH, rx, y + ky, kx, innerH);
    tiles(ctx, im, kx, ky, midW, midH, x + kx, y + ky, innerW, innerH);
    return;
  }
  if (innerW) { ctx.drawImage(im, kx, 0, midW, ky, x + kx, y, innerW, ky); ctx.drawImage(im, kx, sby, midW, ky, x + kx, by, innerW, ky); }
  if (innerH) { ctx.drawImage(im, 0, ky, kx, midH, x, y + ky, kx, innerH); ctx.drawImage(im, srx, ky, kx, midH, rx, y + ky, kx, innerH); }
  if (innerW && innerH) ctx.drawImage(im, kx, ky, midW, midH, x + kx, y + ky, innerW, innerH);
}
export function icon(ctx, name, x, y) {
  if (!draw(ctx, name, x, y)) { ctx.fillStyle = C.grey; ctx.fillRect(Math.round(x) + 3, Math.round(y) + 3, 10, 10); }
}
export const iconW = (name) => spr(name)?.w || 16;

// ---------- Tryck: träffytor för bildrutan, nedtryckt knapp, rullande listor och klippning ----------
class Tryck {
  constructor() { this.areas = []; this.held = null; this.lists = new Map(); this.clips = []; }
  inside(r, px, py) { return px >= r.x && px < r.x + r.w && py >= r.y && py < r.y + r.h; }
  top(px, py) { for (let i = this.areas.length - 1; i >= 0; i--) if (this.inside(this.areas[i], px, py)) return this.areas[i]; return null; }
  // en träffyta inom en klippt lista krymps till det synliga, och försvinner om inget syns
  clipped(x, y, w, h) {
    const c = this.clips[this.clips.length - 1];
    if (!c) return [x, y, w, h];
    const x0 = Math.max(x, c[0]), y0 = Math.max(y, c[1]), x1 = Math.min(x + w, c[0] + c[2]), y1 = Math.min(y + h, c[1] + c[3]);
    return x1 > x0 && y1 > y0 ? [x0, y0, x1 - x0, y1 - y0] : null;
  }
  isHeld(x, y, w, h) { const d = this.held; return !!d && d.x === x && d.y === y && d.w === w && d.h === h; }
}
const T = new Tryck();
export const ui = {
  W: 200, H: 435, S: 6, safeT: 0, safeB: 0, t: 0, ctx: null,
  ghost: false,   // en ruta som tonas ut ritas utan tryckytor
  begin() { T.areas = []; T.clips = []; },
  hit(x, y, w, h, f, opt = {}) {
    if (ui.ghost) return;
    const r = T.clipped(x, y, w, h);
    if (r) T.areas.push({ x: r[0], y: r[1], w: r[2], h: r[3], f, opt });
  },
  block(x = 0, y = 0, w = ui.W, h = ui.H, f = null) { if (!ui.ghost) T.areas.push({ x, y, w, h, f: f || (() => {}), opt: { sound: false, block: true } }); },
  find: (px, py) => T.top(px, py),
  pointerDown(px, py) { T.held = T.top(px, py); return T.held; },
  tap(px, py) {
    const r = T.top(px, py);
    if (!r) return false;
    if (!r.opt.block && r.opt.sound !== false) play(r.opt.sound || 'click');
    r.f(px, py);
    return true;
  },
  scroll(id, x, y, w, h, contentH) {
    const s = T.lists.get(id) || { y: 0 };
    Object.assign(s, { x, y0: y, w, h, max: Math.max(0, contentH - h), live: true });
    s.y = Math.min(s.max, Math.max(0, s.y));
    T.lists.set(id, s);
    return s;
  },
  scrollAt(px, py) { for (const s of T.lists.values()) if (s.live && s.max > 0 && T.inside({ x: s.x, y: s.y0, w: s.w, h: s.h }, px, py)) return s; return null; },
  markScrolls() { T.lists.forEach((s) => { s.live = false; }); },
  resetScroll(id) { if (T.lists.has(id)) T.lists.get(id).y = 0; },
  getScroll: (id) => T.lists.get(id),
  clip(ctx, x, y, w, h) { ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); T.clips.push([x, y, w, h]); },
  unclip(ctx) { T.clips.pop(); ctx.restore(); },
};

// ---------- knappar ----------
// stilarna: gold = förgylld (Spela, Köp), moss = grön, stone = grå sten, parch = pergament, slate = mörk skiffer
// [sprite, textfärg, textskugga, reservfyllning, reservkant]
const STIL = {
  gold: ['btn_gold', C.ink, '#f7d57f', '#e0a43c', '#87541c'],
  moss: ['btn_moss', C.paper, '#2f4b2c', '#5f8f4e', '#2f4b2c'],
  stone: ['btn_stone', C.ink, null, '#b4bdca', '#515e72'],
  parch: ['btn_parch', C.ink, null, '#f3ead4', '#a99872'],
  slate: ['btn_slate', C.cream, C.ink2, '#525b6c', '#292e39'],
};
const reddot = (ctx, x, y) => { if (!draw(ctx, 'dot', x - 1, y - 1)) { ctx.fillStyle = C.red; ctx.fillRect(x, y, 5, 5); } };
// button(ctx, x, y, w, h, label, onTap, { color, icon, font, disabled, sub, sound, dot, onDisabled })
export function button(ctx, x, y, w, h, label, onTap, o = {}) {
  x = Math.round(x); y = Math.round(y);
  const [sp, ink, shade, fill, edge] = STIL[o.color] || STIL.stone;
  const down = !o.disabled && T.isHeld(x, y, w, h), sink = down ? 2 : 0;
  nine(ctx, down ? sp + '_down' : sp, x, y, w, h, (c, X, Y, W, H) => box(c, X, Y, W, H, fill, edge));
  const font = o.font || (h >= 26 ? 'big' : 'med');
  const iw = o.icon ? iconW(o.icon) + (label ? 3 : 0) : 0, lw = label ? tw(label, font) : 0;
  const mid = y + ((h - 4) >> 1) + sink - (o.sub ? 4 : 0);   // knappen är 4 px «tjock» nedtill
  let pen = x + ((w - iw - lw) >> 1);
  if (o.icon) { icon(ctx, o.icon, pen, mid - (iconW(o.icon) >> 1)); pen += iw; }
  if (label) text(ctx, label, pen, mid - (capH(font) >> 1), { font, color: o.disabled ? C.grey : ink, shadow: o.disabled ? null : shade });
  if (o.sub) text(ctx, o.sub, x + (w >> 1), y + h - 14 + sink, { font: 'small', align: 'center', color: ink });
  if (o.disabled) { ctx.fillStyle = 'rgba(232,220,192,0.5)'; ctx.fillRect(x + 1, y + 1, w - 2, h - 2); }
  if (o.dot) reddot(ctx, x + w - 5, y - 1);
  if (!onTap) return;
  const extra = Math.min(3, Math.max(0, Math.ceil((27 - h) / 2)));   // träffytan minst ca 44 punkter hög
  ui.hit(x, y - extra, w, h + 2 * extra, () => { if (!o.disabled) onTap(); else { play('fel'); o.onDisabled?.(); } }, { sound: o.disabled ? false : (o.sound || 'click') });
}
// rund ikonknapp (24 px), med röd prick eller siffra
export function roundButton(ctx, x, y, name, onTap, o = {}) {
  x = Math.round(x); y = Math.round(y);
  const R = 24, down = T.isHeld(x, y, R, R);
  if (!draw(ctx, down ? 'btn_round_down' : 'btn_round', x, y)) box(ctx, x, y, R, R, C.cream, C.ink);
  icon(ctx, name, x + 4, y + (down ? 5 : 3));
  if (o.dot) reddot(ctx, x + R - 6, y);
  if (o.badge != null) {
    const s = String(o.badge), bw = Math.max(11, tw(s, 'small') + 6), bx = x + R - bw + 3, byy = y + R - 9;
    ctx.fillStyle = C.ink; ctx.fillRect(bx, byy, bw, 9);
    ctx.fillStyle = o.badgeColor || C.red2; ctx.fillRect(bx + 1, byy + 1, bw - 2, 7);
    text(ctx, s, bx + bw / 2, byy + 2, { font: 'small', align: 'center', color: C.paper });
  }
  if (onTap) ui.hit(x - 2, y - 2, R + 4, R + 4, onTap, { sound: o.sound });
}
// stentavla med träskylt, gyllene initial och stängknapp; ger den inre rutan att rita i
export function panel(ctx, x, y, w, h, title, onClose, kind = 'panel_stone') {
  x = Math.round(x); y = Math.round(y);
  nine(ctx, kind, x, y, w, h, (c, X, Y, W, H) => box(c, X, Y, W, H, kind === 'panel_parch' ? C.cream : C.stone3, C.ink));
  ui.block(x, y, w, h);
  if (title) plaque(ctx, x, y, w, title);
  if (onClose) roundButton(ctx, x + w - 19, y - 9, 'close', onClose, { sound: 'close' });
  const top = title ? y + 20 : y + 9;
  return { x: x + 9, y: top, w: w - 18, h: y + h - top - 9 };
}
// skylten: den gyllene initialen sticker upp ur träet och resten av ordet står bredvid
function plaque(ctx, x, y, w, title) {
  const ini = spr('initial'), iw = ini ? ini.w : 18, rest = title.slice(1);
  const pw = Math.min(w - 34, tw(rest, 'big') + iw + 18), px = x + ((w - pw) >> 1);
  nine(ctx, 'panel_wood', px, y - 10, pw, 24, (c, X, Y, W, H) => box(c, X, Y, W, H, '#956a40', C.warm));
  const ix = px + 6, iy = y - 13;
  if (ini) draw(ctx, 'initial', ix, iy); else box(ctx, ix, iy, iw, iw, C.ink, C.gold);
  text(ctx, title[0], ix + (iw >> 1) + 1, iy + ((iw - capH('big')) >> 1), { font: 'big', align: 'center', color: C.gold2, shadow: C.gold3 });
  text(ctx, rest, ix + iw + 2, y - 4, { font: 'big', color: C.paper, shadow: C.warm });
}
// mätare: tråget och fyllningen har samma kant (samma ruta, bredden skalad)
export function bar(ctx, x, y, w, v, h = 10, gold = false) {
  x = Math.round(x); y = Math.round(y);
  nine(ctx, 'bar_bg', x, y, w, h, (c, X, Y, W, H) => box(c, X, Y, W, H, C.cream2, C.ink));
  const fw = Math.round(w * Math.min(1, Math.max(0, v)));
  if (fw < 8) return;
  nine(ctx, gold ? 'bar_fill_gold' : 'bar_fill', x, y, fw, h, (c, X, Y, W, H) => { c.fillStyle = gold ? C.gold2 : C.cream; c.fillRect(X, Y + 1, W, H - 2); });
}
export function stars(ctx, x, y, n, big = false) {
  const step = big ? 25 : 17, base = big ? 'star_big' : 'star';
  [0, 1, 2].forEach((i) => icon(ctx, i < n ? base : base + '_empty', x + i * step, y));
}
export const dim = (ctx, a = 0.5) => { ctx.fillStyle = `rgba(29,28,40,${a})`; ctx.fillRect(0, -40, ui.W, ui.H + 80); };   // lite utanför: rutan kan vara förskjuten medan den studsar in
export const fmtTime = (s) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
