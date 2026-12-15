// Skärmbilder av menyerna på ett eller flera språk, för att se att texterna får plats och att inga tecken saknas:
//   node tools/sprak-bilder.mjs de pl [--size iphone|mini|ipad]   → shots/sprak-<id>-<ruta>.png
// Rutorna: startskärmen, Inställningar, språkvalet, guiden, butiken, vännerna, klostret och en omgång.
// Saknas språkfilen visas engelskan (och servern svarar 404 på js/i18n/<id>.js – det räknas inte som fel här).
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from './serve.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'shots');
fs.mkdirSync(OUT, { recursive: true });
const PORT = 8987;
const argv = process.argv.slice(2), sz = argv.includes('--size') ? argv[argv.indexOf('--size') + 1] : 'mini';
const langs = argv.filter((a, i) => !a.startsWith('--') && argv[i - 1] !== '--size');
if (!langs.length) { console.log('ange språk: node tools/sprak-bilder.mjs de pl'); process.exit(1); }
const SIZES = {
  iphone: { viewport: { width: 402, height: 874 }, deviceScaleFactor: 2 },
  mini: { viewport: { width: 375, height: 667 }, deviceScaleFactor: 2 },   // den minsta skärmen spelet visas på
  ipad: { viewport: { width: 1032, height: 1376 }, deviceScaleFactor: 1 },
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const seed = (page) => page.evaluate(async () => { const st = await import('/js/state.js'); Object.assign(st.save, { mortar: 3600, film: 99, tut: { done: 1 }, cur: null, best: 2140, rounds: 14, days: ['a', 'b', 'c'], sessions: 6 }); st.persist(); });
const menu = (name, a) => async (page) => { await page.evaluate(([n, x]) => { const G = window.__ob.G; G.menus.hide(); G.goto('start'); G.menus.show(n, x); }, [name, a ?? null]); await wait(900); };
const SCENES = {
  start: async (page) => { await page.evaluate(() => { window.__ob.G.menus.hide(); window.__ob.G.goto('start'); }); await wait(1200); },
  settings: menu('settings'), lang: menu('lang'), guide: menu('guide'), shop: menu('shop'), friends: menu('friends'), abbey: menu('abbey'),
  play: async (page) => { await page.evaluate(() => { window.__ob.G.menus.hide(); window.__ob.G.goto('play', { fresh: true }); }); await wait(700); },
};

const srv = await startServer(PORT);
const browser = await chromium.launch();
let fel = 0;
for (const id of langs) {
  const ctx = await browser.newContext({ ...SIZES[sz], isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error' && !/404/.test(m.text())) errors.push(m.text()); });
  await page.route('**/stats.8bitcat.io/**', (r) => r.fulfill({ status: 204, body: '' }));
  await page.route('**/owlstone.8bitcat.io/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, kod: 'KLM4PQ', namn: { a: 0, v: 0, n: 42 }, vanner: [{ kod: 'ABC234', namn: { a: 2, v: 1, n: 17 }, inne: true, dagens: { t: 102, h: 0, s: 3 }, svit: 9 }, { kod: 'XYZ789', namn: { a: 5, v: 4, n: 63 }, inne: false, dagens: null, svit: 0 }] }) }));
  await page.goto(`http://127.0.0.1:${PORT}/index.html?lang=${id}&safe=1`);
  await page.waitForFunction(() => window.__ob?.ready);
  await seed(page);
  for (const [name, f] of Object.entries(SCENES)) {
    await f(page);
    await page.screenshot({ path: path.join(OUT, `sprak-${id}-${name}.png`) });
  }
  console.log(`✓ ${id}: ${Object.keys(SCENES).length} bilder i shots/sprak-${id}-*.png`);
  if (errors.length) { fel++; console.log('  FEL I SIDAN:\n  ' + [...new Set(errors)].slice(0, 8).join('\n  ')); }
  await ctx.close();
}
await browser.close(); srv.close();
process.exit(fel ? 1 : 0);
