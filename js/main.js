// Owlstone Blocks – start. En canvas i enhetens egna pixlar; allt ritas i spelpixlar med HELTALSSKALA
// (aldrig bråkskala, aldrig suddigt). Stående skärm: ca 216–264 spelpixlar bred och minst 330 hög. På breda skärmar
// (dator, liggande) ritas spelet i en mittkolumn.
// Scenerna: start (klostret) → spelet (ramen) och filmen när ett rum blir klart. Ovanpå ligger rutorna i menus.js.
import { ui, C, text, tw, nine } from './ui.js';
import { loadAssets } from './assets.js';
import { unlockAudio, play, loop } from './sound.js';
import { t, LANG } from './i18n.js';
import { save, persist, dayNo } from './state.js';
import { makePlay } from './play.js';
import { makeMenus } from './menus.js';
import { makeStart, makeFilm } from './scenes.js';
import { ROOMS, roomsDone, STONES, newOwls, setWinter } from './abbey.js';
import { festNow, fetchKonfig, syncOwl, festLit, gcFest } from './vinter.js';
import { VERSION, STATS_APP, APP_STORE_ID } from './config.js';
import { startaAppuppdatering } from './appupdate.js';
import { happyMoment } from './rate.js';
import { startShop } from './shop.js';
import { startNotify, canAsk } from './notify.js';
import { sendDaily, V } from './vanner.js';
import { MORE } from './more.js';
import { owns } from './kop.js';
import { makeDaily, GOLD } from './blocks.js';
import { gv } from './gavor.js';
import { startGC } from './gamecenter.js';
import { gcCheck } from './prestationer.js';

startaAppuppdatering();   // tidigt: Capgo vill ha notifyAppReady inom 15 s

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d', { alpha: false });
let S = 4, dpr = 1, OX = 0;
const probe = document.createElement('div');
probe.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom)';
document.body.appendChild(probe);
let lastSafe = '';
function safe() {
  const cs = getComputedStyle(probe);
  let top = parseFloat(cs.paddingTop) || 0, bot = parseFloat(cs.paddingBottom) || 0;
  // WKWebView ger ibland 0 de första bildrutorna: på en hög, smal iPhone i appen antas kameraön och hemstrecket
  const native = !!window.Capacitor?.isNativePlatform?.();
  if (native && !top && window.innerHeight / window.innerWidth > 1.9) { top = 50; bot = 30; }
  try { const q = new URLSearchParams(location.search); if (q.has('safe')) { top = 59; bot = 34; } } catch { /* ok */ }
  return [top, bot];
}
function resize() {
  dpr = window.devicePixelRatio || 1;
  const cw = Math.round(window.innerWidth * dpr), ch = Math.round(window.innerHeight * dpr);
  canvas.width = cw; canvas.height = ch;
  canvas.style.width = window.innerWidth + 'px'; canvas.style.height = window.innerHeight + 'px';
  S = Math.max(1, Math.floor(Math.min(cw / 216, ch / 360)));   // 216: ramen med 24 px-stenarna (8 × 24 + kanterna) får plats. 360: iPad får 393 punkters höjd (330 gav 344 och trånga menyer)
  ui.S = S; ui.H = Math.ceil(ch / S);
  const fullW = Math.floor(cw / S);
  ui.W = Math.min(fullW, 264);
  OX = Math.floor((cw - ui.W * S) / 2);
  const [st, sb] = safe();
  lastSafe = st + '/' + sb;
  ui.safeT = Math.ceil(st * dpr / S); ui.safeB = Math.ceil(sb * dpr / S);
}
setInterval(() => { const [a, b] = safe(); if (a + '/' + b !== lastSafe) resize(); }, 500);

