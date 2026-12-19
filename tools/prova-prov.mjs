// Provet för provomgången (apprapporten 19 dec, p3): efter tredje omgången erbjuds fjärde facket gratis en omgång,
// omgången har fyra fack, och efter den kommer erbjudandet «Behåll facket för alltid».   PORT=9158 node tools/prova-prov.mjs
import { chromium } from 'playwright';
import { startServer } from './serve.mjs';
const PORT = +(process.env.PORT || 8991);
let fel = 0; const check = (ok, s) => { console.log((ok ? '✓ ' : '✗ ') + s); if (!ok) fel++; };
const srv = await startServer(PORT); const b = await chromium.launch();
const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'sv-SE' })).newPage();
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.route('**/*8bitcat.io/**', (r) => r.fulfill({ status: 204, body: '' }));
await p.addInitScript(() => { if (!localStorage.getItem('owlstone.save')) localStorage.setItem('owlstone.save', JSON.stringify({ v: 1, tut: { done: 1, start: 2, coachS: 99 }, rounds: 2, sessions: 1, asked: { notis: 1 } })); });
await p.goto(`http://127.0.0.1:${PORT}/index.html?safe=1`); await p.waitForFunction(() => window.__ob?.ready);
const ev = (fn, a) => p.evaluate(fn, a);
const runda = async () => { await ev(() => window.__ob.G.goto('play', { fresh: true })); await p.waitForTimeout(300); await ev(() => window.__ob.play.finish()); await p.waitForTimeout(400); await ev(() => { window.__ob.G.menus.hide(); window.__ob.G.goto('start'); }); await p.waitForTimeout(700); };
await runda();
check(await ev(() => window.__ob.G.menus.open) === 'prova', 'efter tredje omgången: rutan «Prova gratis»');
// tryck på «Prova nu»: den andra knappen nedifrån i rutan (den nedersta är «Inte nu»)
await ev(() => { const { ui } = window.__ob; const seen = []; for (let y = ui.H - 1; y > 0; y -= 1) { const r = ui.find(ui.W / 2, y); if (r && !r.opt?.block && !seen.includes(r)) { seen.push(r); if (seen.length === 2) { r.f(); return; } } } });
await p.waitForTimeout(400);
const slots = await ev(() => window.__ob.play?.layout().slots.length);
check(slots === 4, `provomgången har fyra fack (${slots})`);
await ev(() => window.__ob.play.finish()); await p.waitForTimeout(400); await ev(() => { window.__ob.G.menus.hide(); window.__ob.G.goto('start'); }); await p.waitForTimeout(700);
const o = await ev(() => ({ open: window.__ob.G.menus.open, arg: window.__ob.G.menus.arg }));
check(o.open === 'offer' && o.arg === 'verktyg', `efter provomgången: erbjudandet på verktyget (${o.open} ${o.arg})`);
await ev(() => window.__ob.G.menus.hide()); await ev(() => window.__ob.G.goto('play', { fresh: true })); await p.waitForTimeout(300);
check(await ev(() => window.__ob.play.layout().slots.length) === 3, 'nästa omgång har tre fack igen');
check(!errs.length, 'inga fel i sidan ' + errs.join(' | '));
await b.close(); srv.close(); console.log(fel ? `\n${fel} fel.` : '\nAllt gick igenom.'); process.exit(fel ? 1 : 0);
