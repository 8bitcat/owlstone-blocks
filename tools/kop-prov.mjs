// Provet för köpmätningen (stats8 version 2, apprapporten 19 dec, p1): butiken öppnas, ett testköp görs och
// statistiken får butik, kop_start och kop med sku och plats.   PORT=9157 node tools/kop-prov.mjs
import { chromium } from 'playwright';
import { startServer } from './serve.mjs';
const PORT = +(process.env.PORT || 8990);
let fel = 0; const check = (ok, s) => { console.log((ok ? '✓ ' : '✗ ') + s); if (!ok) fel++; };
const srv = await startServer(PORT); const b = await chromium.launch();
const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'sv-SE' })).newPage();
const sent = []; const errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.route('**/stats.8bitcat.io/**', (r) => { sent.push(r.request().postData() || ''); r.fulfill({ status: 204, body: '' }); });
await p.route('**/owlstone.8bitcat.io/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }));
await p.addInitScript(() => { Object.defineProperty(navigator, 'webdriver', { get: () => false }); localStorage.setItem('owlstone.save', JSON.stringify({ v: 1, tut: { done: 1, start: 2, coachS: 9 }, rounds: 3, sessions: 1 })); });
await p.goto(`http://127.0.0.1:${PORT}/index.html?stats8=1&testkop=1&safe=1`); await p.waitForFunction(() => window.__ob?.ready);
await p.evaluate(() => window.__ob.G.menus.show('shop', 'verktyg'));
const r = await p.evaluate(async () => (await import('/js/shop.js')).buy('verktyg'));
check(r === 'ok', 'testköpet går igenom (' + r + ')');
await p.evaluate(() => window.stats8?.skicka?.()); await p.waitForTimeout(2500);
const all = sent.join('\n');
for (const n of ['kop_start', '"kop"', 'io.eightbitcat.owlstone.verktyg', 'butik_verktyg']) check(all.includes(n), `statistiken har ${n}`);
check(!errs.length, 'inga fel i sidan ' + errs.join(' | '));
if (fel) console.log(all.slice(0, 600));
await b.close(); srv.close(); console.log(fel ? `\n${fel} fel.` : '\nAllt gick igenom.'); process.exit(fel ? 1 : 0);
