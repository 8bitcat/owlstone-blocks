// Skärmbilder av spelet (Playwright): node tools/shot.mjs [--only namn] [--en] [--size mini|iphone|ipad]
//   node tools/shot.mjs --butik [--en]   App Store-bilderna ur riktigt spel (aldrig startskärmen, APPLE-FEL 2.3.3):
//   app/store/skarmbilder/<en|sv>/iphone69-N.png (1320×2868), iphone65-N.png (1242×2688), ipad-N.png (2064×2752)
//   → shots/<storlek>-<namn>.png. Scenerna ställs upp med spelets egna testkrokar (window.__ob).
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from './serve.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'shots');
fs.mkdirSync(OUT, { recursive: true });
const PORT = +(process.env.PORT || 8982);
const arg = (n) => (process.argv.includes('--' + n) ? process.argv[process.argv.indexOf('--' + n) + 1] : null);
let only = arg('only'); const lang = arg('lang') || (process.argv.includes('--en') ? 'en' : 'sv');
const SIZES = {
  iphone: { viewport: { width: 402, height: 874 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
  mini: { viewport: { width: 375, height: 812 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
  ipad: { viewport: { width: 1032, height: 1376 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  iphone69: { viewport: { width: 440, height: 956 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
  iap: { viewport: { width: 414, height: 736 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true },   // 1242×2208, köpens granskningsbild
  iphone65: { viewport: { width: 414, height: 896 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
};
const BUTIK = process.argv.includes('--butik') ? ['drag', 'kombo', 'film', 'dagens', 'kloster'] : null;
const sizes = arg('size') ? [arg('size')] : BUTIK ? ['iphone69', 'iphone65', 'ipad'] : ['iphone'];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// spara-läge: genomgången klar, en bit in i klostret
const seed = (page, mortar, film = 99) => page.evaluate(async ([m, f]) => { const st = await import('/js/state.js'); Object.assign(st.save, { mortar: m, film: f, tut: { done: 1, start: 2, coachS: 99, quests: 1, mortar: 1 }, cur: null, best: 2140, rounds: 14, days: ['a', 'b', 'c', 'd', 'e'], sessions: 6 }); st.persist(); }, [mortar, film]);
// en spelplan mitt i en omgång: rad 6 och 7 saknar två stenar, o2 på (2,6) rensar båda
const BOARD = ['11.2233.', '1..2.33.', '44.....2', '4..1...2', '333.1.22', '..2...4.', '41..2134', '32..4412'];
async function board(page, tray = ['o2', 'l4b', 'i3v'], score = 1260) {
  await page.evaluate(([B, tr, sc]) => { const p = window.__ob.play, S = p.S; B.join('').split('').forEach((ch, i) => { S.board[i] = ch === '.' ? 0 : +ch; }); S.tray = tr; S.score = sc; S.combo = 1; }, [BOARD, tray, score]);
}
const goPlay = async (page) => { await page.evaluate(() => { window.__ob.G.menus.hide(); window.__ob.G.goto('play', { fresh: true }); }); await wait(400); };
const SCENES = {
  async drag(page) { await seed(page, 3600); await goPlay(page); await board(page); await page.evaluate((s) => { window.__ob.play.dragTo(0, 2, 6); window.__ob.play.say(s, 'think'); }, lang === 'en' ? 'Hmm. Where will the big block fit?' : 'Hmm. Var får det stora blocket plats?'); await wait(900); },
  async kombo(page) { await seed(page, 3600); await goPlay(page); await board(page); await page.evaluate(() => window.__ob.play.placeAt(0, 2, 6)); await wait(380); },
  async film(page) { await seed(page, 2850, 2); await page.evaluate(() => { window.__ob.G.menus.hide(); window.__ob.G.goto('start'); }); await wait(5200); },
  async dagens(page) {
    await seed(page, 3600); await page.evaluate(() => { window.__ob.G.menus.hide(); window.__ob.G.goto('play', { mode: 'daily' }); }); await wait(400);
    await page.evaluate(async () => { const p = window.__ob.play, b = await import('/js/blocks.js'); for (let k = 0; k < 4; k++) { const t = p.tray(); let done = false; for (let i = 0; i < t.length && !done; i++) { const s = b.SHAPE[t[i]]; if (!s) continue; for (let y = 7; y >= 0 && !done; y--) for (let x = 0; x < 8 && !done; x++) if (b.canPlace(p.S.board, s, x, y)) { p.placeAt(i, x, y); done = true; } } } });
    await wait(2600);
  },
  async kloster(page) { await seed(page, 9000); await page.evaluate(() => { window.__ob.G.menus.hide(); window.__ob.G.goto('start'); window.__ob.G.menus.show('abbey'); }); await wait(1200); },
  async stenar(page) { await seed(page, 9000); await page.evaluate(() => { window.__ob.G.menus.hide(); window.__ob.G.goto('start'); window.__ob.G.menus.show('abbey', 1); }); await wait(1000); },
  async ugglor(page) { await seed(page, 9000); await page.evaluate(async () => { const st = await import('/js/state.js'); st.save.owls = { sno: 1, katt: 1 }; window.__ob.G.menus.hide(); window.__ob.G.goto('start'); window.__ob.G.menus.show('abbey', 2); }); await wait(1000); },
  async guide(page) { await seed(page, 3600); await page.evaluate(() => { window.__ob.G.menus.hide(); window.__ob.G.goto('start'); window.__ob.G.menus.show('guide'); }); await wait(900); },
  async guide2(page) { await page.evaluate(() => { window.__ob.G.menus.show('guide'); }); await page.evaluate(() => { for (let i = 0; i < 3; i++) window.__ob.G.menus.hide && 0; }); await wait(300); },
  async start(page) { await seed(page, 9000); await page.evaluate(() => { window.__ob.G.menus.hide(); window.__ob.G.goto('start'); }); await wait(1500); },
  async butik(page) { await seed(page, 3600); await page.evaluate(() => { window.__ob.G.menus.hide(); window.__ob.G.goto('start'); window.__ob.G.menus.show('shop'); }); await wait(1200); },
};

const srv = await startServer(PORT);
const browser = await chromium.launch();
const errors = [];
for (const sz of sizes) {
  const ctx = await browser.newContext({ ...SIZES[sz], bypassCSP: true });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('response', (r) => { if (r.status() >= 400) errors.push(r.status() + ': ' + r.url()); });
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.route('**/stats.8bitcat.io/**', (r) => r.fulfill({ status: 204, body: '' }));
  await page.route('**/owlstone.8bitcat.io/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, kod: 'KLM4PQ', namn: { a: 0, v: 0, n: 42 }, vanner: [{ kod: 'ABC234', namn: { a: 2, v: 1, n: 17 }, inne: true, dagens: { t: 102, h: 0, s: 3 }, svit: 9 }, { kod: 'XYZ789', namn: { a: 5, v: 4, n: 63 }, inne: false, dagens: null, svit: 0 }] }) }));
  await page.goto(`http://127.0.0.1:${PORT}/index.html?lang=${lang}${sz === 'ipad' ? '' : '&safe=1'}`);
  await page.waitForFunction(() => window.__ob?.ready);
  if (BUTIK) {
    const dir = path.join(ROOT, 'app', 'store', 'skarmbilder', lang); fs.mkdirSync(dir, { recursive: true });
    let n = 0;
    for (const name of BUTIK) { await SCENES[name](page); await page.screenshot({ path: path.join(dir, `${sz === 'ipad' ? 'ipad' : sz}-${++n}.png`) }); console.log('✓ butik', lang, sz, n, name); }
    await ctx.close(); continue;
  }
  for (const [name, f] of Object.entries(SCENES)) {
    if (only && !only.split(',').includes(name)) continue;
    await f(page);
    await page.screenshot({ path: path.join(OUT, `${sz}-${name}${lang === 'sv' ? '' : '-' + lang}.png`) });
    console.log('✓', sz, name);
  }
  await ctx.close();
}
await browser.close(); srv.close();
if (errors.length) { console.log('FEL I SIDAN:\n' + [...new Set(errors)].slice(0, 12).join('\n')); process.exit(1); }
