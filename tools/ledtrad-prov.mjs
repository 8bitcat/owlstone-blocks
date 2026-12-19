// Provet för ledtråden i dagens pussel (apprapporten 19 dec, m11): efter två misslyckade försök finns
// knappen Ledtråd, och om man följer ledtrådarna hela vägen klaras pusslet.   PORT=9137 node tools/ledtrad-prov.mjs [bild.png]
import { chromium } from 'playwright';
import { startServer } from './serve.mjs';
const PORT = +(process.env.PORT || 8989), OUT = process.argv[2];
let fel = 0; const check = (ok, s) => { console.log((ok ? '✓ ' : '✗ ') + s); if (!ok) fel++; };
const srv = await startServer(PORT); const b = await chromium.launch();
const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, locale: 'sv-SE' })).newPage();
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.route('**/*8bitcat.io/**', (r) => r.fulfill({ status: 204, body: '' }));
await p.addInitScript(() => localStorage.setItem('owlstone.save', JSON.stringify({ v: 1, tut: { done: 1, start: 2, mortar: 1, coachS: 9 }, rounds: 3, film: 0, mortar: 100, sessions: 1 })));
await p.goto(`http://127.0.0.1:${PORT}/index.html?safe=1`); await p.waitForFunction(() => window.__ob?.ready);
const ev = (fn, a) => p.evaluate(fn, a);
await ev(() => window.__ob.G.goto('play', { mode: 'daily' })); await p.waitForTimeout(400);
const knapp = () => ev(() => { const L = window.__ob.play.layout(), r = window.__ob.ui.find(150, L.py + 10); return !!r && r.x >= 100; });
check(!(await knapp()), 'ingen ledtråd innan man försökt');
await ev(async () => { const s = await import('/js/state.js'); s.save.dtry = { day: s.dayNo(), n: 2 }; s.persist(); window.__ob.G.goto('play', { mode: 'daily' }); }); await p.waitForTimeout(400);
check(await knapp(), 'knappen Ledtråd finns efter två försök');
let n = 0, won = false;
for (; n < 40; n++) {
  const st = await ev(() => { const { G, ui } = window.__ob; if (G.menus.open) return 'meny:' + G.menus.open; const L = window.__ob.play.layout(); ui.find(150, L.py + 10).f(); return 'ok'; });
  if (st !== 'ok') { won = st === 'meny:dailywin'; break; }
  await p.waitForTimeout(60);
  const mv = await ev(() => window.__ob.play.hint?.());
  if (!mv) break;
  if (n === 0 && OUT) await p.screenshot({ path: OUT });
  await ev((m) => window.__ob.play.placeAt(m[0], m[1], m[2]), mv); await p.waitForTimeout(250);
}
const open = await ev(() => window.__ob.G.menus.open);
check(won || open === 'dailywin', `ledtrådarna hela vägen klarar pusslet (${n} block, ${open})`);
check(!errs.length, 'inga fel i sidan ' + errs.join(' | '));
await b.close(); srv.close(); console.log(fel ? `\n${fel} fel.` : '\nAllt gick igenom.'); process.exit(fel ? 1 : 0);
