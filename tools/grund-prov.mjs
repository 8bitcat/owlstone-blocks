// Provet för grunddelarna som skrevs om 19 dec (likhetskollen): syntljuden när inga ljudfiler finns, slingan och
// musiken, och Game Center-kön med en låtsasplugin (värden före inloggningen skickas efteråt, bästa värdet vinner,
// färst block vinner i dagens lista, en prestation skickas inte två gånger).   PORT=9181 node tools/grund-prov.mjs
import { chromium } from 'playwright';
import { startServer } from './serve.mjs';
const PORT = +(process.env.PORT || 8992);
let fel = 0; const check = (ok, s) => { console.log((ok ? '✓ ' : '✗ ') + s); if (!ok) fel++; };
const srv = await startServer(PORT); const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage();
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.route('**/*8bitcat.io/**', (r) => r.fulfill({ status: 204, body: '' }));
await p.route('**/audio/**', (r) => r.fulfill({ status: 404, body: '' }));
await p.addInitScript(() => {
  window.__gcLog = [];
  window.__gcTest = {
    inne: false,
    login() { return Promise.resolve({ authenticated: this.inne, displayName: 'Prov' }); },
    submitScore(a) { window.__gcLog.push(['lb', a.leaderboardId, a.value]); return Promise.resolve({ ok: true }); },
    reportAchievement(a) { window.__gcLog.push(['ach', a.achievementId, a.percent]); return Promise.resolve({ ok: true }); },
    show() { return Promise.resolve({ shown: true }); },
    addListener(n, f) { window.__gcAuth = f; return Promise.resolve(); },
  };
});
await p.goto(`http://127.0.0.1:${PORT}/index.html?safe=1`); await p.waitForFunction(() => window.__ob?.ready);
const r = await p.evaluate(async () => {
  const S = await import('/js/sound.js');
  S.unlockAudio(); await new Promise((r) => setTimeout(r, 800));
  for (const n of ['click', 'open', 'close', 'page', 'fel', 'lift', 'land', 'clear', 'combo', 'bell', 'chisel', 'swap', 'mortar', 'hoo', 'screech', 'candle', 'room', 'record', 'over', 'gift', 'buy']) S.play(n);
  S.play('room', { delay: 0.1 }); S.loop('amb', 1); S.music('spel'); S.setMuted(true); S.setMuted(false); S.setMusicOff(true); S.setMusicOff(false);
  await new Promise((r) => setTimeout(r, 400));
  return window.__obSound.status();
});
check(r.ctx && r.failed.length > 0 && r.loaded.length === 0, `utan ljudfiler: ${r.failed.length} filer saknas och syntljuden spelas i stället`);
check(r.loopSynth.amb === true && r.loops.amb > 0, 'vinden på kullen går med reserven');
const g = await p.evaluate(async () => {
  const G = await import('/js/gamecenter.js');
  await G.gcScore('best_score', 500); await G.gcScore('best_score', 800); await G.gcScore('best_score', 300);
  await G.gcScore('daily', 14); await G.gcScore('daily', 11); await G.gcAchieve('first_line'); await G.gcAchieve('room_6', 40); await G.gcAchieve('room_6', 20);
  const fore = window.__gcLog.length;
  window.__gcTest.inne = true; window.__gcAuth({ authenticated: true, displayName: 'Prov' });
  await new Promise((r) => setTimeout(r, 300));
  await G.gcAchieve('first_line');   // redan skickad: ska inte gå iväg igen
  const shown = await G.gcShow('achievements');
  return { fore, log: window.__gcLog, state: G.gcState(), shown };
});
const L = JSON.stringify(g.log);
check(g.fore === 0, 'inget skickas före inloggningen');
check(L.includes('"owlstone.best_score",800') && !L.includes(',500]') && L.includes('"owlstone.daily",11') && !L.includes('"owlstone.daily",14'), 'kön skickar bästa värdet (800) och färst block i dagens lista (11)');
check(L.includes('"owlstone.room_6",40') && g.log.filter((x) => x[1] === 'owlstone.first_line').length === 1, 'prestationerna går iväg en gång, med högsta procenten');
check(g.state.authenticated && g.state.name === 'Prov' && g.shown, 'gcState och gcShow');
check(!errs.length, 'inga fel i sidan ' + errs.join(' | '));
await b.close(); srv.close(); console.log(fel ? `\n${fel} fel.` : '\nAllt gick igenom.'); process.exit(fel ? 1 : 0);
