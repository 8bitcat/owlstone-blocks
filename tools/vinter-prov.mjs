// Provet för Vinterljus i klostret (händelsen 18 dec–6 jan): skärmbilder och kontroller i webbläsaren.
//   node tools/vinter-prov.mjs [--en]   → shots/vinter-*.png, exit 0 = allt gick
// Testläget: ?fest i adressen (händelsen pågår oavsett datum), ?fest=2026-12-24 (låtsas att det är den dagen).
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from './serve.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'shots'); fs.mkdirSync(OUT, { recursive: true });
const PORT = +(process.env.PORT || 8983), lang = process.argv.includes('--en') ? 'en' : 'sv';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const srv = await startServer(PORT);
const browser = await chromium.launch();
let fel = 0;
const ok = (c, s) => { console.log((c ? '✓ ' : '✗ ') + s); if (!c) fel++; };

async function page(q) {
  const ctx = await browser.newContext({ viewport: { width: 402, height: 874 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|ERR_|net::/.test(m.text())) errs.push(m.text()); });
  await p.goto(`http://localhost:${PORT}/index.html?lang=${lang}&safe${q}`);
  await p.waitForFunction(() => window.__ob?.ready, null, { timeout: 20000 });
  await p.evaluate(async () => {
    const st = await import('/js/state.js');
    Object.assign(st.save, { mortar: 3600, film: 99, tut: { done: 1, start: 2, coachS: 5 }, cur: null, best: 2140, rounds: 14, sessions: 6 }); st.persist();
    localStorage.removeItem('owlstone.fest.lage');
    window.__ob.G.menus.hide(); window.__ob.G.goto('start');
  });
  await wait(500);
  p.errs = errs;
  return p;
}
const shot = (p, n) => p.screenshot({ path: path.join(OUT, `vinter-${n}${lang === 'en' ? '-en' : ''}.png`) });

// 1. utanför datumen (i dag före 18 dec, inget ?fest): ingenting syns
{
  const p = await page('');
  const v = await p.evaluate(async () => (await import('/js/vinter.js')).festNow());
  ok(!v || new Date() >= new Date('2026-12-18'), 'utan ?fest före 18 dec: händelsen pågår inte');
  await wait(800); await shot(p, '0-utanfor');
  ok(!p.errs.length, 'inga fel utanför datumen ' + p.errs.join(' | '));
  await p.context().close();
}
// 2. under händelsen: startskärmen, rutan, vinterpusslet, vinsten, ugglan
{
  const p = await page('&fest');
  ok(await p.evaluate(async () => (await import('/js/vinter.js')).festNow()), '?fest: händelsen pågår');
  await wait(1500);
  ok(await p.evaluate(() => window.__ob.G.menus.open === 'fest'), 'rutan visas av sig själv första gången');
  await shot(p, '2-ruta');
  await p.evaluate(() => window.__ob.G.menus.hide()); await wait(700);
  await shot(p, '1-start');
  // vinterpusslet med mästarens drag
  await p.evaluate(() => window.__ob.G.goto('play', { mode: 'vinter' })); await wait(900);
  await shot(p, '3-pussel');
  const info = await p.evaluate(async () => { const B = await import('/js/blocks.js'); const P = window.__ob.play; return { ice: P.S.board.filter((v) => v === B.GOLD).length, path: B.solvePath(P.D) }; });
  ok(info.ice >= 5 && info.path?.length, `vinterpusslet har ${info.ice} isstenar och en lösning i ${info.path?.length} block`);
  for (const [j, x, y] of info.path) { await p.evaluate(([j, x, y]) => window.__ob.play.placeAt(j, x, y), [j, x, y]); await wait(60); }
  await wait(1200);
  ok(await p.evaluate(() => window.__ob.G.menus.open === 'festwin'), 'vinstrutan visas');
  await shot(p, '4-vinst');
  const lage = await p.evaluate(async () => { const v = await import('/js/vinter.js'); return { lit: v.festLit(), done: v.festDoneToday() }; });
  ok(lage.lit === 1 && lage.done, 'en lykta tänd och dagen klar');
  // fem dagar → Vinterugglan
  const owl = await p.evaluate(async () => { const v = await import('/js/vinter.js'); const no = v.festDayNo(); let r; for (let k = 1; k <= 4; k++) r = v.recordFest(no + k); const st = await import('/js/state.js'); return { owl: r.owl, have: !!st.save.owls.vinter }; });
  ok(owl.owl && owl.have, 'femte lyktan ger Vinterugglan');
  await p.evaluate(() => { window.__ob.G.menus.hide(); window.__ob.G.goto('start'); window.__ob.G.menus.show('abbey', 2); }); await wait(600);
  await shot(p, '5-ugglor');
  await p.evaluate(() => { window.__ob.G.menus.hide(); window.__ob.G.menus.show('fest'); }); await wait(600);
  await shot(p, '6-ruta-klar');
  ok(!p.errs.length, 'inga fel under händelsen ' + p.errs.join(' | '));
  await p.context().close();
}
// 3. testdagen ?fest=2027-01-06 (sista dagen) och ?fest=2027-01-07 (efter)
{
  const p = await page('&fest=2027-01-06');
  const r = await p.evaluate(async () => { const v = await import('/js/vinter.js'); return [v.festNow(), v.festDaysLeft()]; });
  ok(r[0] && r[1] === 1, '6 jan: sista dagen');
  await p.evaluate(() => window.__ob.G.menus.hide()); await wait(900); await shot(p, '7-sista');
  await p.context().close();
  const q = await page('&fest=2027-01-07');
  ok(!(await q.evaluate(async () => (await import('/js/vinter.js')).festNow())), '7 jan: händelsen är slut');
  await q.context().close();
}
await browser.close(); srv.close();
console.log(fel ? `\n${fel} fel` : '\nAllt gick.');
process.exit(fel ? 1 : 0);