const st8 = (h) => { try { window.stats8?.h(h); } catch { /* ingen statistik */ } };
const DAY = 864e5;
const G = {
  scene: null, menus: null, sceneName: null, moreIcons: {}, post: null, dest: null,
  st8,
  // statistikhändelser som bara ska räknas en gång per installation
  st8Once(h) { const f = (save.sent ||= {}); if (f[h]) return; f[h] = 1; persist(); st8(h); },
  goto(name, arg = {}) {
    if (G.menus?.open !== 'reward') G.menus?.hide();   // en belöningsruta följer med till nästa scen
    // ett rum som blivit klart visas först som film, sedan går vi dit spelaren ville
    if (name !== 'film' && roomsDone() > (save.film || 0)) { G.dest = { name, arg }; name = 'film'; arg = save.film || 0; }
    G.sceneName = name;
    if (name === 'play') G.scene = makePlay(G, arg);
    else if (name === 'film') G.scene = makeFilm(G, arg);
    else G.scene = makeStart(G);
    window.__ob.scene = name;
    if (name !== 'film' && G.post) { const p = G.post; G.post = null; setTimeout(() => p(), 350); }
  },
  afterFilm(i, unlock) {
    const d = G.dest || { name: 'start' }; G.dest = null;
    if (roomsDone() > (save.film || 0)) { G.goto('film', save.film); return; }   // två rum på en gång
    G.goto(d.name, d.arg);
    if (unlock) G.menus.reward({ sprite: 'stone_' + unlock.id, title: t('Ny stensort: {0}', t(unlock.name)), text: t('Välj den under Kloster. Ramen får nytt utseende.') });
    if (i === 11) G.menus.reward({ icon: 'crown', title: t('Klostret är helt!'), text: t('Allt murbruk från och med nu går till underhållet, och var 3000:e ger en kista med hjälpmedel.') });
    happyMoment('rum', save.days.length);
    gcCheck();   // Game Center: rum, stensorter
  },
  // efter slutrutan: en sak i taget – notisfrågan, ett erbjudande eller betygsfrågan
  afterRound(r) {
    const now = Date.now(), o = save.offers;
    let next = null;
    if (o.prov === 'nu') { o.prov = 'klar'; if (!owns('verktyg')) { o.verktyg = now; next = () => { G.menus.show('offer', 'verktyg'); G.st8Once('erbjudande_verktyg_prov'); }; } }   // provomgången är slut: behåll facket
    else if (save.rounds >= 2 && canAsk()) next = () => G.menus.show('notis');
    else if (save.rounds >= 3 && !owns('verktyg') && !o.prov) { o.prov = 'fragad'; next = () => { G.menus.show('prova'); G.st8Once('prova_verktyg_visad'); }; }
    else if (save.sessions >= 2 && save.rounds >= 4 && !o.larling) { o.larling = now; next = () => { G.menus.show('offer', 'larling'); G.st8Once('erbjudande_larling'); }; }
    else if (r.record && save.rounds >= 3 && !owns('verktyg') && (!o.verktyg || now - o.verktyg > 3 * DAY)) { o.verktyg = now; next = () => { G.menus.show('offer', 'verktyg'); G.st8Once('erbjudande_verktyg'); }; }
    else if (roomsDone() >= 3 && !owns('kista') && (!o.kista || now - o.kista > 7 * DAY)) { o.kista = now; next = () => { G.menus.show('offer', 'kista'); G.st8Once('erbjudande_kista'); }; }
    else if (r.record && save.rounds >= 5) next = () => happyMoment('rekord', save.days.length);
    persist();
    G.post = next;
  },
  // efter en ruta (gåvan, vänner, uppdrag, köp): Game Center-prestationerna som kan ha blivit klara (serie, vän, rum)
  onMenuClosed(was) { gcCheck(); },
  onBought(k) {
    if (k === 'larling') { save.offers.larlingKopt = Date.now(); persist(); G.menus.reward({ icon: 'gift', title: t('Tack, lärling!'), text: t('10 mejslar och 5 byt-block, och dubbelt murbruk i tre dagar.') }); }
    else if (k === 'verktyg') G.menus.reward({ icon: 'tools', title: t('Stenhuggarens verktyg'), text: t('Det fjärde facket står på hyllan. Dra dit ett block för att spara det.') });
    else if (k === 'kista') G.menus.reward({ icon: 'chest', title: t('Mästarmurarens kista'), text: t('Alla stensorter och ugglor är dina, och murbruket räknas dubbelt för alltid.') });
  },
  // Vinterljus i klostret: vinterpusslet klart (r.res = {gift, n, owl} första gången i dag, annars null)
  onFest(r) {
    G.st8('event_dag');
    if (r.res) { G.st8Once('event_dag_' + Math.min(r.res.n, 9)); gcFest(r.res.n); }
    G.menus.show('festwin', r);
    if (r.res?.owl) {
      G.st8Once('event_klar');
      G.menus.reward({ sprite: 'owl_vinter', title: t('Vinterugglan flyttar in!'), text: t('Fem lyktor lyser. Välj henne under Kloster.'), go: () => { G.goto('start'); G.menus.show('abbey', 2); } });
    }
  },
  onDaily(r) {
    G.st8Once('dagens_klar');
    G.menus.show('dailywin', r);
    sendDaily(r.day, r.used, 0, r.stars).then((x) => { if (x?.ok && x.plats) r.plats = x.plats; });
    if (r.stars === 3) G.post = () => happyMoment('dagens', save.days.length);
  },
  // delningstexten för dagens pussel: startbrädan (guldstenarna) och resultatet, men inte lösningen
  shareDaily(day = dayNo()) {
    const d = save.daily[day]; const D = makeDaily(day);
    let grid = '';
    for (let y = 0; y < 8; y++) { for (let x = 0; x < 8; x++) { const v = D.board[y * 8 + x]; grid += v === GOLD ? '🟨' : v ? '🟫' : '⬜'; } grid += '\n'; }
    const s = `Owlstone Blocks #${day + 1}\n${'⭐'.repeat(d?.stars || 0)} ${d ? t('{0} block', d.used) : ''}\n${grid}https://apps.apple.com/app/id${APP_STORE_ID}`;
    G.share(s); G.st8Once('dagens_delad');
  },
  shareInvite() { G.share(t('Bygg klostret med mig i Owlstone Blocks! Min vänkod: {0}', V.kod) + `\nhttps://apps.apple.com/app/id${APP_STORE_ID}`); G.st8Once('van_inbjudan'); },
  async share(textS) {
    try { if (navigator.share) { await navigator.share({ text: textS }); return; } } catch (e) { if (e?.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(textS); G.flash = { s: t('Kopierat!'), life: 2 }; } catch { /* ok */ }
    window.__ob.shared = textS;
  },
  deepLink(o) {
    G.goto('start');
    if (o === 'gava') G.menus.show('gift'); else if (o === 'vanner') G.menus.show('friends'); else G.menus.show('daily');
  },
};
window.__ob = { G, scene: null, save, ui };
G.menus = makeMenus(G);
resize();
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => setTimeout(resize, 200));

