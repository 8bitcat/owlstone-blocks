// Spelet: 8×8-ramen, hyllan med tre block (fyra fack med Stenhuggarens verktyg), dra-släpp, hela rader och kolumner,
// kombos, murbruket som flyger upp till rummets mätare, mejseln och byt-block, Abbot Hoo på ramens hörn, och
// Dagens pussel (samma bräda och samma block för alla; rensa de guldådrade stenarna med så få block som möjligt).
import { ui, C, text, tw, nine, button, roundButton, bar, icon, para, wrap, lineH, fit } from './ui.js';
import { spr, draw, drawFoot, animFrame } from './assets.js';
import { play, music } from './sound.js';
import { t } from './i18n.js';
import { save, persist, dayNo } from './state.js';
import * as B from './blocks.js';
import { ROOMS, curRoom, roomPct, roomFrac, roomsDone, allDone, curStone, curOwl, upkeepFrac, upkeepCount, drawSky, drawHill, drawMeadow } from './abbey.js';
import { hasHold, mortarMult, owns } from './kop.js';
import { SAY, TUTORIAL } from './texts.js';
import { dim } from './coach.js';
import { questEvent } from './quests.js';
import { gcMove, gcRound, gcDaily } from './prestationer.js';
import { festNow, festDayNo, recordFest, FEST_SEED, drawSnowfall } from './vinter.js';

const SMALL = 8, FRAME = 12;
// rutorna i ramen: 24 px-stenarna (apprapporten 19 dec, u1: ca 40 pt på iPhone), 16 px om skärmen är för smal
let CELL = 24, BIG = '_l';
const pickSay = (k) => { const a = SAY[k]; return a[Math.floor(Math.random() * a.length)]; };

