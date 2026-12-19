// Provet för genomgången på riktiga tryck (grundregel 1c): första omgångens nedtoning, och startskärmens
// steg Kloster → Dagens som bara går vidare när just den knappen trycks.
//   PORT=9124 node tools/coach-prov.mjs [bildmapp]
import { chromium } from 'playwright';
import { startServer } from './serve.mjs';
const PORT = +(process.env.PORT || 8987), OUT = process.argv[2];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let fel = 0; const check = (ok, s) => { console.log((ok ? '✓ ' : '✗ ') + s); if (!ok) fel++; };
const srv = await startServer(PORT);
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, locale: 'sv-SE' });
const page = await ctx.newPage(); const errs = [];
page.on('pageerror', (e) => errs.push(e.message));
await page.route('**/stats.8bitcat.io/**', (r) => r.fulfill({ status: 204, body: '' }));
await page.route('**/owlstone.8bitcat.io/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' }));
await page.goto(`http://127.0.0.1:${PORT}/index.html?safe=1`);
await page.waitForFunction(() => window.__ob?.ready); await wait(800);
const ev = (fn, a) => page.evaluate(fn, a);
const shot = async (n) => { if (OUT) await page.screenshot({ path: `${OUT}/${n}.png` }); };
await shot('1-forsta');
// tryck mitt på skärmen (nedtonat) ska inte göra något; dra blocket enligt bubblan
await ev(() => window.__ob.play.placeAt(0, 3, 7)); await wait(2500); await shot('2-efter-raden');
// startskärmen efter första omgången
await ev(async () => { const s = await import('/js/state.js'); s.save.rounds = 1; s.save.cur = null; s.persist(); window.__ob.G.goto('start'); });
await wait(900); await shot('3-start-kloster');
const px = (x, y) => ev(([x, y]) => { const r = window.__ob.ui.find(x, y); if (r) r.f(x, y); return !!r; }, [x, y]);
const W = await ev(() => window.__ob.ui.W), H = await ev(() => window.__ob.ui.H), sb = await ev(() => window.__ob.ui.safeB);
const bw = Math.floor((W - 36) / 3), y2 = H - sb - 70 + 36 + 13;
await px(W / 2, H - sb - 70 + 15);   // Spela: ska inte reagera
check(await ev(() => window.__ob.scene) === 'start', 'Spela går inte att trycka på under steget Kloster');
await px(14 + bw / 2, y2);
check(await ev(() => window.__ob.G.menus.open) === 'abbey', 'trycket på Kloster öppnar klostret');
await wait(500); await shot('4-kloster');
await ev(() => window.__ob.G.menus.hide()); await wait(500); await shot('5-start-dagens');
await px(14 + bw / 2, y2);
check(await ev(() => window.__ob.G.menus.open) == null, 'Kloster går inte att trycka på under steget Dagens');
await px(18 + bw + bw / 2, y2);
check(await ev(() => window.__ob.G.menus.open) === 'daily', 'trycket på Dagens öppnar Dagens pussel');
await ev(() => window.__ob.G.menus.hide()); await wait(400);
check(await ev(async () => (await import('/js/state.js')).save.tut.start) === 2, 'genomgången är klar och kommer inte igen');
await shot('6-start-fri');
check(!errs.length, 'inga fel i sidan ' + errs.join(' | '));
await browser.close(); srv.close();
console.log(fel ? `\n${fel} fel.` : '\nAllt gick igenom.'); process.exit(fel ? 1 : 0);
