// Rutorna som ligger ovanpå scenerna: paus, slutrutan, räddningen, butiken, erbjudandena, dagens gåva, Dagens pussel
// och uppdragen, klostret (rum, stenar, ugglor), vänner, inställningar, fler spel, frågan om notiser och
// belöningsrutan. Allt ritat i klostrets eget formspråk: stentavlor med gyllene initialer, pergament och trä (ui.js).
import { ui, C, text, tw, nine, button, roundButton, panel, bar, dim, para, paraH, wrap, icon, fit } from './ui.js';
import { draw, drawFoot, animFrame, spr } from './assets.js';
import { play, isMuted, setMuted, isMusicOff, setMusicOff } from './sound.js';
import { t, LANG, LANGS, langName, setLang } from './i18n.js';
import { save, persist, resetSave, dayNo, dailyDone } from './state.js';
import { PRODUCTS, ORDER, owns, mortarMult } from './kop.js';
import { buy, restore, priceText, canBuy } from './shop.js';
import { CARDS, MILESTONES, gv, giftReady, streakNow, claim, freezes, nextMilestone } from './gavor.js';
import { askOnce, declineAsk, notisOn, setNotis, notisAvailable } from './notify.js';
import { V, nameText, addFriend, removeFriend, loadFriends, hello } from './vanner.js';
import { MORE, moreUrl } from './more.js';
import { APP_STORE_ID, VERSION, WEB } from './config.js';
import { GUIDE } from './texts.js';
import { ROOMS, roomsDone, curRoom, roomPct, roomFrac, allDone, STONES, stoneOpen, OWLS, owlOpen, curStone, curOwl, upkeepFrac } from './abbey.js';
import { todays, questDef, claimQuest } from './quests.js';
import { gcShow, gcState } from './gamecenter.js';
import { PREST, TOPPLISTOR, prestDone, prestCount } from './prestationer.js';
import { festNow, festDaysLeft, festDoneToday, festLit, festOwl, festGift, FEST_GOAL } from './vinter.js';

const openUrl = (u) => { try { window.open(u, '_blank'); } catch { /* ok */ } };
const rewardText = (r) => [r.chisel ? t('{0} mejsel', r.chisel) : '', r.swap ? t('{0} byt-block', r.swap) : '', r.mortar ? t('{0} murbruk', r.mortar) : ''].filter(Boolean).join(' · ');

