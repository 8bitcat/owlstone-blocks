// Startskärmen (klostret på kullen, rummets procent, Spela, Kloster, Dagens, Butik) och filmen när ett rum blir klart
// (rummet byggs färdigt, ljusen tänds, ugglorna flyttar in och nästa rum syns som en skiss).
import { ui, C, text, tw, nine, button, roundButton, bar, icon, para, fit, wrap } from './ui.js';
import { spr, draw, drawFoot, animFrame } from './assets.js';
import { play, music } from './sound.js';
import { t } from './i18n.js';
import { save, persist, dayNo, dailyDone } from './state.js';
import { ROOMS, curRoom, roomPct, roomFrac, roomsDone, allDone, drawSky, drawHill, drawMeadow, drawAbbey, abbeySize, roomRect, curOwl, STONES, upkeepFrac } from './abbey.js';
import { giftReady, streakNow, gv } from './gavor.js';
import { questsWaiting } from './quests.js';
import { owns, mortarMult } from './kop.js';
import { ROOM_DONE } from './texts.js';
import { V } from './vanner.js';
import { step as coachStep } from './coach.js';
import { festNow, festDaysLeft, festDoneToday, festSeen, drawSnowfall } from './vinter.js';

const coachDone = () => (save.tut.start | 0) >= 2;