// ---------- rita ----------
let last = performance.now(), ambT = 8;
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#1d1c28'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(S, 0, 0, S, OX, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, ui.W, ui.H); ctx.clip();
  ui.ctx = ctx; ui.begin(); ui.markScrolls();
  setWinter(festNow());   // Vinterljus i klostret: snö på kullen och klostret under händelsen
  G.scene?.draw(ctx, dt);
  G.menus.draw(ctx, dt);
  if (G.flash) {
    G.flash.life -= dt;
    if (G.flash.life <= 0) G.flash = null;
    else { const w0 = tw(G.flash.s) + 16; nine(ctx, 'panel_dark', (ui.W - w0) >> 1, ui.H - ui.safeB - 26, w0, 17); text(ctx, G.flash.s, ui.W >> 1, ui.H - ui.safeB - 21, { align: 'center', color: C.cream }); }
  }
  ctx.restore();
  // breda skärmar (iPad): spelet är högst 264 punkter brett – kanterna sträcks ut så att himlen och ängen når hela vägen
  if (OX > 0) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const R = OX + ui.W * S;
    ctx.drawImage(canvas, OX, 0, 1, canvas.height, 0, 0, OX, canvas.height);
    if (R < canvas.width) ctx.drawImage(canvas, R - 1, 0, 1, canvas.height, R, 0, canvas.width - R, canvas.height);
  }
  // kullens småljud: en uggla då och då på startskärmen
  ambT -= dt; if (ambT <= 0) { ambT = 14 + Math.random() * 20; if (G.sceneName === 'start' && !G.menus.open) play('hoo'); }
  requestAnimationFrame(frame);
}

