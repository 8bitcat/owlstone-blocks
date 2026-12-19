// Provet för rutornas kanter: öppnar varje ruta på fyra iPhone-bredder och räknar tryckytor som hamnar
// utanför skärmen (apprapporten 19 dec, u6: krysset stack ut på 430 pt).   PORT=9131 node tools/kant-prov.mjs
import { chromium } from 'playwright';
import { startServer } from './serve.mjs';
const PORT = +(process.env.PORT || 8988);
const MENUS = [['pause'], ['rescue', { score: 10 }], ['shop'], ['offer', 'verktyg'], ['offer', 'kista'], ['gift'], ['daily'], ['fest'], ['abbey'], ['settings'], ['lang'], ['guide'], ['gc'], ['more'], ['friends'], ['notis']];
const srv = await startServer(PORT); const b = await chromium.launch(); let fel = 0;
for (const [w, h] of [[375, 667], [390, 844], [402, 874], [430, 932]]) {
  const p = await (await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, locale: 'sv-SE' })).newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.route('**/*8bitcat.io/**', (r) => r.fulfill({ status: 204, body: '' }));
  await p.addInitScript(() => localStorage.setItem('owlstone.save', JSON.stringify({ v: 1, tut: { done: 1, start: 2 }, rounds: 3, film: 1, mortar: 600, sessions: 1 })));
  await p.goto(`http://127.0.0.1:${PORT}/index.html?safe=1`); await p.waitForFunction(() => window.__ob?.ready);
  const ut = await p.evaluate(async (MENUS) => {
    const { ui, G } = window.__ob, out = [], o = ui.hit, ob = ui.block; let rec = [];
    ui.hit = (x, y, w, h, f, opt) => { rec.push([x, y, w, h]); return o(x, y, w, h, f, opt); };
    for (const [m, a] of MENUS) {
      G.menus.show(m, a ?? null); rec = []; await new Promise((r) => setTimeout(r, 120));
      const bad = rec.filter(([x, , w]) => x < 0 || x + w > ui.W);
      if (bad.length) out.push(`${m}: ${bad.length} (${JSON.stringify(bad[0])})`);
      G.menus.hide();
    }
    ui.hit = o; ui.block = ob; return { W: ui.W, out };
  }, MENUS);
  console.log(`${w} pt (W ${ut.W}): ${ut.out.length ? '✗ ' + ut.out.join(', ') : '✓ alla tryckytor inom skärmen'}${errs.length ? ' FEL ' + errs.join('|') : ''}`);
  fel += ut.out.length + errs.length;
}
await b.close(); srv.close(); process.exit(fel ? 1 : 0);