export function makeStart(G) {
  let time = 0;
  music('meny');
  const sc = {
    draw(c, dt) {
      time += dt;
      const W = ui.W, H = ui.H, top = ui.safeT, bot = H - ui.safeB;
      drawSky(c, W, H, time);
      // klostret på kullen
      const [aw, ah] = abbeySize();
      const btnH = 30 + 6 + 26 + 8, gHi = top + 70 + ah, gLo = bot - btnH - 58, ground = Math.round(gLo > gHi ? gHi + (gLo - gHi) * 0.55 : gLo);   // höga skärmar: klostret längre ned, ängen fyller resten
      const ax = Math.round((W - aw) / 2), ay = ground - ah;
      const hillBottom = drawHill(c, W, ground);
      drawMeadow(c, W, hillBottom, H);
      drawAbbey(c, ax, ay, time);
      // nuvarande rum: en liten guldpil som gungar ovanför
      if (!allDone()) { const [rx, ry, rw] = roomRect(curRoom()); const bob = Math.round(Math.sin(time * 3) * 2); if (!draw(c, 'arrow_d', ax + rx + (rw >> 1) - 4, ay + ry - 12 + bob)) { c.fillStyle = C.gold2; c.fillRect(ax + rx + (rw >> 1) - 1, ay + ry - 9 + bob, 3, 5); c.fillRect(ax + rx + (rw >> 1) - 3, ay + ry - 5 + bob, 7, 2); } }
      // Abbot Hoo och lärlingen på kullen
      const hy = ground + 34;
      if (spr('owl_hoo')) drawFoot(c, 'owl_hoo', 28, hy, animFrame('owl_hoo', 'idle', time));
      const o = curOwl(); if (spr('owl_' + o.id)) drawFoot(c, 'owl_' + o.id, W - 26, hy, animFrame('owl_' + o.id, 'idle', time + 0.7), true);
      // Vinterljus i klostret: lyktor på kullen och snöfall (händelsen syns bara under sina datum)
      const fest = festNow();
      if (fest) {
        for (const lx of [Math.round(W / 2) - 26, Math.round(W / 2) + 26]) {   // lyktorna lyser upp stigen
          c.globalAlpha = 0.35 + 0.08 * Math.sin(time * 5 + lx); draw(c, 'fx_glow', lx - 12, ground - 8); c.globalAlpha = 1;
          drawFoot(c, 'lantern_post', lx, ground + 30, animFrame('lantern_post', 'lit', time + lx));
        }
        drawSnowfall(c, W, H, time);
        if (!sc.seen) { sc.seen = 1; if (save.tut.done && coachDone() && save.sessions > (save.tut.coachS || 0) && !G.menus.open && festSeen()) setTimeout(() => { if (!G.menus.open) G.menus.show('fest'); }, 600); }
      }
      // ---------- överst: serien, gåvan, vänner, inställningar ----------
      const ty = top + 4, n = giftReady() ? streakNow() : gv.streak;
      roundButton(c, 6, ty, 'gift', () => G.menus.show('gift'), { dot: giftReady(), badge: n > 0 ? n : null, badgeColor: C.red2 });
      if (fest) roundButton(c, 34, ty, 'lantern_on', () => G.menus.show('fest'), { dot: !festDoneToday() });
      roundButton(c, W - 30, ty, 'gear', () => G.menus.show('settings'));
      roundButton(c, W - 58, ty, 'friends', () => G.menus.show('friends'), { dot: (V.lista || []).some((f) => f.inne) });
      roundButton(c, W - 86, ty, 'trophy', () => G.menus.show('gc'));   // Game Center: topplistor och prestationer
      // ---------- rummets skylt ----------
      const py = ty + 30, pw = Math.min(W - 16, 190), px = Math.round((W - pw) / 2);
      nine(c, 'panel_stone', px, py, pw, 36, (cc, X, Y, W2, H2) => { cc.fillStyle = C.stone3; cc.fillRect(X, Y, W2, H2); });
      if (allDone()) {
        text(c, t('Klostret är helt!'), W / 2, py + 6, { font: 'med', align: 'center', color: C.ink });
        bar(c, px + 10, py + 19, pw - 20, upkeepFrac(), 9, true);
      } else {
        const i = curRoom(), pc = roomPct(i);
        text(c, fit(t(ROOMS[i].name).toUpperCase(), pw - 60, 'med'), px + 10, py + 6, { color: C.ink });
        text(c, pc + '%', px + pw - 10, py + 6, { align: 'right', color: C.ink });
        bar(c, px + 10, py + 19, pw - 20, roomFrac(i), 9, roomFrac(i) > 0.85);
        if (mortarMult() > 1) text(c, t('Dubbelt murbruk'), W / 2, py + 40, { font: 'small', align: 'center', color: C.gold2, outline: C.ink2 });
        else if (i < 11) text(c, t('Sedan: {0}', t(ROOMS[i + 1].name)), W / 2, py + 40, { font: 'small', align: 'center', color: C.cream, outline: C.ink2 });
      }
      // ---------- loggan i himlen, om den får plats mellan skylten och klostret ----------
      const lg = spr('logo');
      if (lg) { const room = ay - (py + 50); if (room >= lg.h - 6) draw(c, 'logo', Math.round((W - lg.w) / 2), py + 50 + Math.max(0, Math.floor((room - lg.h) * 0.45))); }
      // ---------- knapparna ----------
      const by = bot - btnH;
      // erbjudandet (Lärlingspaket i 72 timmar) som en vimpel ovanför Spela
      // Vinterljus i klostret: vimpeln med nedräkningen ovanför Spela (erbjudandet hamnar ovanför den)
      let ry = by - 22;
      if (fest) {
        const n = festDaysLeft(), s = n <= 1 ? t('Vinterljus · sista dagen') : t('Vinterljus · {0} dagar kvar', n), w = tw(s) + 34, x = (W - w) >> 1, y = ry;
        nine(c, 'ribbon', x, y, w, 18, (cc, X, Y, W2, H2) => { cc.fillStyle = C.red; cc.fillRect(X, Y, W2, H2); });
        icon(c, festDoneToday() ? 'snowflake' : 'lantern_on', x + 4, y + 1); text(c, s, x + 22, y + 5, { color: C.paper, shadow: C.red2 });
        if (!festDoneToday()) { c.fillStyle = Math.floor(time * 3) % 2 ? C.gold2 : C.paper; c.fillRect(x + w - 7, y + 3, 3, 3); }
        ui.hit(x, y, w, 18, () => G.menus.show('fest'));
        ry -= 21;
      }
      const off = save.offers.larling, left = off ? off + 72 * 3600e3 - Date.now() : 0;
      if (left > 0 && !save.offers.larlingKopt) {
        const s = t('Lärlingspaket · {0} h kvar', Math.ceil(left / 3600e3)), w = tw(s) + 34, x = (W - w) >> 1, y = ry;
        nine(c, 'ribbon', x, y, w, 18, (cc, X, Y, W2, H2) => { cc.fillStyle = C.red; cc.fillRect(X, Y, W2, H2); });
        icon(c, 'gift', x + 4, y + 1); text(c, s, x + 22, y + 5, { color: C.paper, shadow: C.red2 });
        ui.hit(x, y, w, 18, () => G.menus.show('offer', 'larling'));
      }
      const resume = !!save.cur;
      button(c, 14, by, W - 28, 30, resume ? t('Fortsätt') : t('Spela'), () => G.goto('play', {}), { color: 'gold', icon: 'play', font: 'big' });
      const bw = Math.floor((W - 28 - 8) / 3), y2 = by + 36;
      button(c, 14, y2, bw, 26, t('Kloster'), () => G.menus.show('abbey'), { color: 'stone', icon: 'abbey', font: 'med' });
      const dd = dailyDone();
      button(c, 18 + bw, y2, bw, 26, t('Dagens'), () => G.menus.show('daily'), { color: 'moss', icon: 'calendar', font: 'med', dot: !dd || questsWaiting() });
      button(c, 22 + 2 * bw, y2, bw, 26, t('Butik'), () => G.menus.show('shop'), { color: 'parch', icon: 'shop', font: 'med' });
      // ---------- genomgången efter första omgången: Kloster och Dagens på riktiga tryck (grundregel 1c) ----------
      if (save.tut.done && save.rounds >= 1 && !coachDone() && !G.menus.open) {
        const k = save.tut.start | 0, finish = () => { save.tut.start = 2; save.tut.coachS = save.sessions; persist(); };
        if (k === 0) coachStep(c, time, [14, y2, bw, 26], t('Murbruket bygger klostret rum för rum. Tryck på Kloster så ser du rummen.'), () => { save.tut.start = 1; persist(); G.st8Once('guide_kloster'); G.menus.show('abbey'); }, finish);
        else coachStep(c, time, [18 + bw, y2, bw, 26], t('Varje dag finns ett nytt pussel. Tryck på Dagens.'), () => { finish(); G.st8Once('guide_dagens'); G.menus.show('daily'); }, finish);
      }
    },
  };
  return sc;
}