export function makePlay(G, opts = {}) {
  // Vinterpusslet (Vinterljus i klostret) = Dagens pussel med egna frön och isstenar i stället för guldådror
  const fest = opts.mode === 'vinter', daily = opts.mode === 'daily' || fest, again = { mode: fest ? 'vinter' : 'daily' };
  const stone = curStone(), stoneId = stone.id;
  const r = B.rng(daily ? 1 : (Date.now() ^ (Math.random() * 1e9)) >>> 0);
  // ---------- läget ----------
  let S;
  const D = daily ? B.makeDaily(fest ? FEST_SEED + festDayNo() : opts.day ?? dayNo()) : null;
  const fresh = () => ({ board: B.empty(), tray: [], hold: null, next: null, score: 0, combo: 0, since: 9, placed: 0, lines: 0, rescued: false, big: 0, multi: 0, k: 0, used: 0, seed: 0, tut: 0, bestAtStart: save.best });
  if (daily) { S = fresh(); S.board = D.board.slice(); }
  else if (save.cur && !opts.fresh) { S = { ...fresh(), ...save.cur }; S.board = save.cur.board.slice(); }
  else {
    S = fresh();
    if (!save.tut.done) {   // första omgången: en nästan hel rad och block som passar, så att första raden kommer direkt
      for (let x = 0; x < 8; x++) if (x !== 3 && x !== 4) S.board[7 * 8 + x] = 1 + (x % 4);
      S.board[6 * 8 + 0] = 2; S.board[6 * 8 + 7] = 3;
      S.tray = ['i2', 'o2', 'c3a']; S.tut = 1;
    }
  }
  if (S.seed) r.set(S.seed);
  const hold = !daily && hasHold();
  const shape = (id) => (id ? B.SHAPE[id] : null);
  // animationerna från apprapporten 19 dec: a2 blocket glider tillbaka, a3 landningen, a4 nya block glider in,
  // a5 ramen grånar innan omgången är slut, a6 rekordet mitt i omgången
  let back = null, land = null, trayIn = null, greyT = null, stuckAt = 0, recordT = -9;
  function refill() {
    trayIn = null;   // sätts till klockan vid nästa bildruta
    if (daily) {
      let set = D.seq.slice(S.k, S.k + 3).map((s) => s.id); S.k += 3;
      if (fest && set.length < 3) set = B.deal(S.board, r).map((s) => s.id);   // vinterpusslet: blocken tar aldrig slut, bara platsen
      S.tray = set; return;
    }
    let set = S.next ? S.next.map(shape) : B.deal(S.board, r);
    if (!set.some((s) => B.fits(S.board, s))) set = [set[0], ...B.deal(S.board, r).slice(1)];
    if (!set.some((s) => B.fits(S.board, s))) set = B.deal(S.board, r);
    S.tray = set.map((s) => s.id);
    S.next = hold ? B.deal(S.board, r).map((s) => s.id) : null;
  }
  if (!S.tray.length || S.tray.every((x) => !x)) refill();
  if (hold && !S.next) S.next = B.deal(S.board, r).map((s) => s.id);
  const startMortar = save.mortar, startDone = roomsDone();
  function store() { if (daily || over) return; S.seed = r.state(); save.cur = { ...S, board: S.board.slice() }; persist(); }

  // ---------- effekter och tillstånd för ritningen ----------
  let time = 0, drag = null, fx = [], pops = [], blobs = [], shake = 0, mode = null, over = false, banner = null;
  let hoo = { anim: 'idle', t0: 0, say: null, sayT: 0, queue: [] }, apprentice = { anim: 'idle', t0: 0 };
  let tightSaid = false, meterBlink = -9, roomFlash = 0, hint = null;
  // dagens pussel: misslyckade försök i dag. Efter två erbjuds en ledtråd (apprapporten 19 dec, m11)
  const tries = () => (daily && !fest && save.dtry?.day === D.day ? save.dtry.n : 0);
  const addTry = () => { if (!daily || fest) return; save.dtry = { day: D.day, n: tries() + 1 }; persist(); };
  function showHint() {
    const used = S.tray.reduce((a, x, j) => a | (x ? 0 : 1 << j), 0);
    hint = B.hintMove(S.board, D.seq, S.used, used);
    if (!hint) say(t('Hmm, härifrån går det inte. Börja om och försök igen.'), 'think', 3.5);
    else G.st8Once('dagens_ledtrad');
  }
  store();
  // en sparad omgång där inget får plats (appen stängdes i räddningsrutan): fråga igen
  setTimeout(() => { if (!over && !anyFits()) stuck(); }, 400);
  const say = (s, face = 'talk', dur = 3.2) => { hoo.say = t(s); hoo.sayT = time + dur; hoo.anim = face; hoo.t0 = time; play('hoo'); };
  if (S.tut === 1) { hoo.queue = TUTORIAL.slice(); const f = hoo.queue.shift(); say(f.s, f.face || 'talk', 99); }
  else if (fest) say('Rensa alla isstenar! Då tänds en lykta och du får dagens vintergåva.', 'think', 4);
  else if (daily) say('Rensa alla guldådrade stenar med så få block som möjligt!', 'think', 4);
  else if (Math.random() < 0.6) say(pickSay('start'), 'talk', 3);
  music(Math.random() < 0.5 ? 'spel' : 'spel2');

  // ---------- layouten (räknas om varje bildruta) ----------
  let L = {};
  function layout() {
    const W = ui.W, top = ui.safeT, bot = ui.H - ui.safeB;
    if (W >= 8 * 24 + 2 * FRAME && bot - top >= 26 + 40 + 8 * 24 + 2 * FRAME + 8 + 76 + 30) { CELL = 24; BIG = '_l'; } else { CELL = 16; BIG = ''; }
    const bw = 8 * CELL + 2 * FRAME, need = 26 + 40 + bw + 8 + 76 + 30;
    const free = Math.max(0, bot - top - need);
    const y0 = top + 2 + Math.floor(free * 0.38);
    L.hudY = top + 2; L.bx = Math.round((W - bw) / 2); L.by = y0 + 26 + 40 + Math.floor(free * 0.12);
    L.ix = L.bx + FRAME; L.iy = L.by + FRAME; L.bw = bw;
    L.ty = L.by + bw + 8 + Math.floor(free * 0.15); L.th = 74;
    const lockW = hold ? 0 : 28, n = 3 + (hold ? 1 : 0);
    const tx0 = 4, tw0 = W - 8 - (daily ? 0 : lockW);
    L.slots = Array.from({ length: n }, (_, i) => ({ x: Math.round(tx0 + i * tw0 / n), y: L.ty, w: Math.round(tw0 / n) - 2, h: L.th, hold: hold && i === 3 }));
    L.lock = !hold && !daily ? { x: W - 8 - lockW, y: L.ty + 6, w: lockW - 2, h: L.th - 12 } : null;
    L.py = L.ty + L.th + 6;
    // blockens rutstorlek på hyllan: 12 px-stenarna, eller 8 px om facken är för smala. Aldrig nedskalade.
    L.tc = (L.slots[0].w - 4) / 5 >= 12 - (hold ? 2 : 0) && (L.th - 14) / 5 >= 12 ? 12 : SMALL;
  }

  // ---------- att lägga ett block ----------
  const trayShape = (i) => shape(i === 3 ? S.hold : S.tray[i]);
  function anyFits() {
    const list = [...S.tray.filter(Boolean), ...(S.hold ? [S.hold] : [])].map(shape);
    return list.some((s) => B.fits(S.board, s));
  }
  function addScore(pts, cx, cy) {
    S.score += pts;
    const before = roomsDone(), gain = pts * (daily ? 1 : mortarMult());
    save.mortar += gain;
    if (roomsDone() > before) roomDone(before);
    if (S.score > save.best && S.bestAtStart > 0 && !S.recordSaid) {   // nytt rekord mitt i omgången: glitter vid poängen och Hoo hoar (a6)
      S.recordSaid = true; recordT = time; say(pickSay('record'), 'cheer', 2.6); play('record');
      hoo.anim = 'hoot'; hoo.t0 = time; apprentice = { anim: 'cheer', t0: time };
      if (!banner || time - banner.t0 > 1) banner = { s: t('Nytt rekord!'), t0: time, gold: true };
    }
    pops.push({ s: '+' + pts, x: cx, y: cy, t0: time });
  }
  function roomDone(i) {
    roomFlash = time; play('bell'); play('room', { delay: 0.3 });
    banner = { s: t('{0} är klart!', t(ROOMS[i].name)), t0: time, gold: true };
    G.st8Once('rum_' + ROOMS[i].id);
  }
  function placeAt(slot, gx, gy) {
    const s = trayShape(slot);
    const tint = s.tint;
    const res = B.place(S.board, s, gx, gy, 1 + tint);
    if (slot === 3) S.hold = null; else S.tray[slot] = null;
    S.placed++; S.used++; hint = null;
    land = { at: new Set(s.cells.map(([cx, cy]) => (gy + cy) * 8 + gx + cx)), t: time, dust: s.cells.filter(([cx, cy]) => !s.cells.some(([ax, ay]) => ax === cx && ay === cy + 1)).map(([cx, cy]) => [L.ix + (gx + cx) * CELL, L.iy + (gy + cy + 1) * CELL]) };
    if (s.n >= 5) S.big++;
    play('land');
    const cx = L.ix + (gx + s.w / 2) * CELL, cy = L.iy + (gy + s.h / 2) * CELL;
    shake = 0.08;
    if (res.lines) {
      S.combo = S.since <= 2 ? S.combo + 1 : 1; S.since = 0;
      S.lines += res.lines; if (res.lines >= 2) S.multi++;
      play(res.lines >= 2 || S.combo >= 2 ? 'combo' : 'clear');
      // varje sten smulas sönder, med lite fördröjning utåt från blocket
      for (const c of res.cleared) {
        const x = c.i % 8, y = (c.i / 8) | 0, d = Math.abs(x - (gx + s.w / 2)) + Math.abs(y - (gy + s.h / 2));
        fx.push({ x: L.ix + x * CELL, y: L.iy + y * CELL, v: c.v, t0: time + d * 0.025 });
        if (Math.random() < 0.5) blobs.push({ x: L.ix + x * CELL + 8, y: L.iy + y * CELL + 8, t0: time + 0.25 + d * 0.03 + Math.random() * 0.2 });
      }
      if (res.lines >= 2 || S.combo >= 2) { banner = { s: S.combo >= 2 ? t('Kombo ×{0}!', S.combo) : t('{0} rader!', res.lines), t0: time }; hoo.anim = 'hoot'; hoo.t0 = time; apprentice = { anim: 'cheer', t0: time }; if (!hoo.say || Math.random() < 0.5) say(pickSay('combo'), 'cheer', 2.4); }
      else if (Math.random() < 0.18 && !hoo.say) say(pickSay('clear'), 'talk', 2.2);
      shake = 0.18 + 0.06 * res.lines;
      if (!save.sent.forsta_rad) G.st8Once('forsta_rad');
    } else S.since++;
    addScore(B.scoreFor(s.n, res.lines, res.lines ? S.combo : 0), cx, cy);
    questEvent({ lines: res.lines, multi: res.lines >= 2 ? 1 : 0, combo: res.lines ? S.combo : 0, placed: 1, big: s.n >= 5 ? 1 : 0 });
    if (!daily) gcMove({ lines: res.lines, combo: res.lines ? S.combo : 0 });   // Game Center: första raden, kombo, tre på en gång
    // genomgången: nästa pratbubbla när första raden är rensad
    if (S.tut === 1 && res.lines) { S.tut = 2; save.tut.done = 1; save.tut.mortar = 1; persist(); G.st8Once('intro_klar'); meterBlink = time; const f = hoo.queue.shift(); if (f) say(f.s, f.face || 'think', 5.5); }
    else if (res.lines && !daily && !save.tut.mortar) {   // första murbruket för den som hoppade över genomgången (apprapporten 19 dec, m4)
      save.tut.mortar = 1; persist(); meterBlink = time;
      say(t('Murbruket bygger {0}. Mätaren överst visar hur långt du kommit.', t(ROOMS[curRoom()].name).toLowerCase()), 'think', 5.5);
    }
    else if (S.tut === 1) say(t('Släpp blocket där det lyser, så blir raden hel.'), 'talk', 99);   // lade någon annanstans: samma uppgift igen
    if (daily && res.gold && !S.board.includes(B.GOLD)) return dailyWin();
    if (S.tray.every((x) => !x)) refill();
    // trångt: Abbot Hoo funderar
    if (!tightSaid && B.filled(S.board) > 44) { tightSaid = true; if (!hoo.say) say(pickSay('tight'), 'think', 2.6); }
    if (!anyFits() || (daily && !fest && S.k > B.DAILY_MAX && S.tray.every((x) => !x))) stuck();
    store();
  }
  function stuck(now = false) {
    if (!now) { if (greyT == null) { greyT = time; stuckAt = time + 0.7; } return; }   // a5: ramen grånar rad för rad först (0,6 s)
    if (daily) { over = true; play('over'); addTry(); G.menus.show('dailyfail', { used: S.used, par: D.par, fest, retry: () => G.goto('play', again) }); return; }
    if (!S.rescued) { G.menus.show('rescue', { chisel: () => { S.rescued = true; greyT = null; startChisel(true); }, swap: () => { S.rescued = true; greyT = null; doSwap(true); }, end: () => finish() }); return; }
    finish();
  }
  function finish() {
    if (over) return; over = true;
    play('over');
    const record = S.score > save.best;
    const prevBest = save.best;
    save.best = Math.max(save.best, S.score); save.rounds++; save.lines += S.lines; save.placed += S.placed; save.cur = null;
    persist();
    questEvent({ rounds: 1, score: S.score });
    gcRound();   // Game Center: bästa omgång, rader totalt, rum och poängprestationer
    if (save.rounds === 1) G.st8('forsta_vinst');
    if (save.rounds === 3) G.st8Once('omgang_3');
    // underhållet efter klocktornet: var 3000:e murbruk ger en kista med två mejslar och två byt-block
    const ub = upkeepCount(startMortar), ua = upkeepCount();
    if (ua > ub) { save.chisel += 2 * (ua - ub); save.swap += 2 * (ua - ub); persist(); G.menus.reward({ icon: 'chest', title: t('En kista från underhållet'), text: t('{0} mejslar och {0} byt-block.', 2 * (ua - ub)) }); }
    G.afterRound({ record: record && prevBest > 0 });
    G.menus.show('over', { score: S.score, record: record && prevBest > 0, best: save.best, mortar: save.mortar - startMortar, startMortar, lines: S.lines, roomsBefore: startDone });
  }
  function dailyWin() {
    over = true;
    if (fest) { const used = S.used; G.onFest({ used, par: D.par, stars: B.dailyStars(used, D.par), res: recordFest(festDayNo()) }); return; }
    const used = S.used, stars = B.dailyStars(used, D.par), day = D.day, prev = save.daily[day];
    if (!prev || used < prev.used) save.daily[day] = { used, stars, score: S.score };
    save.mortar += 150;   // klar dagens: extra murbruk till klostret
    persist();
    questEvent({ daily: 1 });
    gcDaily(used, stars);   // Game Center: dagens topplista (färst block) och pusselprestationerna
    G.onDaily({ used, stars, par: D.par, day, first: !prev, score: S.score, board: D.board });
  }

  // ---------- mejseln och byt-block ----------
  function startChisel(rescue = false) {
    if (save.chisel <= 0) { G.menus.show('shop', 'larling'); return; }
    mode = { k: 'chisel', rescue };
    say('Tryck på en sten: mejseln rensar en ruta på 3×3.', 'think', 3);
  }
  function useChisel(gx, gy) {
    const out = B.chisel(S.board, gx, gy);
    if (!out.length) { play('fel'); return; }
    save.chisel--; mode = null; play('chisel');
    for (const c of out) fx.push({ x: L.ix + (c.i % 8) * CELL, y: L.iy + ((c.i / 8) | 0) * CELL, v: c.v, t0: time + Math.random() * 0.1 });
    shake = 0.15; G.st8Once('mejsel');
    if (!anyFits()) stuck(); else store();
    persist();
  }
  function doSwap(rescue = false) {
    if (save.swap <= 0) { G.menus.show('shop', 'larling'); return; }
    save.swap--; play('swap'); G.st8Once('byt');
    S.tray = B.dealFitting(S.board, r).map((s) => s.id);
    if (!anyFits()) stuck(); else store();
    persist();
  }

  // ---------- ritning ----------
  function drawStone(c, x, y, v, small = false) {
    // ramen: 24 px-stenarna (_l), hyllan: 12 px (_m) eller 8 px (_s). Alla ritade i sin egen storlek, inget skalas.
    const sz = small ? L.tc : CELL, suf = small ? (sz >= 12 ? '_m' : '_s') : BIG;
    const nm = (v === B.GOLD ? (fest ? 'stone_ice' : 'stone_gold') : 'stone_' + stoneId) + suf, fr = v === B.GOLD ? Math.floor(time * 2 + x * 0.1) % 2 : (v - 1) % 4;
    if (draw(c, nm, x, y, fr)) return;
    if (v === B.GOLD) { c.fillStyle = C.gold; c.fillRect(x, y, sz, sz); return; }
    const tints = ['#b4bdca', '#8f9bad', '#a99872', '#515e72'];
    c.fillStyle = '#2f3542'; c.fillRect(x, y, sz, sz); c.fillStyle = tints[(v - 1) % 4]; c.fillRect(x + 1, y + 1, sz - 2, sz - 2);
    c.fillStyle = 'rgba(255,255,255,0.25)'; c.fillRect(x + 1, y + 1, sz - 2, 1);
  }
  function drawShape(c, s, x, y, small = false, alpha = 1) {
    if (!s) return;
    c.globalAlpha = alpha;
    for (const [cx, cy] of s.cells) drawStone(c, x + cx * (small ? L.tc : CELL), y + cy * (small ? L.tc : CELL), 1 + s.tint, small);
    c.globalAlpha = 1;
  }
  // var hamnar blocket som dras? → { gx, gy, ok }
  function dropTarget() {
    if (!drag) return null;
    const s = drag.s, px = drag.x - (s.w * CELL) / 2, py = drag.y - s.h * CELL - 22;
    const gx = Math.round((px - L.ix) / CELL), gy = Math.round((py - L.iy) / CELL);
    return { gx, gy, px, py, ok: B.canPlace(S.board, s, gx, gy) };
  }

  const P = {
    get spec() { return fest ? { fest: D.day } : daily ? { daily: D.day } : {}; },
    get S() { return S; },
    get D() { return D; },
    daily,
    fest,
    restart() { if (daily) G.goto('play', again); else { save.cur = null; persist(); G.goto('play', { fresh: true }); } },
    endNow() { if (!daily) finish(); },
    draw(c, dt) {
      time += dt; layout();
      if (trayIn === null) trayIn = time;
      if (stuckAt && time >= stuckAt && !G.menus.open) { stuckAt = 0; stuck(true); }
      const W = ui.W;
      // bakgrund: kvällshimmel bakom ett mörkt stenvalv
      drawSky(c, W, ui.H, time);
      drawMeadow(c, W, drawHill(c, W, L.py + 34), ui.H);   // kullen under hjälpmedlen
      c.fillStyle = 'rgba(29,28,40,0.38)'; c.fillRect(0, 0, W, ui.H);   // dämpat så att ramen och blocken syns
      const winter = festNow();
      if (winter) drawSnowfall(c, W, ui.H, time, 0.6);   // Vinterljus: snöfall bakom ramen
      // ---------- HUD ----------
      const hy = L.hudY;
      roundButton(c, 6, hy, 'pause', () => G.menus.show('pause'), {});
      if (daily) {
        text(c, fest ? t('Vinterpusslet') : t('Dagens pussel'), W / 2, hy + 1, { font: 'big', align: 'center', color: fest ? C.paper : C.gold2, shadow: C.ink2 });
        const gl = S.board.filter((v) => v === B.GOLD).length;
        const sub = fest ? t('{0} block', S.used) : t('{0} block · mästaren klarade det på {1}', S.used, D.par), subF = tw(sub, 'med') <= W - 84 ? 'med' : 'small';   // smala skärmar och långa språk: den mindre stilen
        if (subF === 'med' || tw(sub, 'small') <= W - 84) text(c, sub, W / 2, hy + 15, { font: subF, align: 'center', color: C.cream2 });
        else wrap(sub, W - 84, 'small').slice(0, 2).forEach((l, j) => text(c, fit(l, W - 84, 'small'), W / 2, hy + 13 + j * 7, { font: 'small', align: 'center', color: C.cream2 }));
        icon(c, fest ? 'snowflake' : 'star', W - 40, hy + 2); text(c, String(gl), W - 21, hy + 6, { color: fest ? C.paper : C.gold2 });
      } else {
        text(c, String(S.score), W / 2, hy + 1, { font: 'big', align: 'center', color: C.gold2, shadow: C.ink2 });
        if (time - recordT < 1.4) {   // a6: guldglitter runt poängen när rekordet slås
          const sp = spr('fx_spark'), e = time - recordT;
          for (let k = 0; k < 6; k++) { const a = k * 1.047 + e * 2, rr = 14 + e * 8, x = Math.round(W / 2 + Math.cos(a) * rr * 1.4), y = Math.round(hy + 6 + Math.sin(a) * rr * 0.6); if (sp) draw(c, 'fx_spark', x - (sp.w >> 1), y - (sp.h >> 1), Math.floor(e * 12 + k) % sp.frames); else { c.fillStyle = C.gold2; c.fillRect(x, y, 2, 2); } }
        }
        icon(c, 'trophy', W - 54, hy); text(c, String(Math.max(save.best, S.score)), W - 36, hy + 4, { font: 'small', color: C.cream2 });
        // rummets mätare
        const i = curRoom(), done = allDone();
        const label = done ? t('Klostret är helt') : `${t(ROOMS[i].name).toUpperCase()} ${roomPct(i)}%`;
        const bw0 = 96, bx0 = Math.round((W - bw0) / 2);
        bar(c, bx0, hy + 15, bw0, done ? upkeepFrac() : roomFrac(i), 8, !done && roomFrac(i) > 0.85);
        if (time - meterBlink < 4 && Math.floor((time - meterBlink) * 4) % 2 === 0) { c.strokeStyle = C.gold2; c.lineWidth = 1; c.strokeRect(bx0 - 1.5, hy + 13.5, bw0 + 3, 11); }   // mätaren blinkar när murbruket förklaras (m4)
        if (time - roomFlash < 1.2) { c.fillStyle = `rgba(255,231,163,${0.6 * (1 - (time - roomFlash) / 1.2)})`; c.fillRect(bx0, hy + 15, bw0, 8); }
        text(c, fit(label, 120, 'small'), W / 2, hy + 25, { font: 'small', align: 'center', color: C.cream2 });
        if (mortarMult() > 1) text(c, '×2', bx0 + bw0 + 4, hy + 16, { font: 'small', color: C.gold2 });
      }
      // ---------- ramen ----------
      const sh = shake > 0 ? Math.round((Math.random() - 0.5) * 2) : 0; shake = Math.max(0, shake - dt);
      c.save(); c.translate(sh, 0);
      nine(c, 'frame_' + stoneId, L.bx, L.by, L.bw, L.bw, (cc, X, Y, W2, H2) => { cc.fillStyle = '#50341f'; cc.fillRect(X, Y, W2, H2); cc.fillStyle = '#956a40'; cc.fillRect(X + 3, Y + 3, W2 - 6, H2 - 6); });
      if (winter) snowOnFrame(c);
      const tgt = drag ? dropTarget() : null;
      const clr = tgt?.ok ? B.wouldClear(S.board, drag.s, tgt.gx, tgt.gy) : null;
      const glowRow = new Set(clr?.rows || []), glowCol = new Set(clr?.cols || []);
      for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
        const v = S.board[y * 8 + x], X = L.ix + x * CELL, Y = L.iy + y * CELL;
        if (!draw(c, 'cell' + BIG, X, Y, curStoneIx())) { c.fillStyle = (x + y) % 2 ? '#3b4556' : '#353e4e'; c.fillRect(X, Y, CELL, CELL); }
        if (v) drawStone(c, X, Y - (land && time - land.t < 0.07 && land.at.has(y * 8 + x) ? 1 : 0), v);   // a3: 1 px studs
        if (v && greyT != null && y < (time - greyT) / 0.6 * 8) { c.fillStyle = 'rgba(70,68,80,0.6)'; c.fillRect(X, Y, CELL, CELL); }   // a5
        if (glowRow.has(y) || glowCol.has(x)) glow(c, X, Y, 0.45 + Math.sin(time * 10) * 0.2);
      }
      // ledtråden: mästarens nästa drag lyser (rutorna i ramen och blocket på hyllan)
      if (hint && !drag) {
        const hs = trayShape(hint[0]), a = 0.4 + Math.sin(time * 6) * 0.25;
        if (hs) { for (const [cx, cy] of hs.cells) glow(c, L.ix + (hint[1] + cx) * CELL, L.iy + (hint[2] + cy) * CELL, a); const sl = L.slots[hint[0]]; c.globalAlpha = 1; c.strokeStyle = Math.floor(time * 4) % 2 ? C.gold2 : C.paper; c.lineWidth = 1; c.strokeRect(sl.x + 0.5, sl.y + 0.5, sl.w - 1, sl.h - 13); }
      }
      // genomgången: luckan lyser
      if (S.tut === 1 && !drag) for (const x of [3, 4]) glow(c, L.ix + x * CELL, L.iy + 7 * CELL, 0.35 + Math.sin(time * 5) * 0.25);
      if (S.tut === 1 && !drag && S.tray[0]) { const sl = L.slots[0], bob = Math.round(Math.sin(time * 5) * 2); if (!draw(c, 'arrow_d', sl.x + (sl.w >> 1) - 8, sl.y - 18 + bob)) { c.fillStyle = C.gold2; c.fillRect(sl.x + (sl.w >> 1) - 2, sl.y - 14 + bob, 4, 6); } }   // pilen pekar på blocket att dra
      // skuggan där blocket hamnar
      if (tgt?.ok) { for (const [cx, cy] of drag.s.cells) glow(c, L.ix + (tgt.gx + cx) * CELL, L.iy + (tgt.gy + cy) * CELL, 0.55); drawShape(c, drag.s, L.ix + tgt.gx * CELL, L.iy + tgt.gy * CELL, false, 0.45); }
      // mejselläget: rutan på 3×3 under fingret
      if (mode?.k === 'chisel') { c.strokeStyle = C.gold2; c.lineWidth = 1; c.strokeRect(L.ix + 0.5, L.iy + 0.5, 8 * CELL - 1, 8 * CELL - 1); if (mode.hx !== undefined) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const xx = mode.hx + dx, yy = mode.hy + dy; if (xx >= 0 && yy >= 0 && xx < 8 && yy < 8) glow(c, L.ix + xx * CELL, L.iy + yy * CELL, 0.5); } }
      // stenar som smulas sönder
      fx = fx.filter((f) => {
        const e = time - f.t0; if (e < 0) { drawStone(c, f.x, f.y, f.v); glow(c, f.x, f.y, 0.6); return true; }
        const s = spr('fx_dust'), fr = Math.floor(e * 14);
        if (s) { if (fr >= s.frames) return false; draw(c, 'fx_dust', f.x + ((CELL - s.w) >> 1), f.y + ((CELL - s.h) >> 1), fr); return true; }
        if (e > 0.4) return false; c.globalAlpha = 1 - e / 0.4; drawStone(c, f.x, f.y + e * 20, f.v); c.globalAlpha = 1; return true;
      });
      // a3: stoft som yr ut åt sidorna under stenarna som landat (hela pixlar, 0,3 s)
      if (land && time - land.t < 0.3) {
        const e = time - land.t, k = e / 0.3, d = Math.round(2 + k * 6);
        c.fillStyle = `rgba(232,220,192,${(0.9 * (1 - k)).toFixed(2)})`;
        for (const [x, y] of land.dust) { c.fillRect(x - d, y - 2 - Math.round(k * 3), 2, 2); c.fillRect(x + CELL - 2 + d, y - 2 - Math.round(k * 3), 2, 2); c.fillRect(x + (CELL >> 1) - 1, y - Math.round(k * 2), 1, 1); }
      }
      c.restore();
      // Abbot Hoo sitter på ramens vänstra hörn
      drawHoo(c, L.bx + 18, L.by + 6);
      // ---------- hyllan ----------
      if (!draw(c, 'shelf', -100, -100)) { /* bara för att se om den finns */ }
      nine(c, 'panel_dark', 4, L.ty - 4, W - 8, L.th - 6, (cc, X, Y, W2, H2) => { cc.fillStyle = 'rgba(29,28,40,0.8)'; cc.fillRect(X, Y, W2, H2); });   // mörk botten så att blocken syns mot himlen
      nine(c, 'shelf', 4, L.ty + L.th - 14, W - 8, 16, (cc, X, Y, W2, H2) => { cc.fillStyle = '#704b2d'; cc.fillRect(X, Y, W2, H2); cc.fillStyle = '#956a40'; cc.fillRect(X, Y, W2, 3); });
      L.slots.forEach((sl, i) => {
        if (sl.hold) { nine(c, 'slot', sl.x + 4, sl.y + 2, sl.w - 8, sl.h - 14, (cc, X, Y, W2, H2) => { cc.fillStyle = 'rgba(29,28,40,0.5)'; cc.fillRect(X, Y, W2, H2); }); }
        const s = trayShape(i);
        if (!s || (drag && drag.slot === i)) return;
        const ok = B.fits(S.board, s), sw = s.w * L.tc, shh = s.h * L.tc, hx = Math.round(sl.x + (sl.w - sw) / 2), hy2 = Math.round(sl.y + (sl.h - 12 - shh) / 2);
        if (back && back.slot === i && time - back.t < 0.2) {   // a2: skakar till där det släpptes och glider sedan tillbaka till facket
          const e = time - back.t;
          if (e < 0.08) drawShape(c, s, Math.round(back.x) + (Math.floor(e * 75) % 2 ? 2 : -2), Math.round(back.y), false, 0.9);
          else { const k = (e - 0.08) / 0.12, q = 1 - (1 - k) * (1 - k); drawShape(c, s, Math.round(back.x + (hx - back.x) * q), Math.round(back.y + (hy2 - back.y) * q), false, 0.9); }
          return;
        }
        const ie = time - trayIn - i * 0.07, ox = !sl.hold && ie < 0.18 ? Math.round(Math.pow(1 - Math.max(0, ie) / 0.18, 2) * (ui.W - sl.x + 4)) : 0;   // a4: nya block glider in från höger, ett i taget
        drawShape(c, s, hx + ox, hy2, true, ok ? 1 : 0.35);
      });
      if (hold) {   // Stenhuggarens verktyg: fjärde facket är till för att lägga undan ett block (apprapporten 19 dec, u5)
        const sl = L.slots[3];
        const ld = t('Lägg undan'), lw = tw(ld, 'small');
        text(c, ld, Math.max(2 + lw / 2, Math.min(sl.x + sl.w / 2, ui.W - 2 - lw / 2)), sl.y - 7, { font: 'small', align: 'center', color: C.cream2 });
      }
      if (L.lock) {   // låst fjärde fack → butiken med verktyget markerat
        const k = L.lock;
        nine(c, 'slot', k.x, k.y, k.w, k.h - 8, (cc, X, Y, W2, H2) => { cc.fillStyle = 'rgba(29,28,40,0.5)'; cc.fillRect(X, Y, W2, H2); });
        const iy = k.y + ((k.h - 8) >> 1) - 14;
        icon(c, 'lock', k.x + (k.w >> 1) - 8, iy);
        wrap(t('Fjärde facket'), k.w - 2, 'small').slice(0, 3).forEach((l, j) => text(c, fit(l, k.w - 2, 'small'), k.x + (k.w >> 1), iy + 19 + j * 7, { font: 'small', align: 'center', color: C.cream2 }));
        ui.hit(k.x, k.y, k.w, k.h, () => G.menus.show('shop', 'verktyg'));
      }
      // ---------- hjälpmedlen ----------
      if (!daily) {
        const by = L.py;
        button(c, 8, by, 62, 22, String(save.chisel), () => (mode?.k === 'chisel' ? (mode = null) : startChisel()), { color: mode?.k === 'chisel' ? 'gold' : 'stone', icon: 'chisel', font: 'med' });
        button(c, 74, by, 62, 22, String(save.swap), () => doSwap(), { color: 'stone', icon: 'swap', font: 'med' });
        const nx = hold && S.next?.[0] ? shape(S.next[0]) : null;
        if (nx) {   // nästa block för sig, bredvid hjälpmedlen: 4 px-rutor ritade direkt, ingen skalning
          const nxX = 142, lw = tw(t('Nästa'), 'small');
          text(c, t('Nästa'), nxX, by + 8, { font: 'small', color: C.cream, outline: C.ink2 });
          const ox = nxX + lw + 4, oy = by + 11 - nx.h * 2;
          for (const [cx, cy] of nx.cells) { c.fillStyle = C.ink2; c.fillRect(ox + cx * 4 - 1, oy + cy * 4 - 1, 5, 5); }
          for (const [cx, cy] of nx.cells) { c.fillStyle = C.stone3; c.fillRect(ox + cx * 4, oy + cy * 4, 3, 3); }
        }
        const o = curOwl(), on = 'owl_' + o.id, os = spr(on);
        const oa = apprentice.anim === 'cheer' && time - apprentice.t0 < 1.2 ? 'cheer' : 'idle';
        if (os) drawFoot(c, on, W - 22, by + 24, animFrame(on, oa, time - (oa === 'cheer' ? apprentice.t0 : 0)), true);
      } else {
        button(c, 8, L.py, 90, 22, t('Börja om'), () => { if (S.used) addTry(); G.goto('play', again); }, { color: 'stone', icon: 'restore', font: 'med' });
        if (!fest && tries() >= 2) button(c, 102, L.py, 90, 22, t('Ledtråd'), showHint, { color: hint ? 'gold' : 'moss', icon: 'scroll', font: 'med', dot: !hint });
      }
      // ---------- det som dras ----------
      if (drag) { const tg = dropTarget(); drawShape(c, drag.s, Math.round(tg.px), Math.round(tg.py), false, 1); }
      // murbruk som flyger upp till mätaren
      blobs = blobs.filter((b) => {
        const e = time - b.t0; if (e < 0) return true;
        const k = Math.min(1, e / 0.6), tx = W / 2, ty = L.hudY + 18;
        const x = b.x + (tx - b.x) * k, y = b.y + (ty - b.y) * k - Math.sin(k * Math.PI) * 30;
        if (!draw(c, 'fx_mortar', x - 4, y - 4, Math.floor(e * 10))) { c.fillStyle = C.cream2; c.fillRect(x - 2, y - 2, 4, 4); }
        if (k >= 1) { if (Math.random() < 0.3) play('mortar'); return false; }
        return true;
      });
      // poängen som stiger
      pops = pops.filter((p) => { const e = time - p.t0; if (e > 0.9) return false; text(c, p.s, p.x, p.y - e * 26, { align: 'center', color: C.gold2, outline: C.ink2 }); return true; });
      if (banner) {
        const e = time - banner.t0; if (e > 1.8) banner = null;
        else { const y = L.by + 48 - Math.min(1, e * 4) * 8, w = tw(banner.s, 'big') + 30, x = (W - w) >> 1;
          nine(c, 'ribbon', x, y, w, 20, (cc, X, Y, W2, H2) => { cc.fillStyle = C.red; cc.fillRect(X, Y, W2, H2); });
          text(c, banner.s, W / 2, y + 4, { font: 'big', align: 'center', color: banner.gold ? C.gold2 : C.paper, shadow: C.red2 });
          if (!draw(c, 'fx_spark', x - 6, y + 4, Math.floor(e * 8))) { /* ingen gnista */ } }
      }
      // genomgången: allt utom blocket och rutorna där det ska ligga tonas ned
      if (S.tut === 1 && !drag && S.tray[0]) { const sl = L.slots[0]; dim(c, [[sl.x, sl.y, sl.w, sl.h], [L.ix + 3 * CELL, L.iy + 7 * CELL, 2 * CELL, CELL], [L.bx, 0, ui.W - L.bx, L.by]], 0.45); }
      // pratbubblan
      if (hoo.say) {
        if (time > hoo.sayT) { hoo.say = null; hoo.anim = 'idle'; if (S.tut === 2 && hoo.queue.length) { const f = hoo.queue.shift(); say(f.s, f.face || 'talk', 4); } }
        else {
          const bx = L.bx + 40, bw = W - bx - 6, lines = wrap(hoo.say, bw - 14, 'small'), bh = lines.length * 8 + 10, by = L.by - bh - 2;
          nine(c, 'bubble', bx, by, bw, bh, (cc, X, Y, W2, H2) => { cc.fillStyle = C.paper; cc.fillRect(X, Y, W2, H2); });
          draw(c, 'bubble_tail', bx - 5, by + bh - 9);
          lines.forEach((l, k) => text(c, l, bx + 7, by + 6 + k * 8, { font: 'small', color: C.ink }));
          if (S.tut === 1) ui.hit(bx, by, bw, bh, () => {});   // pratbubblan i genomgången tar inte tryck från ramen
          if (S.tut === 1) button(c, bx + bw - 62, by - 16, 62, 14, t('Hoppa över'), () => { S.tut = 0; save.tut.done = 1; persist(); hoo.queue = []; hoo.say = null; G.st8Once('intro_hoppad'); }, { color: 'stone', font: 'small' });
        }
      }
    },
    pointerDown(x, y) {
      if (over) return;
      if (mode?.k === 'chisel') {
        const gx = Math.floor((x - L.ix) / CELL), gy = Math.floor((y - L.iy) / CELL);
        if (gx >= 0 && gy >= 0 && gx < 8 && gy < 8) { mode.hx = gx; mode.hy = gy; mode.down = true; }
        return;
      }
      for (let i = 0; i < L.slots.length; i++) {
        const sl = L.slots[i];
        if (x >= sl.x && x < sl.x + sl.w && y >= sl.y - 10 && y < sl.y + sl.h + 6) {
          const s = trayShape(i); if (!s) return;
          drag = { slot: i, s, x, y, sx: x, sy: y }; play('lift'); return;
        }
      }
    },
    pointerMove(x, y) {
      if (mode?.k === 'chisel' && mode.down) { const gx = Math.floor((x - L.ix) / CELL), gy = Math.floor((y - L.iy) / CELL); if (gx >= 0 && gy >= 0 && gx < 8 && gy < 8) { mode.hx = gx; mode.hy = gy; } return; }
      if (drag) { drag.x = x; drag.y = y; }
    },
    pointerUp(x, y) {
      if (mode?.k === 'chisel' && mode.down) { mode.down = false; if (mode.hx !== undefined) useChisel(mode.hx, mode.hy); return; }
      if (!drag) return;
      const d = drag, tg = dropTarget(); drag = null;
      if (x === undefined) return;
      if (tg.ok) { placeAt(d.slot, tg.gx, tg.gy); return; }
      // till fjärde facket (lägg undan)
      if (hold && d.slot !== 3 && !S.hold) { const sl = L.slots[3]; if (x >= sl.x - 6 && x < sl.x + sl.w + 6 && y >= sl.y - 30 && y < sl.y + sl.h + 10) { S.hold = S.tray[d.slot]; S.tray[d.slot] = null; play('land'); if (S.tray.every((v) => !v)) refill(); if (!anyFits()) stuck(); store(); return; } }
      if (Math.abs(x - d.sx) + Math.abs(y - d.sy) > 10) { play('fel'); back = { slot: d.slot, x: tg.px, y: tg.py, t: time }; }
    },
  };
  function glow(c, x, y, a) {
    const s = spr('slot_glow' + BIG);
    c.globalAlpha = Math.max(0, Math.min(1, a));
    if (s) draw(c, 'slot_glow' + BIG, x, y); else { c.fillStyle = '#f7d57f'; c.fillRect(x, y, CELL, CELL); }
    c.globalAlpha = 1;
  }
  // Vinterljus: en snödriva med istappar längs ramens överkant (ändarna rundade)
  function snowOnFrame(c) {
    const t0 = spr('frame_snow'), e = spr('frame_snow_end'); if (!t0) return;
    const y = L.by - 4, x0 = L.bx + 2, w = L.bw - 4;
    c.save(); c.beginPath(); c.rect(x0, y, w, t0.h); c.clip();
    for (let x = x0 + (e ? e.w : 0) - 2; x < x0 + w; x += t0.w) draw(c, 'frame_snow', x, y);
    c.restore();
    if (e) { draw(c, 'frame_snow_end', x0, y); draw(c, 'frame_snow_end', x0 + w - e.w, y, 0, true); }
  }
  function curStoneIx() { return ['granit', 'sandsten', 'marmor', 'skiffer', 'mossgranit'].indexOf(stoneId); }
  function drawHoo(c, x, y) {
    const s = spr('owl_hoo');
    let anim = hoo.anim;
    if (anim !== 'idle' && !hoo.say && time - hoo.t0 > 1.4) anim = hoo.anim = 'idle';
    if (hoo.say && anim === 'idle') anim = 'talk';
    if (s) { drawFoot(c, 'owl_hoo', x, y, animFrame('owl_hoo', anim, time - (anim === 'idle' || anim === 'talk' ? 0 : hoo.t0), anim === 'cheer' || anim === 'hoot')); return; }
    c.fillStyle = '#8c6743'; c.fillRect(x - 10, y - 26, 20, 24); c.fillStyle = '#f7d57f'; c.fillRect(x - 7, y - 20, 5, 5); c.fillRect(x + 2, y - 20, 5, 5);
  }
  window.__ob.play = { hint: () => hint, stuck: () => stuck(), S, D, placeAt: (i, gx, gy) => placeAt(i, gx, gy), anyFits, finish: () => finish(), layout: () => L, tray: () => S.tray.slice(),
    // skärmbilderna: håll block i i luften så att det landar på (gx, gy)
    dragTo: (i, gx, gy) => { const s = trayShape(i); drag = { slot: i, s, sx: 0, sy: 0, x: L.ix + gx * CELL + (s.w * CELL) / 2, y: L.iy + gy * CELL + s.h * CELL + 22 }; },
    say: (s, face) => say(s, face, 99) };
  return P;
}