// ---------- inmatning ----------
const pts = new Map();
const toUi = (e) => [Math.floor((e.clientX * dpr - OX) / S), Math.floor(e.clientY * dpr / S)];
canvas.addEventListener('pointerdown', (e) => {
  unlockAudio(); loop('amb', 1);
  canvas.setPointerCapture?.(e.pointerId);
  const [x, y] = toUi(e);
  const p = { x, y, sx: x, sy: y };
  pts.set(e.pointerId, p);
  if (pts.size > 1) return;
  const r = ui.pointerDown(x, y);
  p.ui = !!r;
  p.scroll = ui.scrollAt(x, y);
  if (p.scroll) p.sy0 = p.scroll.y;
  if (!r && !G.menus.open) G.scene?.pointerDown?.(x, y);
});
canvas.addEventListener('pointermove', (e) => {
  const p = pts.get(e.pointerId); if (!p) return;
  const [x, y] = toUi(e); p.x = x; p.y = y;
  if (p.scroll) { if (Math.abs(y - p.sy) > 3) p.scrolled = true; if (p.scrolled) p.scroll.y = Math.max(0, Math.min(p.scroll.max, p.sy0 - (y - p.sy))); return; }
  if (!p.ui && !G.menus.open) G.scene?.pointerMove?.(x, y);
});
function up(e) {
  const p = pts.get(e.pointerId); if (!p) return;
  pts.delete(e.pointerId);
  const [x, y] = toUi(e);
  const moved = Math.abs(x - p.sx) + Math.abs(y - p.sy) > 6;
  if (p.scroll && p.scrolled) { ui.pointerDown(-1, -1); return; }
  if (p.ui) { if (!moved) ui.tap(p.sx, p.sy); ui.pointerDown(-1, -1); return; }
  if (!G.menus.open) G.scene?.pointerUp?.(x, y);
  ui.pointerDown(-1, -1);
}
canvas.addEventListener('pointerup', up);
canvas.addEventListener('pointercancel', (e) => { pts.delete(e.pointerId); ui.pointerDown(-1, -1); G.scene?.pointerUp?.(); });
canvas.addEventListener('wheel', (e) => { e.preventDefault(); const [x, y] = toUi(e); const s = ui.scrollAt(x, y); if (s) s.y = Math.max(0, Math.min(s.max, s.y + e.deltaY * 0.3)); }, { passive: false });
window.addEventListener('keydown', (e) => { if (e.key === 'Escape') { if (G.menus.open) G.menus.hide(); else if (G.sceneName === 'play') G.menus.show('pause'); else if (G.sceneName !== 'start') G.goto('start'); } });

// ---------- appen kommer fram / går undan ----------
document.addEventListener('visibilitychange', () => { if (document.hidden) persist(); });
window.addEventListener('pagehide', () => persist());
// speldagar (betygsfrågan kräver några)
{ const d = new Date(), k = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; if (!save.days.includes(k)) { save.days.push(k); if (save.days.length > 90) save.days.shift(); persist(); } }

// ---------- start ----------
save.sessions = (save.sessions || 0) + 1; persist();
try { window.stats8?.start(STATS_APP, { version: VERSION, befintlig: false }); } catch { /* ingen statistik */ }
startNotify(G);
startShop((k) => { if (k) G.onBought(k); });
startGC();   // Game Center: tyst inloggning i bakgrunden, spelet väntar aldrig
setTimeout(() => gcCheck(), 3000);   // det som klarats innan Game Center fanns (köas tills inloggningen är klar)
for (const m of MORE) { const im = new Image(); im.onload = () => { G.moreIcons[m.id] = im; }; im.src = `img/more/${m.id}.jpg`; }
newOwls();
fetchKonfig(); syncOwl(); if (festLit()) gcFest();   // Vinterljus: datumen från servern, ugglan och prestationen
loadAssets().then(() => {
  // första starten går rakt in i spelet (ingen meny, ingen fråga): första omgången med Abbot Hoos genomgång
  if (!save.tut.done && !save.rounds) G.goto('play', { fresh: true }); else G.goto('start');
  requestAnimationFrame((n) => { last = n; frame(n); });
  window.__ob.ready = true;
});
