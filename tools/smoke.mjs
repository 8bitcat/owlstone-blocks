// Snabbtest: laddar spelet i Playwright, går igenom scenerna och samlar konsolfel.
//   node tools/smoke.mjs [--en]  → shots/smoke-*.png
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
const VP = { iphone: [402, 874, 2], se: [375, 667, 2], ipad: [1032, 1376, 1] }[process.env.SIZE || 'iphone'];
const ctx = await browser.newContext({ viewport: { width: VP[0], height: VP[1] }, deviceScaleFactor: VP[2], isMobile: true, hasTouch: true, locale: lang === 'en' ? 'en-US' : 'sv-SE' });
const page = await ctx.newPage();
const errs = [];
page.on('pageerror', (e) => errs.push('pageerror: ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 4).join('\n')));
page.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
page.on('requestfailed', (r) => errs.push('reqfail: ' + r.url()));
page.on('response', (r) => { if (r.status() >= 400 && !r.url().includes('manifest-ai')) errs.push(r.status() + ' ' + r.url()); });
const shot = async (n) => { await page.screenshot({ path: path.join(OUT, `smoke-${lang}${process.env.SIZE ? '-' + process.env.SIZE : ''}-${n}.png`) }); console.log('📸', n, errs.length ? `(${errs.length} fel)` : ''); };
const ev = (fn, a) => page.evaluate(fn, a);

await page.goto(`http://127.0.0.1:${PORT}/`);
try { await page.waitForFunction(() => window.__ob?.ready, null, { timeout: 15000 }); } catch (e) { console.log('INTE REDO\n' + errs.join('\n')); await shot('00-hang'); await browser.close(); srv.close(); process.exit(1); }
await wait(1200); await shot('01-forsta');
// placera ett block via testkroken
const fit = await ev(() => { const p = window.__ob.play; if (!p) return 'ingen play'; const t = p.tray(); const B = window.__ob.play.S.board;
  for (let i = 0; i < t.length; i++) if (t[i]) return { i, t: t[i].id || t[i].name || '?' }; return null; });
console.log('tray', JSON.stringify(fit));
const step = async () => ev(async () => { const p = window.__ob.play, b = await import('/js/blocks.js'); const S = p.S, t = p.tray();
  for (let i = 0; i < t.length; i++) { const s = b.SHAPE[t[i]]; if (!s) continue; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if (b.canPlace(S.board, s, x, y)) { p.placeAt(i, x, y); return [i, x, y]; } } return null; });
for (let k = 0; k < 6; k++) { console.log('lägg', JSON.stringify(await step())); await wait(350); }
await wait(800); await shot('02-spel');
for (let k = 0; k < 40; k++) { const r = await step(); if (!r) break; await wait(60); }
await wait(1500); await shot('03-efter');
await ev(() => window.__ob.G.menus.hide()); await ev(() => window.__ob.G.goto('start')); await wait(1200); await shot('04-start');
for (const m of ['shop', 'abbey', 'settings', 'gift', 'daily', 'friends', 'more', 'pause']) {
  await ev((m) => { try { window.__ob.G.menus.show(m); } catch (e) { console.error('meny ' + m + ': ' + e.message); } }, m); await wait(700); await shot('05-meny-' + m);
  await ev(() => window.__ob.G.menus.hide()); await wait(150);
}
await ev(() => window.__ob.G.goto('play', { mode: 'daily' })); await wait(1000); await shot('06-dagens');
await ev(async () => { const s = await import('/js/state.js'); s.save.mortar = 600; s.save.spent = 0; s.persist(); window.__ob.G.goto('start'); }); await wait(2500); await shot('07-film');
await wait(3000); await shot('08-film2');
const seedStart = (m, extra = '') => ev(async ([m, extra]) => { const s = await import('/js/state.js'); s.save.mortar = m; s.save.film = 99; s.save.cur = null; s.persist(); window.__ob.G.menus.hide(); window.__ob.G.goto('start'); }, [m, extra]);
await seedStart(0); await wait(1500); await shot('09-start-tom');
await seedStart(9000); await wait(1500); await shot('10-start-mitt');
await ev(() => window.__ob.G.menus.show('abbey')); await wait(700); await shot('11-kloster');
await seedStart(35000); await wait(1500); await shot('12-start-klart');
await ev(async () => { const s = await import('/js/state.js'); s.save.mortar = 9000; s.save.film = 5; s.persist(); window.__ob.G.menus.hide(); window.__ob.G.goto('start'); }); await wait(4000); await shot('13-film-mitt');
await ev(() => { window.__ob.G.menus.hide(); window.__ob.G.goto('play', {}); }); await wait(1500); await shot('14-spel-mitt');
console.log(errs.length ? '\nFEL:\n' + [...new Set(errs)].join('\n') : '\nInga fel.');
await browser.close(); srv.close();