// Filmen när ett rum blir klart: ~6 s, ett tryck hoppar fram. arg = rummets index
export function makeFilm(G, i) {
  let time = 0, step = 0;
  const room = ROOMS[i], id = room.id, full = spr('room_' + id), ruin = spr('room_' + id + '_ruin');
  const owls = Array.from({ length: 4 }, (_, k) => ({ side: k % 2 ? 1 : -1, dy: -20 + k * 12, d: 1.6 + k * 0.35 }));
  music(null); play('bell');
  const say = t(ROOM_DONE[id] || '');
  const unlock = STONES.find((s) => s.need === i + 1);
  const done = () => { save.film = Math.max(save.film || 0, i + 1); persist(); G.afterFilm(i, unlock); };
  return {
    done,   // Fortsätt (provet anropar den direkt)
    draw(c, dt) {
      time += dt;
      const W = ui.W, H = ui.H, top = ui.safeT;
      // himlen går från kväll till natt, och rummet lyser upp
      drawSky(c, W, H, time, time > 3.2);
      if (time > 2.6 && time < 3.8) { c.fillStyle = `rgba(23,28,51,${Math.min(1, (time - 2.6) / 0.6) * (1 - Math.max(0, (time - 3.2) / 0.6))})`; c.fillRect(0, 0, W, H); }
      const sc = full && full.w * 2 <= W - 8 ? 2 : 1;
      // rummet, texten och Fortsätt står som en grupp mitt på skärmen (apprapporten 19 dec, u4: förut fyllde filmen bara översta tredjedelen)
      const rw = (full?.w || 60) * sc, rh = (full?.h || 60) * sc, rx = Math.round((W - rw) / 2);
      const lines = wrap(say, W - 70, 'med'), textH = 36 + lines.length * 10 + (unlock ? 30 : 4) + 40;
      const lo = top + 40, hi = H - ui.safeB - 12, ry = Math.round(lo + Math.max(0, (hi - lo - rh - textH) * 0.5));
      drawMeadow(c, W, drawHill(c, W, ry + rh), H);   // rummet står på kullen
      const fr = Math.min(1, time / 2.4);
      if (full) {
        const img = (s, f = 0) => c.drawImage(s.img, f * s.w, 0, s.w, s.h, rx, ry, rw, rh);
        if (fr < 1 && ruin) img(ruin);
        const hh = Math.round(rh * fr);
        c.save(); c.beginPath(); c.rect(rx, ry + rh - hh, rw, hh); c.clip(); img(full, time > 3 ? animFrame('room_' + id, 'lit', time) : 0); c.restore();
        if (fr < 1) { c.fillStyle = '#956a40'; c.fillRect(rx, ry + rh - hh - 1, rw, 2); }
      } else { c.fillStyle = fr < 1 ? C.stone4 : C.stone3; c.fillRect(rx, ry, rw, rh); }
      if (time > 3 && step === 0) { step = 1; play('candle'); }
      if (time > 3) { c.globalAlpha = 0.25 + 0.1 * Math.sin(time * 3); if (!draw(c, 'fx_glow', rx + rw / 2 - 12, ry + rh / 2 - 12)) { c.fillStyle = '#ffe7a3'; c.fillRect(rx, ry, rw, rh); } c.globalAlpha = 1; }
      // ugglorna flyttar in
      for (const o of owls) {
        const e = time - o.d; if (e < 0) continue;
        const k = Math.min(1, e / 1.2), sx = o.side < 0 ? -20 : W + 20, tx = rx + rw / 2 + o.side * (10 + Math.abs(o.dy) * 0.6), ty = ry + rh * 0.35 + o.dy;
        const x = sx + (tx - sx) * k, y = ty - Math.sin(k * Math.PI) * 30;
        if (k < 1) { if (!draw(c, 'owl_fly', x - 10, y - 8, Math.floor(e * 10), o.side > 0)) { c.fillStyle = '#8c6743'; c.fillRect(x - 3, y - 2, 6, 4); } }
        else if (spr('owl_fly')) draw(c, 'owl_fly', x - 10, y - 8, 0, o.side > 0);
        if (k >= 1 && !o.hoo) { o.hoo = 1; play(Math.random() < 0.5 ? 'hoo' : 'screech'); }
      }
      if (time > 4 && step === 1) { step = 2; play('room'); }
      // texten
      if (time > 3.4) {
        const y = ry + rh + 14;
        text(c, t('{0} är klart!', t(room.name)), W / 2, y, { font: 'big', align: 'center', color: C.gold2, outline: C.ink2 });
        if (spr('owl_hoo')) drawFoot(c, 'owl_hoo', 26, y + 22 + lines.length * 10 + 10, animFrame('owl_hoo', 'talk', time));
        lines.forEach((l, k) => text(c, l, 50, y + 22 + k * 10, { color: C.cream, outline: C.ink2 }));
        if (unlock) text(c, t('Ny stensort: {0}', t(unlock.name)), W / 2, y + 30 + lines.length * 10 + 16, { align: 'center', color: C.gold2, outline: C.ink2 });
      }
      ui.hit(0, 0, W, H, () => { if (time < 5) time = 5; });
      if (time > 5) button(c, 40, Math.min(H - ui.safeB - 40, ry + rh + textH - 30), W - 80, 26, t('Fortsätt'), done, { color: 'gold', font: 'med' });
    },
  };
}