export function makeMenus(G) {
  let closing = null;   // rutan som just stängts tonas ut på 0,12 s (apprapporten 19 dec, a1)
  let cur = null, arg = null, t0 = 0, time = 0, msg = null, busy = false, tab = 0, step = 0;
  const queue = [];
  const M = {
    get open() { return cur; },
    get arg() { return arg; },   // provet
    show(name, a = null) {
      if (cur && name === 'reward') { queue.push(a); return; }
      if (cur === 'reward' && arg) queue.unshift(arg);   // en belöningsruta som täcks av en annan ruta visas efteråt
      cur = name; arg = a; t0 = time; msg = null;
      if (name !== 'over') play('open');
      if (name === 'friends') refreshFriends();
      if (name === 'shop') { G.st8Once?.('butik_oppnad'); try { window.stats8?.butik?.(typeof a === 'string' ? 'butik_' + a : G.scene?.spec ? 'spel' : 'start'); } catch { /* ingen statistik */ } }
      if (name === 'offer') { try { window.stats8?.butik?.('erbjudande_' + a); } catch { /* ingen statistik */ } }
      if (name === 'abbey') tab = typeof a === 'number' ? a : 0;
      if (name === 'guide') { step = 0; G.st8Once?.('guide_oppnad'); }
      if (name === 'fest') G.st8Once?.('event_start');
    },
    hide() { const was = cur; if (was && DRAW[was]) closing = { name: was, arg, t: time }; cur = null; arg = null; if (queue.length) M.show('reward', queue.shift()); else G.onMenuClosed?.(was); },
    reward(r) { if (cur) queue.push(r); else M.show('reward', r); },
    draw(c, dt) {
      time += dt;
      if (closing && (cur || time - closing.t > 0.12)) closing = null;
      if (closing) {   // tonas ut och sjunker 6 px, utan tryckytor
        const k = 1 - (time - closing.t) / 0.12, keep = arg;
        arg = closing.arg; ui.ghost = true; c.save(); c.globalAlpha = Math.max(0, k); c.translate(0, Math.round((1 - k) * 6));
        try { DRAW[closing.name](c); } finally { c.restore(); ui.ghost = false; arg = keep; }
      }
      if (cur && DRAW[cur]) {
        ui.block();
        const e = time - t0;
        if (e < 0.16 && cur !== 'over') {   // växer in med en liten studs: +10 px → 2 px för högt → på plats (hela pixlar)
          const p = e / 0.16, dy = Math.round(p < 0.7 ? 10 - 12 * (p / 0.7) : -2 + 2 * ((p - 0.7) / 0.3));
          c.save(); c.globalAlpha = Math.min(1, 0.35 + e / 0.08); c.translate(0, dy);
          try { DRAW[cur](c); } finally { c.restore(); }
        } else DRAW[cur](c);
      }
    },
  };
  const close = () => { play('close'); M.hide(); };
  const center = (w, h) => [Math.round((ui.W - w) / 2), Math.round(ui.safeT + (ui.H - ui.safeT - ui.safeB - h) / 2)];
  const PW = () => Math.min(ui.W - 18, 216);   // krysset sticker ut 7 px till höger om rutan: 9 px marginal (apprapporten 19 dec, u6)
  const say = (s) => { msg = { s, t: time }; };
  let armed = null;
  // kistans innehåll som bilder (apprapporten 19 dec, p4): de fem stensorterna i 12 px och tre ugglor, i sin egen storlek
  const KISTA_H = 30;
  function kistaBild(c, x, y, w, center = true) {
    const st = STONES.map((s) => 'stone_' + s.id + '_m').filter((n) => spr(n));
    const ow = ['owl_mastare', 'owl_sno', 'owl_horn'].filter((n) => spr(n)).slice(0, Math.max(0, Math.floor((w - st.length * 14 - 4) / 24)));   // så många ugglor som får plats
    const tot = st.length * 14 - 2 + (ow.length ? 6 + ow.length * 24 : 0);
    let xx = Math.round(center ? x + (w - tot) / 2 : x);
    for (const n of st) { draw(c, n, xx, y + 14, 0); xx += 14; }
    xx += 6;
    for (const n of ow) { draw(c, n, xx, y, 0); xx += 24; }
  }
  const msgLine = (c, x, y, w) => { if (msg && time - msg.t < 4) para(c, msg.s, x, y, w, { align: 'center', color: C.red2, font: 'med' }); };
  const doBuy = async (k) => {
    if (busy) return; busy = true; const r = await buy(k); busy = false;
    if (r === 'ok') { play('buy'); G.onBought(k); return true; }
    if (r === 'web') say(t('Köpen finns i iPhone-appen.')); else if (r === 'pending') say(t('Köpet väntar på godkännande.')); else if (r === 'error') say(t('Köpet gick inte igenom. Försök igen.'));
    return false;
  };
  const doRestore = async () => { const r = await restore(); say(r === 'web' ? t('Köpen finns i iPhone-appen.') : r === 'error' ? t('Det gick inte att nå App Store.') : r > 0 ? t('Dina köp är tillbaka!') : t('Inga köp att återställa.')); if (r > 0) G.onBought(null); };

  // ---------- vänner ----------
  let fr = { loading: false, err: false, code: '', adding: false };
  async function refreshFriends() { fr.loading = true; fr.err = false; await hello(); const r = await loadFriends(dayNo()); fr.loading = false; fr.err = !r.ok; }

  // uppdragen (Dagens och slutrutan) → höjden
  function questList(c, x, y, w) {
    const list = todays();
    list.forEach((q, k) => {
      const d = questDef(q), yy = y + k * 24;
      nine(c, 'panel_parch', x, yy, w, 22, (cc, X, Y, W2, H2) => { cc.fillStyle = C.cream; cc.fillRect(X, Y, W2, H2); });
      icon(c, q.got ? 'check' : 'scroll', x + 3, yy + 3);
      if (q.done && !q.got) {   // klart uppdrag: hela raden är knappen «Ta emot» (apprapporten 19 dec, m7)
        const lead = t('Ta emot') + ' · ';
        button(c, x, yy, w, 22, lead + fit(t(d.s, d.n), w - 34 - tw(lead), 'med'), () => { const r = claimQuest(q); if (r) { play('gift'); say(rewardText(r)); G.st8Once?.('uppdrag_klart'); } }, { color: 'gold', icon: 'gift', font: 'med', dot: true });
        return;
      }
      text(c, fit(t(d.s, d.n), w - 28, 'med'), x + 22, yy + 3, { font: 'med', color: C.ink });
      bar(c, x + 22, yy + 13, w - 62, q.p / d.n, 6);
      text(c, q.got ? t('Klart') : `${q.p}/${d.n}`, x + w - 6, yy + 12, { font: 'small', align: 'right', color: q.got ? C.moss3 : C.ink });
    });
    return list.length * 24;
  }
  const streakLine = (c, x, y, w) => {
    const n = giftReady() ? streakNow() : gv.streak, nm = nextMilestone(n);
    icon(c, 'streak', x, y - 4);
    const s = n === 1 ? t('1 dag i rad') : t('{0} dagar i rad', n);
    text(c, fit(s + (nm ? ' · ' + t('ny uggla om {0}', nm.n - n) : ''), w - 20, 'med'), x + 18, y - 1, { font: 'med', color: C.ink });
  };

  const DRAW = {
    pause(c) {
      dim(c);
      const daily = G.scene?.daily, w = 156, h = daily ? 124 : 150, [x, y] = center(w, h), p = panel(c, x, y, w, h, t('Paus'), close);
      let i = 0; const b = (label, f, o = {}) => { button(c, p.x + 4, p.y + 4 + i * 26, p.w - 8, 22, label, f, { font: 'med', ...o }); i++; };
      b(t('Fortsätt'), close, { color: 'gold' });
      b(t('Börja om'), () => { M.hide(); G.scene.restart?.(); }, { color: 'stone', icon: 'restore' });
      b(t('Inställningar'), () => M.show('settings'), { color: 'parch', icon: 'gear' });
      if (!daily) b(t('Avsluta omgången'), () => { M.hide(); G.scene.endNow?.(); }, { color: 'slate', icon: 'home' });
      else b(t('Till klostret'), () => { M.hide(); G.goto('start'); }, { color: 'slate', icon: 'home' });
    },

    rescue(c) {
      dim(c, 0.55);
      const a = arg, w = PW(), none = save.chisel <= 0 && save.swap <= 0, h = none ? 150 : 132, [x, y] = center(w, h), p = panel(c, x, y, w, h, t('Fullt!'), null);
      para(c, t('Inget block får plats. Använd ett hjälpmedel en gång och fortsätt bygga?'), p.x, p.y, p.w, { align: 'center', color: C.ink });
      const bw = (p.w - 6) >> 1, by = p.y + 34;
      button(c, p.x, by, bw, 26, t('Mejsel ({0})', save.chisel), () => { M.hide(); a.chisel(); }, { color: 'gold', icon: 'chisel', font: 'med', disabled: save.chisel <= 0 });
      button(c, p.x + bw + 6, by, bw, 26, t('Byt ({0})', save.swap), () => { M.hide(); a.swap(); }, { color: 'gold', icon: 'swap', font: 'med', disabled: save.swap <= 0 });
      let yy = by + 32;
      if (none) { button(c, p.x, yy, p.w, 22, t('Lärlingspaket'), () => M.show('offer', 'larling'), { color: 'moss', icon: 'gift', font: 'med' }); yy += 26; }
      button(c, p.x + 20, yy, p.w - 40, 22, t('Avsluta omgången'), () => { M.hide(); a.end(); }, { color: 'slate', font: 'med' });
    },

    over(c) {
      const r = arg, el = time - t0, w = PW();
      if (r.qhint == null) { r.qhint = !save.tut.quests; if (r.qhint) { save.tut.quests = 1; persist(); } }   // första gången: en rad om vad uppdragen ger (m7)
      const h = 238 + (r.qhint ? 12 : 0), [x, y0] = center(w, h), y = y0 + Math.round(Math.max(0, 1 - el * 4) * 30);
      dim(c, Math.min(0.5, el));
      const p = panel(c, x, y, w, h, t('Omgången är slut'), null);
      text(c, String(Math.round(r.score * Math.min(1, el * 1.6))), x + w / 2, p.y + 2, { font: 'big', align: 'center', color: C.ink });
      if (r.record) { const s = t('Nytt rekord!'), rw = tw(s) + 26; nine(c, 'ribbon', x + (w - rw) / 2, p.y + 17, rw, 15, (cc, X, Y, W2, H2) => { cc.fillStyle = C.red; cc.fillRect(X, Y, W2, H2); }); text(c, s, x + w / 2, p.y + 21, { align: 'center', color: C.paper }); if (!r.rs && el > 0.5) { r.rs = 1; play('record'); } }
      else text(c, t('Rekord: {0}', r.best), x + w / 2, p.y + 20, { font: 'med', align: 'center', color: C.stone4 });
      // murbruket fylls på i rummets mätare
      let yy = p.y + 38;
      const k = Math.min(1, Math.max(0, (el - 0.4) / 1.4)), m = r.startMortar + r.mortar * k;
      if (allDone(m)) { text(c, t('Underhåll av klostret'), p.x, yy - 1, { font: 'med', color: C.ink }); bar(c, p.x, yy + 9, p.w, upkeepFrac(m), 9, true); }
      else { const i = curRoom(m); text(c, `${t(ROOMS[i].name)} ${roomPct(i, m)}%`, p.x, yy - 1, { font: 'med', color: C.ink }); text(c, '+' + r.mortar + (mortarMult() > 1 ? ' (×2)' : ''), p.x + p.w, yy - 1, { font: 'med', align: 'right', color: C.moss3 }); bar(c, p.x, yy + 9, p.w, roomFrac(i, m), 9, roomFrac(i, m) > 0.85); if (!draw(c, 'mortar', p.x + p.w - 14, yy + 6)) { /* ok */ } }
      if (k > 0 && k < 1 && Math.floor(el * 8) !== r.mt) { r.mt = Math.floor(el * 8); play('mortar'); }
      yy += 26;
      // uppdragen och serien («innan du stänger»)
      text(c, t('Dagens uppdrag'), p.x, yy - 1, { font: 'med', color: C.stone4 }); yy += 10;
      if (r.qhint) { text(c, fit(t('Klara uppdragen för mejslar och byt-block.'), p.w, 'small'), p.x, yy, { font: 'small', color: C.moss3 }); yy += 12; }
      yy += questList(c, p.x, yy, p.w) + 4;
      streakLine(c, p.x + 2, yy + 4, p.w); yy += 16;
      msgLine(c, p.x, yy - 2, p.w);
      const bw = (p.w - 6) >> 1, by = y + h - 36;
      button(c, p.x, by, bw, 26, t('Klostret'), () => { M.hide(); G.goto('start'); }, { color: 'stone', icon: 'abbey', font: 'med' });
      button(c, p.x + bw + 6, by, bw, 26, t('Spela igen'), () => { M.hide(); G.goto('play', { fresh: true }); }, { color: 'gold', icon: 'play', font: 'med' });
    },

    shop(c) {
      dim(c);
      const w = PW(), RH = (k) => Math.max(48, 22 + 10 * wrap(t(PRODUCTS[k].desc), w - 18 - 92, 'med').length + 6) + (k === 'kista' && !owns('kista') ? KISTA_H : 0), h = 30 + ORDER.reduce((a, k) => a + RH(k), 0) + 48, [x, y] = center(w, h), p = panel(c, x, y, w, h, t('Butiken'), close);
      let yy = p.y;
      for (const k of ORDER) {
        const pr = PRODUCTS[k], own = pr.once && owns(k), big = k === 'kista', hl = arg === k, rowH = RH(k);
        nine(c, 'panel_parch', p.x, yy, p.w, rowH - 4, (cc, X, Y, W2, H2) => { cc.fillStyle = C.cream; cc.fillRect(X, Y, W2, H2); });
        if (big) { c.strokeStyle = C.gold2; c.lineWidth = 2; c.strokeRect(p.x + 1, yy + 1, p.w - 2, rowH - 6); }
        if (hl && Math.floor(time * 3) % 2) { c.strokeStyle = C.gold2; c.lineWidth = 1; c.strokeRect(p.x + 0.5, yy + 0.5, p.w - 1, rowH - 5); }
        icon(c, pr.icon, p.x + 5, yy + 5);
        text(c, fit(t(pr.name), p.w - 30), p.x + 24, yy + 6, { color: C.ink });
        para(c, t(pr.desc), p.x + 24, yy + 17, p.w - 92, { font: 'med', color: C.stone4, lh: 10 });
        if (big && !own) kistaBild(c, p.x + 24, yy + rowH - 4 - KISTA_H - 2, p.w - 24 - 64, false);
        const bw = 56;
        if (own) icon(c, 'check', p.x + p.w - 36, yy + rowH - 28);
        else button(c, p.x + p.w - bw - 4, yy + rowH - 30, bw, 22, fit(canBuy() ? (priceText(k) || t('Köp')) : t('I appen'), bw - 8, 'med'), () => doBuy(k), { color: big ? 'gold' : 'moss', font: 'med' });
        yy += rowH;
      }
      button(c, p.x + 16, yy + 2, p.w - 32, 20, t('Återställ köp'), doRestore, { color: 'parch', icon: 'restore', font: 'med' });
      para(c, t('Engångsköp – inga prenumerationer. Köpen följer ditt Apple-konto. Allt i klostret går att bygga utan att betala.'), p.x, yy + 26, p.w, { font: 'small', align: 'center', color: C.stone4, lh: 8 });
      msgLine(c, p.x, y + h + 4, p.w);
    },

    // ett enskilt erbjudande (Lärlingspaket efter 3:e–5:e omgången, verktyget efter ett rekord, kistan efter 3 rum)
    offer(c) {
      dim(c);
      const k = arg, pr = PRODUCTS[k], w = PW(), h = 168 + (k === 'kista' ? KISTA_H + 4 : 0), [x, y] = center(w, h), p = panel(c, x, y, w, h, t(pr.name), close);
      for (let i = 0; i < 5; i++) { const a = i * 1.26 + time, rr = 22; draw(c, 'fx_spark', x + w / 2 + Math.cos(a) * rr - 4, p.y + 14 + Math.sin(a) * 9 - 4, Math.floor(time * 6 + i)); }
      icon(c, pr.icon, x + w / 2 - 8, p.y + 6);
      const why = k === 'verktyg' && save.offers.prov === 'klar' ? t('Behåll facket för alltid. Lägg undan ett block till senare och se nästa block i förväg.') : k === 'larling' ? t('Snabbare till nästa rum: hjälpmedel när det blir trångt, och dubbelt murbruk i tre dagar.') : k === 'verktyg' ? t('Ett fjärde fack för alltid. Lägg undan ett block till senare och se nästa block i förväg.') : t('Hela klostrets färg: alla stensorter och ugglor, fjärde facket, 40 hjälpmedel och dubbelt murbruk för alltid.');
      para(c, why, p.x, p.y + 28, p.w, { align: 'center', color: C.ink });
      if (k === 'kista') kistaBild(c, p.x, p.y + p.h - 56 - KISTA_H, p.w);
      if (k === 'larling' && save.offers.larling) { const left = save.offers.larling + 72 * 3600e3 - Date.now(); if (left > 0) text(c, t('Erbjudandet gäller {0} h till', Math.ceil(left / 3600e3)), x + w / 2, p.y + 74, { font: 'small', align: 'center', color: C.red2 }); }
      button(c, p.x + 10, p.y + p.h - 52, p.w - 20, 26, canBuy() ? (priceText(k) || t('Köp')) : t('I appen'), async () => { if (await doBuy(k)) M.hide(); }, { color: 'gold', font: 'big' });
      button(c, p.x + 30, p.y + p.h - 22, p.w - 60, 20, t('Inte nu'), close, { color: 'parch', font: 'med' });
      msgLine(c, p.x, y + h + 4, p.w);
    },

    // prova fjärde facket gratis en omgång (efter tredje omgången, en gång)
    prova(c) {
      dim(c);
      const w = PW(), h = 150, [x, y] = center(w, h), p = panel(c, x, y, w, h, t('Prova gratis'), () => { close(); });
      icon(c, 'tools', x + w / 2 - 8, p.y + 2);
      para(c, t('Prova Stenhuggarens verktyg en omgång: ett fjärde fack där du kan lägga undan ett block till senare.'), p.x, p.y + 22, p.w, { align: 'center', color: C.ink });
      button(c, p.x + 10, p.y + p.h - 50, p.w - 20, 24, t('Prova nu'), () => { save.offers.prov = 'nu'; persist(); M.hide(); G.st8Once?.('prova_verktyg_ja'); G.goto('play', { fresh: true }); }, { color: 'gold', icon: 'tools', font: 'med' });
      button(c, p.x + 30, p.y + p.h - 22, p.w - 60, 20, t('Inte nu'), close, { color: 'parch', font: 'med' });
    },

    gift(c) {
      dim(c);
      const w = PW(), h = 222, [x, y] = center(w, h), p = panel(c, x, y, w, h, t('Dagens gåva'), close);
      const ready = giftReady(), n = ready ? streakNow() : gv.streak;
      icon(c, 'streak', p.x + 2, p.y);
      text(c, n === 1 ? t('1 dag i rad') : t('{0} dagar i rad', n), p.x + 21, p.y + 1, { color: C.ink });
      for (let i = 0; i < freezes(); i++) icon(c, 'snow', p.x + p.w - 17 - i * 15, p.y - 2);
      const nm = nextMilestone(n), owl = nm && OWLS.find((o) => o.id === nm.owl);
      text(c, owl ? t('Dag {0}: {1} flyttar in', nm.n, t(owl.name)) : t('Alla serieugglor har flyttat in!'), p.x + 21, p.y + 11, { font: 'small', color: C.stone4 });
      const cw = 30, gap = Math.floor((p.w - 4 * cw) / 3), ix = gv.ix % 7;
      CARDS.forEach((cd, i) => {
        const row = i < 4 ? 0 : 1, col = i < 4 ? i : i - 4, bx = p.x + (row ? Math.round((p.w - 3 * cw - 2 * gap) / 2) : 0) + col * (cw + gap), by = p.y + 26 + row * 46;
        const taken = ready ? i < ix : i < ix || (ix === 0 && !ready), today = ready && i === ix, lift = today ? Math.round(Math.sin(time * 4) * 1.5) : 0;
        nine(c, taken ? 'card_taken' : today ? 'card_today' : cd.big ? 'card_big' : 'card', bx, by + lift, cw, 40, (cc, X, Y, W2, H2) => { cc.fillStyle = taken ? C.stone4 : today ? C.gold : C.stone3; cc.fillRect(X, Y, W2, H2); });
        if (!taken) {
          const ic = cd.mystery ? 'gift' : cd.chisel ? 'chisel' : cd.swap ? 'swap' : 'mortar';
          icon(c, ic, bx + 7, by + 8 + lift);
          text(c, cd.mystery ? '?' : '+' + (cd.chisel || cd.swap || cd.mortar), bx + 15, by + 27 + lift, { align: 'center', font: 'small', color: C.ink });
        } else icon(c, 'check', bx + 7, by + 12);
        text(c, String(i + 1), bx + 4, by + 3 + lift, { font: 'small', color: taken ? C.stone2 : C.ink });
      });
      const by = p.y + 26 + 92 + 6;
      if (ready) button(c, p.x + 14, by, p.w - 28, 26, t('Ta emot'), () => {
        const r = claim(); if (!r) return;
        play('gift'); say(rewardText(r));
        if (r.usedFreeze) M.reward({ icon: 'snow', title: t('Frysskyddet räddade serien'), text: t('Du missade en dag, men serien på {0} dagar är kvar.', r.streak) });
        if (r.milestone) { const o = OWLS.find((x) => x.id === r.milestone.owl); save.owls[o.id] = 1; persist(); M.reward({ sprite: 'owl_' + o.id, title: t('{0} dagar i rad!', r.streak), text: t('{0} flyttar in i klostret. Välj henne under Kloster.', t(o.name)) }); G.st8Once?.('uggla_' + o.id); }
        G.st8Once?.('gava_tagen');
      }, { icon: 'gift', color: 'gold', font: 'big' });
      else text(c, t('Kom tillbaka i morgon för nästa kort!'), p.x + p.w / 2, by + 8, { align: 'center', color: C.stone4 });
      msgLine(c, p.x, by + 30, p.w);
    },

    daily(c) {
      dim(c);
      const w = PW(), h = 236, [x, y] = center(w, h), p = panel(c, x, y, w, h, t('Dagens pussel'), close);
      const d = dailyDone(), no = dayNo();
      para(c, t('Samma bräda och samma block för alla i dag. Rensa de guldådrade stenarna med så få block som möjligt.'), p.x, p.y, p.w, { font: 'small', align: 'center', color: C.ink, lh: 8 });
      let yy = p.y + 28;
      if (d) {
        text(c, t('Klarat med {0} block', d.used), x + w / 2, yy, { align: 'center', color: C.ink });
        for (let i = 0; i < 3; i++) icon(c, i < d.stars ? 'star' : 'star_empty', x + w / 2 - 26 + i * 18, yy + 10);
        yy += 30;
        const bw = (p.w - 6) >> 1;
        button(c, p.x, yy, bw, 22, t('Dela'), () => G.shareDaily(no), { color: 'parch', icon: 'share', font: 'med' });
        button(c, p.x + bw + 6, yy, bw, 22, t('Vänner'), () => M.show('friends'), { color: 'parch', icon: 'friends', font: 'med' });
        yy += 26;
        button(c, p.x + 20, yy, p.w - 40, 20, t('Spela igen'), () => { M.hide(); G.goto('play', { mode: 'daily' }); }, { color: 'stone', font: 'med' });
        yy += 26;
      } else {
        button(c, p.x + 6, yy, p.w - 12, 28, t('Spela dagens'), () => { M.hide(); G.goto('play', { mode: 'daily' }); }, { color: 'gold', icon: 'play', font: 'big' });
        yy += 34;
        button(c, p.x + 30, yy, p.w - 60, 20, t('Vänner'), () => M.show('friends'), { color: 'parch', icon: 'friends', font: 'med' });
        yy += 28;
      }
      text(c, t('Dagens uppdrag'), p.x, yy, { font: 'small', color: C.stone4 }); yy += 9;
      yy += questList(c, p.x, yy, p.w) + 4;
      streakLine(c, p.x + 2, yy + 4, p.w);
      msgLine(c, p.x, y + h + 4, p.w);
    },

    dailywin(c) {
      const r = arg, el = time - t0, w = PW(), h = 160, [x, y] = center(w, h);
      dim(c, Math.min(0.5, el));
      const p = panel(c, x, y, w, h, t('Klart!'), null);
      for (let i = 0; i < 3; i++) { const on = i < r.stars && el > 0.3 + i * 0.3; if (on && !r['s' + i]) { r['s' + i] = 1; play('bell'); } icon(c, on ? 'star' : 'star_empty', x + w / 2 - 26 + i * 18, p.y + 2 - (on && el < 0.45 + i * 0.3 ? 3 : 0)); }
      text(c, t('{0} block', r.used), x + w / 2, p.y + 24, { font: 'big', align: 'center', color: C.ink });
      text(c, r.used <= r.par ? t('Lika bra som mästaren ({0})!', r.par) : t('Mästaren klarade det med {0}.', r.par), x + w / 2, p.y + 40, { font: 'small', align: 'center', color: C.stone4 });
      if (r.plats) text(c, t('Plats {0} bland dina vänner', r.plats), x + w / 2, p.y + 50, { font: 'small', align: 'center', color: C.moss3 });
      const bw = (p.w - 6) >> 1, by = p.y + 62;
      button(c, p.x, by, bw, 22, t('Dela'), () => G.shareDaily(r.day), { color: 'parch', icon: 'share', font: 'med' });
      button(c, p.x + bw + 6, by, bw, 22, t('Vänner'), () => { M.hide(); G.goto('start'); M.show('friends'); }, { color: 'parch', icon: 'friends', font: 'med' });
      button(c, p.x + 10, by + 28, p.w - 20, 24, t('Till klostret'), () => { M.hide(); G.goto('start'); }, { color: 'gold', font: 'med' });
      msgLine(c, p.x, y + h + 4, p.w);
    },

    dailyfail(c) {
      dim(c);
      const r = arg, w = 176, h = 128, [x, y] = center(w, h), p = panel(c, x, y, w, h, t('Fast!'), null);
      para(c, t('Inget block får plats. Försök igen: brädan och blocken är desamma.'), p.x, p.y, p.w, { align: 'center', color: C.ink });
      if (!r.fest && save.dtry?.day === dayNo() && save.dtry.n >= 2) text(c, fit(t('Nu finns en ledtråd i pusslet.'), p.w, 'small'), x + w / 2, p.y + p.h - 60, { font: 'small', align: 'center', color: C.moss3 });
      button(c, p.x, p.y + p.h - 50, p.w, 22, t('Försök igen'), () => { M.hide(); r.retry(); }, { color: 'gold', icon: 'restore', font: 'med' });
      button(c, p.x + 20, p.y + p.h - 24, p.w - 40, 20, t('Till klostret'), () => { M.hide(); G.goto('start'); }, { color: 'slate', font: 'med' });
    },

    // Vinterljus i klostret: dagens vinterpussel, lyktorna (fem = Vinterugglan) och dagens vintergåva
    fest(c) {
      dim(c);
      const w = PW(), h = 212, [x, y] = center(w, h), p = panel(c, x, y, w, h, t('Vinterljus i klostret'), close);
      if (!festNow()) { M.hide(); return; }
      const n = festDaysLeft(), done = festDoneToday(), lit = festLit(), cx = p.x + p.w / 2;
      text(c, n <= 1 ? t('Sista dagen!') : t('{0} dagar kvar', n), cx, p.y, { font: 'small', align: 'center', color: C.red2 });
      para(c, t('Snön har lagt sig över klostret. Rensa isstenarna i dagens vinterpussel: då tänds en lykta och du får en vintergåva.'), p.x, p.y + 11, p.w, { font: 'small', align: 'center', color: C.ink, lh: 8 });
      // lyktorna: en tänds för varje dag (den senaste gungar)
      let yy = p.y + 48;
      for (let i = 0; i < FEST_GOAL; i++) { const on = i < lit, lx = Math.round(cx - FEST_GOAL * 11 + i * 22 + 3), bob = on && i === lit - 1 ? Math.round(Math.sin(time * 3) * 1) : 0; icon(c, on ? 'lantern_on' : 'lantern_off', lx, yy + bob); }
      yy += 20;
      text(c, t('{0} av {1} lyktor', lit, FEST_GOAL), cx, yy, { font: 'small', align: 'center', color: C.stone4 });
      yy += 12;
      // belöningen: Vinterugglan
      nine(c, 'panel_parch', p.x, yy, p.w, 38, (cc, X, Y, W2, H2) => { cc.fillStyle = C.cream; cc.fillRect(X, Y, W2, H2); });
      if (spr('owl_vinter')) drawFoot(c, 'owl_vinter', p.x + 18, yy + 34, animFrame('owl_vinter', festOwl() ? 'cheer' : 'idle', time));
      text(c, t('Vinterugglan'), p.x + 36, yy + 7, { color: C.ink });
      para(c, festOwl() ? t('Bor i klostret! Välj henne under Kloster.') : t('Flyttar in när fem lyktor lyser.'), p.x + 36, yy + 18, p.w - 40, { font: 'small', color: festOwl() ? C.moss3 : C.stone4, lh: 8 });
      yy += 44;
      // dagens vintergåva
      const g = festGift();
      icon(c, g.chisel ? 'chisel' : g.swap ? 'swap' : 'mortar', p.x + 2, yy - 4);
      text(c, fit(done ? t('Dagens gåva tagen: {0}', rewardText(g)) : t('Dagens vintergåva: {0}', rewardText(g)), p.w - 22, 'small'), p.x + 21, yy, { font: 'small', color: done ? C.stone4 : C.ink });
      yy += 16;
      if (!done) button(c, p.x + 6, yy, p.w - 12, 28, t('Spela vinterpusslet'), () => { M.hide(); G.goto('play', { mode: 'vinter' }); }, { color: 'gold', icon: 'play', font: 'big' });
      else {
        text(c, t('Kom tillbaka i morgon för nästa lykta!'), cx, yy + 2, { font: 'small', align: 'center', color: C.stone4 });
        button(c, p.x + 30, yy + 12, p.w - 60, 20, t('Spela igen'), () => { M.hide(); G.goto('play', { mode: 'vinter' }); }, { color: 'stone', font: 'med' });
      }
    },

    festwin(c) {
      const r = arg, el = time - t0, w = PW(), h = 142, [x, y] = center(w, h), lit = festLit();
      dim(c, Math.min(0.5, el));
      const p = panel(c, x, y, w, h, r.res ? t('Lyktan är tänd!') : t('Klart!'), null), cx = p.x + p.w / 2;
      for (let i = 0; i < FEST_GOAL; i++) {
        const isNew = r.res && i === lit - 1, on = i < lit && (!isNew || el > 0.5), lx = Math.round(cx - FEST_GOAL * 11 + i * 22 + 3);
        if (isNew && on && !r.rang) { r.rang = 1; play('candle'); }
        icon(c, on ? 'lantern_on' : 'lantern_off', lx, p.y + 2 - (isNew && el > 0.5 && el < 0.7 ? 2 : 0));
      }
      text(c, t('{0} block', r.used), cx, p.y + 26, { font: 'big', align: 'center', color: C.ink });
      if (r.res) para(c, t('Dagens vintergåva: {0}', rewardText(r.res.gift)), p.x, p.y + 42, p.w, { font: 'small', align: 'center', color: C.moss3 });
      else para(c, t('Dagens lykta är redan tänd. Kom tillbaka i morgon!'), p.x, p.y + 42, p.w, { font: 'small', align: 'center', color: C.stone4 });
      text(c, t('{0} av {1} lyktor', lit, FEST_GOAL), cx, p.y + 62, { font: 'small', align: 'center', color: C.stone4 });
      button(c, p.x + 10, p.y + 76, p.w - 20, 24, t('Till klostret'), () => { M.hide(); G.goto('start'); }, { color: 'gold', font: 'med' });
    },

    // klostret: rummen, stensorterna och ugglorna
    abbey(c) {
      dim(c);
      const w = PW(), h = Math.min(ui.H - ui.safeT - ui.safeB - 24, 330), [x, y] = center(w, h), p = panel(c, x, y, w, h, t('Klostret'), close);
      const tabs = [t('Rum'), t('Stenar'), t('Ugglor')], tbw = Math.floor(p.w / 3);
      tabs.forEach((s, i) => { const sel = tab === i; nine(c, sel ? 'tab_sel' : 'tab', p.x + i * tbw, p.y, tbw - 2, 24, (cc, X, Y, W2, H2) => { cc.fillStyle = sel ? C.gold : C.stone3; cc.fillRect(X, Y, W2, H2); }); text(c, s, p.x + i * tbw + (tbw - 2) / 2, p.y + 8, { align: 'center', color: C.ink, font: 'med' }); ui.hit(p.x + i * tbw, p.y, tbw - 2, 24, () => { tab = i; }, { sound: 'page' }); });
      const top = p.y + 28, listH = p.h - 28;   // flikarna 24 px höga (apprapporten 19 dec, u7)
      if (tab === 0) {
        const rh = 36, done = roomsDone(), cr = curRoom(), sc = ui.scroll('rooms', p.x, top, p.w, listH, ROOMS.length * rh);
        ui.clip(c, p.x, top, p.w, listH);
        ROOMS.forEach((r, i) => {
          const yy = top + i * rh - Math.round(sc.y);
          const st = i < done ? 'done' : i === cr ? 'cur' : i === cr + 1 ? 'next' : 'ruin';
          nine(c, st === 'cur' ? 'panel_parch' : 'panel_stone', p.x, yy, p.w, rh - 2, (cc, X, Y, W2, H2) => { cc.fillStyle = st === 'cur' ? C.cream : C.stone3; cc.fillRect(X, Y, W2, H2); });
          const sp = spr('room_' + r.id + (st === 'done' || st === 'cur' ? '' : st === 'next' ? '_sketch' : '_ruin'));
          if (sp) { const k = Math.min(1, 26 / sp.h, 26 / sp.w); c.drawImage(sp.img, 0, 0, sp.w, sp.h, p.x + 5, yy + 4, Math.round(sp.w * k), Math.round(sp.h * k)); }
          text(c, `${i + 1}. ${t(r.name)}`, p.x + 34, yy + 7, { color: C.ink, font: 'med' });
          const sub = st === 'done' ? t('Klart') : st === 'cur' ? t('{0} % · {1} murbruk kvar', roomPct(i), Math.max(0, Math.ceil(r.cost * (1 - roomFrac(i))))) : st === 'next' ? t('Nästa (skiss)') : t('Ruin');
          text(c, sub, p.x + 34, yy + 19, { font: 'small', color: st === 'cur' ? C.moss3 : C.stone4 });
          if (st === 'done') icon(c, 'check', p.x + p.w - 22, yy + 9);
        });
        ui.unclip(c);
      } else if (tab === 1) {
        STONES.forEach((s, i) => {
          const yy = top + i * 34, open = stoneOpen(s), sel = curStone().id === s.id;
          nine(c, sel ? 'panel_parch' : 'panel_stone', p.x, yy, p.w, 32, (cc, X, Y, W2, H2) => { cc.fillStyle = sel ? C.cream : C.stone3; cc.fillRect(X, Y, W2, H2); });
          for (let k = 0; k < 4; k++) draw(c, 'stone_' + s.id, p.x + 6 + k * 17, yy + 8, k);
          text(c, t(s.name), p.x + 80, yy + 6, { color: C.ink });
          text(c, fit(open ? (sel ? t('Vald') : t('Tryck för att välja')) : t('Låses upp efter {0} rum', s.need), p.w - 84 - (open ? 0 : 20), 'small'), p.x + 80, yy + 17, { font: 'small', color: open ? C.moss3 : C.stone4 });
          if (!open) icon(c, 'lock', p.x + p.w - 20, yy + 8);
          ui.hit(p.x, yy, p.w, 32, () => { if (!open) { M.show('shop', 'kista'); return; } save.stone = s.id; persist(); play('land'); }, { sound: 'click' });
        });
      } else {
        OWLS.filter((o) => !o.fest || owlOpen(o) || festNow()).forEach((o, i) => {
          const col = i % 2, row = (i / 2) | 0, bw = (p.w - 4) >> 1, bx = p.x + col * (bw + 4), by = top + row * 52, open = owlOpen(o), sel = curOwl().id === o.id;
          nine(c, sel ? 'panel_parch' : 'panel_stone', bx, by, bw, 50, (cc, X, Y, W2, H2) => { cc.fillStyle = sel ? C.cream : C.stone3; cc.fillRect(X, Y, W2, H2); });
          if (spr('owl_' + o.id)) { if (!open) c.globalAlpha = 0.3; drawFoot(c, 'owl_' + o.id, bx + 18, by + 40, animFrame('owl_' + o.id, 'idle', time + i)); c.globalAlpha = 1; }
          text(c, fit(t(o.name), bw - 38, 'small'), bx + 34, by + 10, { font: 'small', color: C.ink });
          para(c, open ? (sel ? t('Vald') : t('Välj')) : o.streak ? t('{0} dagar i rad', o.streak) : o.fest ? t('Fem lyktor i Vinterljus') : t('I kistan'), bx + 34, by + 21, bw - 38 - (open ? 0 : 12), { font: 'small', lh: 8, color: open ? C.moss3 : C.stone4 });
          if (!open) icon(c, 'lock', bx + bw - 18, by + 30);
          ui.hit(bx, by, bw, 50, () => { if (!open) { if (o.fest) M.show('fest'); else if (o.kop) M.show('shop', 'kista'); else M.show('gift'); return; } save.owl = o.id; persist(); play('hoo'); });
        });
      }
    },

    settings(c) {
      dim(c);
      const rows = [
        [t('Musik'), !isMusicOff(), () => setMusicOff(!isMusicOff()), 'music'],
        [t('Ljud'), !isMuted(), () => setMuted(!isMuted()), 'sound'],
        ...(notisAvailable() ? [[t('Notiser'), notisOn(), () => setNotis(!notisOn()), 'bell']] : []),
      ];
      const w = PW(), h = 40 + rows.length * 24 + 7 * 24 + 16, [x, y] = center(w, h), p = panel(c, x, y, w, h, t('Inställningar'), close);
      let yy = p.y + 2;
      for (const [label, on, f, ic] of rows) {
        icon(c, ic, p.x + 2, yy + 2);
        text(c, label, p.x + 22, yy + 7, { color: C.ink });
        button(c, p.x + p.w - 44, yy, 44, 20, on ? t('På') : t('Av'), f, { color: on ? 'moss' : 'stone', font: 'med' });
        yy += 24;
      }
      const b = (label, f, o = {}) => { button(c, p.x + 4, yy, p.w - 8, 20, label, f, { color: 'parch', font: 'med', ...o }); yy += 24; };
      b(langName(), () => M.show('lang'), { icon: 'globe' });
      b(t('Så spelar du'), () => M.show('guide'), { icon: 'book' });
      b(t('Game Center'), () => M.show('gc'), { icon: 'trophy' });
      b(t('Fler spel från 8bitcat'), () => M.show('more'), { icon: 'more' });
      b(t('Betygsätt spelet'), () => openUrl(`https://apps.apple.com/app/id${APP_STORE_ID}?action=write-review`), { icon: 'heart' });
      b(t('Återställ köp'), doRestore, { icon: 'restore' });
      b(t('Integritet och support'), () => openUrl(WEB + 'privacy.html'), { icon: 'info' });
      b(t('Börja om från början'), () => M.show('confirm'), { icon: 'trowel', color: 'stone' });
      text(c, 'v' + VERSION, p.x + p.w / 2, yy, { font: 'small', align: 'center', color: C.stone4 });
      msgLine(c, p.x, y + h + 4, p.w);
    },

    // språkvalet (15 språk): två spalter med stenknappar, valt språk i guld. Krysset går tillbaka till Inställningar.
    lang(c) {
      dim(c);
      const cols = 2, rh = 24, rows = Math.ceil(LANGS.length / cols), w = PW(), h = 34 + rows * rh, [x, y] = center(w, h);
      const p = panel(c, x, y, w, h, t('Språk'), () => { play('close'); M.show('settings'); });
      const bw = Math.floor((p.w - 4 - (cols - 1) * 4) / cols);
      LANGS.forEach(([id, name], i) => {
        const bx = p.x + 2 + (i % cols) * (bw + 4), by = p.y + 2 + Math.floor(i / cols) * rh, cur = id === LANG;
        button(c, bx, by, bw, 20, fit(name, bw - 10), () => { if (cur) M.show('settings'); else setLang(id); }, { color: cur ? 'gold' : 'parch', font: 'med' });
      });
    },

    // «Så spelar du»: guiden i fem steg, kan hoppas över och öppnas igen från Inställningar
    guide(c) {
      dim(c);
      const g = GUIDE[step], w = PW(), h = 186, [x, y] = center(w, h), p = panel(c, x, y, w, h, t('Så spelar du'), close);
      const cx = p.x + p.w / 2, py = p.y + 6;
      const stone = (sx, sy, v = 1) => { if (!draw(c, 'stone_granit', sx, sy, (v - 1) % 4)) { c.fillStyle = C.stone3; c.fillRect(sx, sy, 16, 16); } };
      if (g.pic === 'drag') {
        for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) draw(c, 'cell', cx - 6 + i * 16, py + 4 + j * 16, 0);
        const k = (time * 0.7) % 1, ox = Math.round(cx - 62 + k * 52), oy = Math.round(py + 20 - Math.sin(k * Math.PI) * 14);
        stone(ox, oy, 2); stone(ox + 16, oy, 2); stone(ox, oy + 16, 2); stone(ox + 16, oy + 16, 2);
      } else if (g.pic === 'rad') {
        for (let i = 0; i < 7; i++) { stone(cx - 66 + i * 16, py + 22, 1 + (i % 4)); }
        const a = 0.35 + Math.sin(time * 8) * 0.25; c.globalAlpha = Math.max(0, a); c.fillStyle = '#ffe7a3'; c.fillRect(cx - 66, py + 22, 112, 16); c.globalAlpha = 1;
        icon(c, 'arrow_r', cx + 48, py + 22); icon(c, 'mortar', cx + 64 - 8, py + 4);
      } else if (g.pic === 'hjalp') {
        icon(c, 'chisel', cx - 30, py + 20); icon(c, 'swap', cx + 14, py + 20);
        text(c, '3×3', cx - 22, py + 40, { font: 'small', align: 'center', color: C.ink });
      } else if (g.pic === 'kloster') {
        const sp = spr('room_kapell'); if (sp) draw(c, 'room_kapell', Math.round(cx - sp.w / 2) - 14, py + 46 - sp.h, Math.floor(time * 2));
        icon(c, 'abbey', cx + 24, py + 26);
      } else if (g.pic === 'dagens') {
        for (let i = 0; i < 3; i++) { if (!draw(c, 'stone_gold', cx - 44 + i * 18, py + 22, Math.floor(time * 2 + i) % 2)) stone(cx - 44 + i * 18, py + 22); }
        icon(c, 'calendar', cx + 20, py + 22);
      }
      para(c, t(g.s), p.x + 4, p.y + 64, p.w - 8, { align: 'center', color: C.ink });
      GUIDE.forEach((_, i) => { const dx = Math.round(cx - GUIDE.length * 5 + i * 10), dy = p.y + p.h - 40; c.globalAlpha = i === step ? 1 : 0.35; if (!draw(c, 'dot', dx, dy)) { c.fillStyle = C.gold2; c.fillRect(dx, dy, 6, 6); } c.globalAlpha = 1; });
      const last = step === GUIDE.length - 1, bw = (p.w - 6) >> 1;
      button(c, p.x, p.y + p.h - 26, bw, 22, last ? t('Stäng') : t('Hoppa över'), close, { color: 'stone', font: 'med' });
      button(c, p.x + bw + 6, p.y + p.h - 26, bw, 22, last ? t('Spela') : t('Nästa'), () => { if (last) { M.hide(); if (G.sceneName === 'start') G.goto('play', {}); } else step++; }, { color: 'gold', font: 'med', sound: 'page' });
    },

    // Game Center (bonus 12): dina rekord i de tre topplistorna, prestationerna och vägen till Apples Game Center
    gc(c) {
      dim(c);
      const st = gcState(), w = PW(), h = Math.min(ui.H - ui.safeT - ui.safeB - 24, 330), [x, y] = center(w, h), p = panel(c, x, y, w, h, t('Game Center'), close);
      let yy = p.y;
      if (st.available) {
        const bw = (p.w - 6) >> 1;
        button(c, p.x, yy, bw, 22, t('Topplistor'), () => gcShow('leaderboards'), { color: 'gold', icon: 'trophy', font: 'med' });
        button(c, p.x + bw + 6, yy, bw, 22, t('Prestationer'), () => gcShow('achievements'), { color: 'moss', icon: 'star', font: 'med' });
        yy += 25;
        text(c, st.authenticated ? fit(t('Inloggad som {0}', st.name), p.w, 'small') : t('Tryck för att logga in i Game Center.'), p.x + p.w / 2, yy, { font: 'small', align: 'center', color: C.stone4 });
        yy += 11;
      } else { para(c, t('Topplistor och prestationer finns i Game Center i iPhone-appen.'), p.x, yy, p.w, { font: 'small', align: 'center', color: C.stone4, lh: 8 }); yy += 20; }
      // dina rekord (samma värden som skickas till topplistorna)
      const days = Object.values(save.daily || {}).map((d) => d.used).filter((v) => v > 0);
      const val = { best_score: save.best || 0, lines: save.lines || 0, daily: days.length ? Math.min(...days) : 0 };
      for (const lb of TOPPLISTOR) {
        nine(c, 'panel_parch', p.x, yy, p.w, 18, (cc, X, Y, W2, H2) => { cc.fillStyle = C.cream; cc.fillRect(X, Y, W2, H2); });
        icon(c, lb.id === 'daily' ? 'calendar' : lb.id === 'lines' ? 'mortar' : 'trophy', p.x + 2, yy + 1);
        text(c, fit(t(lb.sv), p.w - 70, 'small'), p.x + 21, yy + 6, { font: 'small', color: C.ink });
        text(c, val[lb.id] ? (lb.id === 'daily' ? t('{0} block', val[lb.id]) : String(val[lb.id])) : '–', p.x + p.w - 5, yy + 6, { font: 'small', align: 'right', color: C.ink });
        if (st.available) ui.hit(p.x, yy, p.w, 18, () => gcShow(lb.id), { sound: 'page' });
        yy += 20;
      }
      // prestationerna
      yy += 2;
      text(c, t('Prestationer: {0} av {1}', prestCount(), PREST.length), p.x, yy, { font: 'small', color: C.stone4 });
      yy += 10;
      const rh = 28, listH = p.y + p.h - yy, sc = ui.scroll('gc', p.x, yy, p.w, listH, PREST.length * rh);
      ui.clip(c, p.x, yy, p.w, listH);
      PREST.forEach((a, i) => {
        const ry = yy + i * rh - Math.round(sc.y), ok = prestDone(a);
        if (ry < yy - rh || ry > yy + listH) return;
        nine(c, ok ? 'panel_parch' : 'panel_stone', p.x, ry, p.w, rh - 2, (cc, X, Y, W2, H2) => { cc.fillStyle = ok ? C.cream : C.stone3; cc.fillRect(X, Y, W2, H2); });
        icon(c, ok ? 'check' : 'lock', p.x + 4, ry + 5);
        text(c, fit(t(a.sv), p.w - 30), p.x + 24, ry + 5, { color: C.ink });
        text(c, fit(t(a.how), p.w - 30, 'small'), p.x + 24, ry + 16, { font: 'small', color: ok ? C.moss3 : C.stone4 });
      });
      ui.unclip(c);
    },

    confirm(c) {
      dim(c);
      const w = 170, h = 110, [x, y] = center(w, h), p = panel(c, x, y, w, h, t('Börja om?'), close);
      para(c, t('Hela klostret och allt murbruk försvinner. Köp och serien finns kvar.'), p.x, p.y + 2, p.w, { align: 'center', color: C.ink });
      button(c, p.x, p.y + p.h - 24, (p.w - 4) >> 1, 22, t('Nej'), close, { color: 'moss' });
      button(c, p.x + ((p.w + 4) >> 1), p.y + p.h - 24, (p.w - 4) >> 1, 22, t('Börja om'), () => { resetSave(); M.hide(); G.goto('start'); }, { color: 'slate' });
    },

    more(c) {
      dim(c);
      const list = MORE.filter((m) => !m.only || m.only === LANG);
      const w = PW(), rowH = 28, vis = Math.min(list.length, Math.floor((ui.H - ui.safeT - ui.safeB - 70) / rowH)), h = 36 + vis * rowH, [x, y] = center(w, h), p = panel(c, x, y, w, h, t('Fler spel'), close);
      const sc = ui.scroll('more', p.x, p.y, p.w, vis * rowH, list.length * rowH);
      ui.clip(c, p.x, p.y, p.w, vis * rowH);
      list.forEach((m, i) => {
        const yy = p.y + i * rowH - Math.round(sc.y);
        if (yy < p.y - rowH || yy > p.y + vis * rowH) return;
        const im = G.moreIcons[m.id];
        if (im) c.drawImage(im, p.x + 2, yy + 2, 24, 24); else { c.fillStyle = C.stone3; c.fillRect(p.x + 2, yy + 2, 24, 24); }
        text(c, fit(m[LANG] || m.en, p.w - 52), p.x + 31, yy + 10, { color: C.ink });
        icon(c, 'arrow_r', p.x + p.w - 18, yy + 6);
        c.fillStyle = C.stone2; c.fillRect(p.x + 30, yy + rowH - 1, p.w - 32, 1);
        ui.hit(p.x, yy, p.w, rowH, () => { G.st8Once?.('flerspel_tryck'); openUrl(moreUrl(m.id)); });
      });
      ui.unclip(c);
    },

    friends(c) {
      dim(c);
      const w = PW(), h = Math.min(ui.H - ui.safeT - ui.safeB - 30, 300), [x, y] = center(w, h), p = panel(c, x, y, w, h, t('Vänner'), close);
      if (fr.adding) return DRAW.friendCode(c, p);
      nine(c, 'panel_dark', p.x, p.y, p.w, 30, (cc, X, Y, W2, H2) => { cc.fillStyle = C.ink; cc.fillRect(X, Y, W2, H2); });
      text(c, V.namn ? nameText(V.namn) : t('Du'), p.x + 6, p.y + 6, { color: C.cream });
      text(c, V.kod ? t('Din vänkod: {0}', V.kod) : t('Ingen kontakt med servern'), p.x + 6, p.y + 18, { font: 'small', color: C.gold2 });
      const done = dailyDone();
      if (done) text(c, t('{0} block', done.used), p.x + p.w - 6, p.y + 11, { align: 'right', color: C.gold2 });
      const top = p.y + 36, lh = 22, listH = p.h - 36 - 54, list = V.lista || [];
      if (!list.length) para(c, fr.loading ? t('Hämtar …') : t('Lägg till en vän med vänkoden, så ser ni varandras resultat i dagens pussel.'), p.x + 4, top + 8, p.w - 8, { align: 'center', color: C.stone4 });
      const sc = ui.scroll('friends', p.x, top, p.w, listH, list.length * lh);
      ui.clip(c, p.x, top, p.w, listH);
      list.forEach((f, i) => {
        const yy = top + i * lh - Math.round(sc.y);
        c.fillStyle = f.inne ? C.moss2 : C.stone2; c.fillRect(p.x + 2, yy + 7, 5, 5);
        text(c, fit(nameText(f.namn), p.w - 70), p.x + 11, yy + 3, { color: C.ink });
        text(c, f.inne ? t('Spelar nu') : f.svit > 1 ? t('{0} dagar i rad', f.svit) : f.kod, p.x + 11, yy + 13, { font: 'small', color: f.inne ? C.moss3 : C.stone4 });
        if (f.dagens) { text(c, t('{0} block', f.dagens.t), p.x + p.w - 22, yy + 4, { align: 'right', color: C.ink }); for (let k = 0; k < f.dagens.s; k++) c.fillStyle = C.gold, c.fillRect(p.x + p.w - 50 + k * 8, yy + 15, 5, 5); }
        else text(c, '–', p.x + p.w - 22, yy + 6, { align: 'right', color: C.stone4 });
        ui.hit(p.x + p.w - 22, yy, 24, lh, async () => { if (armed !== f.kod) { armed = f.kod; say(t('Tryck en gång till för att ta bort vännen.')); return; } armed = null; await removeFriend(f.kod); refreshFriends(); }, { sound: 'fel' });
        icon(c, 'cross', p.x + p.w - 15, yy + 3);
        c.fillStyle = C.stone2; c.fillRect(p.x + 2, yy + lh - 1, p.w - 4, 1);
      });
      ui.unclip(c);
      const by = p.y + p.h - 50;
      button(c, p.x, by, (p.w - 4) >> 1, 22, t('Lägg till'), () => { fr.adding = true; fr.code = ''; msg = null; }, { icon: 'plus', font: 'med', color: 'moss' });
      button(c, p.x + ((p.w + 4) >> 1), by, (p.w - 4) >> 1, 22, t('Bjud in'), () => G.shareInvite(), { color: 'parch', icon: 'share', font: 'med', disabled: !V.kod });
      msgLine(c, p.x, by + 27, p.w);
      if (fr.err && !msg) text(c, t('Ingen kontakt med servern just nu.'), p.x + p.w / 2, by + 30, { font: 'small', align: 'center', color: C.stone4 });
    },
    // eget litet tangentbord för vänkoden (inga systemrutor)
    friendCode(c, p) {
      text(c, t('Skriv din väns kod'), p.x + p.w / 2, p.y + 2, { align: 'center', color: C.ink });
      const bw = 20;
      for (let i = 0; i < 6; i++) { const bx = Math.round(p.x + p.w / 2 - 3 * (bw + 2) + i * (bw + 2)); nine(c, 'panel_dark', bx, p.y + 16, bw, 24, (cc, X, Y, W2, H2) => { cc.fillStyle = C.ink; cc.fillRect(X, Y, W2, H2); }); if (fr.code[i]) text(c, fr.code[i], bx + bw / 2, p.y + 22, { font: 'big', align: 'center', color: C.gold2 }); }
      const keys = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', cols = 8, kw = Math.floor(p.w / cols), ky = p.y + 50;
      [...keys].forEach((k, i) => { const kx = p.x + Math.round((p.w - cols * kw) / 2) + (i % cols) * kw, yy = ky + ((i / cols) | 0) * 24; button(c, kx, yy, kw - 1, 22, k, () => { if (fr.code.length < 6) fr.code += k; }, { color: 'parch', font: 'med' }); });
      const by = ky + 4 * 24 + 6;
      button(c, p.x, by, 44, 22, '', () => { fr.code = fr.code.slice(0, -1); }, { color: 'stone', icon: 'arrow_l' });
      button(c, p.x + 48, by, p.w - 96, 22, t('Lägg till'), async () => {
        if (busy) return; busy = true; const r = await addFriend(fr.code); busy = false;
        if (r.ok) { play('gift'); fr.adding = false; say(t('{0} är nu din vän!', nameText(r.van.namn))); refreshFriends(); }
        else say(r.fel === 'okand_kod' ? t('Den koden finns inte.') : r.fel === 'egen_kod' ? t('Det där är din egen kod.') : r.fel === 'for_manga' ? t('Vänlistan är full.') : t('Ingen kontakt med servern just nu.'));
      }, { disabled: fr.code.length !== 6, font: 'med', color: 'moss' });
      button(c, p.x + p.w - 44, by, 44, 22, '', () => { fr.adding = false; }, { color: 'slate', icon: 'close' });
      msgLine(c, p.x, by + 28, p.w);
    },

    notis(c) {
      dim(c);
      const w = PW(), s = t('Hoo! Ska jag säga till när dagens stenar är huggna? Högst en påminnelse om dagen.'), h = 74 + paraH(s, w - 62), [x, y] = center(w, h);
      nine(c, 'bubble', x, y, w, h, (cc, X, Y, W2, H2) => { cc.fillStyle = C.paper; cc.fillRect(X, Y, W2, H2); }); ui.block(x, y, w, h);
      if (spr('owl_hoo')) drawFoot(c, 'owl_hoo', x + 24, y + 50, animFrame('owl_hoo', 'talk', time));
      para(c, s, x + 48, y + 10, w - 56, { color: C.ink });
      button(c, x + 8, y + h - 30, (w - 22) >> 1, 22, t('Inte nu'), () => { declineAsk(); M.hide(); }, { color: 'parch', font: 'med' });
      button(c, x + 14 + ((w - 22) >> 1), y + h - 30, (w - 22) >> 1, 22, t('Ja tack'), () => { M.hide(); askOnce(); }, { icon: 'bell', font: 'med', color: 'gold' });
    },

    reward(c) {
      dim(c);
      const r = arg, w = 176, h = 132, [x, y] = center(w, h), el = time - t0;
      const p = panel(c, x, y, w, h, null, null);
      for (let i = 0; i < 6; i++) { const a = i * 1.05 + time * 0.8, rr = 34 + Math.sin(time * 2 + i) * 4; draw(c, 'fx_spark', x + w / 2 + Math.cos(a) * rr - 4, y + 34 + Math.sin(a) * 18 - 4, Math.floor(time * 6 + i)); }
      const bob = Math.round(Math.max(0, 1 - el * 3) * -10);
      if (r.sprite && spr(r.sprite)) { const s = spr(r.sprite); draw(c, r.sprite, x + ((w - s.w) >> 1), y + 46 - s.h + bob, animFrame(r.sprite, 'cheer', time)); }
      else icon(c, r.icon || 'gift', x + w / 2 - 8, y + 22 + bob);
      { const tf = tw(r.title, 'big') > w - 12 ? 'med' : 'big'; text(c, fit(r.title, w - 12, tf), x + w / 2, y + (tf === 'big' ? 52 : 55), { font: tf, align: 'center', color: C.ink }); }
      para(c, r.text || '', p.x, y + 70, p.w, { align: 'center', color: C.stone4 });
      button(c, x + 40, y + h - 30, w - 80, 22, r.go ? t('Visa') : t('Fint!'), () => { M.hide(); r.go?.(); }, { font: 'med', color: 'gold' });
    },
  };
  M._ = { get arg() { return arg; }, fr };
  return M;
}
