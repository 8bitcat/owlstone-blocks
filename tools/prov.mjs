// Provet: spelar igenom Owlstone Blocks i Playwright och kontrollerar reglerna – genomgången, en hel omgång till
// räddningsrutan och slutet, dagens pussel med mästarens drag, rumsfilmen, betygsfrågan och statistiken (stats8).
//   node tools/prov.mjs        (npm test)
import { chromium } from 'playwright';
import { startServer } from './serve.mjs';

const PORT = +(process.env.PORT || 8984);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let fel = 0;
const check = (ok, s) => { console.log((ok ? '✓ ' : '✗ ') + s); if (!ok) fel++; };

const srv = await startServer(PORT);
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 402, height: 874 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'sv-SE' });
const page = await ctx.newPage();
const errs = [], st8 = [];
page.on('pageerror', (e) => errs.push(e.message));
await page.route('**/stats.8bitcat.io/**', async (r) => { try { st8.push(...(JSON.parse(r.request().postData() || '{}').h || [])); } catch { /* */ } r.fulfill({ status: 204, body: '' }); });
await page.route('**/owlstone.8bitcat.io/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' }));
await page.addInitScript(() => { Object.defineProperty(navigator, 'webdriver', { get: () => false }); window.__rated = 0; window.__rateTest = { requestReview() { window.__rated++; return Promise.resolve(); } }; });
await page.goto(`http://127.0.0.1:${PORT}/index.html?stats8=1&safe=1`);
await page.waitForFunction(() => window.__ob?.ready);
await wait(500);
const ev = (fn, a) => page.evaluate(fn, a);

// ---------- 1. första starten: rakt in i genomgången ----------
const first = await ev(() => ({ scene: window.__ob.scene, tray: window.__ob.play?.tray(), row7: window.__ob.play?.S.board.slice(56, 64) }));
check(first.scene === 'play', `första starten går rakt in i spelet (${first.scene})`);
check(JSON.stringify(first.tray) === '["i2","o2","c3a"]' && first.row7[3] === 0 && first.row7[4] === 0, 'genomgången: nästan hel nedersta rad och i2 på hyllan');
await ev(() => window.__ob.play.placeAt(0, 3, 7));
await wait(300);
const tut = await ev(async () => { const s = await import('/js/state.js'); return { done: s.save.tut.done, mortar: s.save.mortar, row7: window.__ob.play.S.board.slice(56, 64) }; });
check(tut.done === 1 && tut.row7.every((v) => v === 0) && tut.mortar > 0, `första raden rensas, genomgången klar, murbruk ${tut.mortar}`);

// ---------- 2. en hel omgång: lägg block tills inget får plats → räddningsrutan → slutet ----------
const greedy = () => ev(async () => {
  const p = window.__ob.play, b = await import('/js/blocks.js');
  if (window.__ob.G.menus.open) return 'meny:' + window.__ob.G.menus.open;
  const t = p.tray();
  for (let i = 0; i < t.length; i++) { const s = b.SHAPE[t[i]]; if (!s) continue; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if (b.canPlace(p.S.board, s, x, y)) { p.placeAt(i, x, y); return 'ok'; } }
  return 'inget';
});
let r = 'ok', n = 0;
while (r === 'ok' && n < 400) { r = await greedy(); n++; if (n % 20 === 0) await wait(30); }
await wait(1400);   // ramen grånar i 0,7 s innan rutan kommer (a5)
let open = await ev(() => window.__ob.G.menus.open);
check(open === 'rescue', `efter ${n} block: räddningsrutan (${open})`);
// räddningen: byt-block en gång
const before = await ev(async () => (await import('/js/state.js')).save.swap);
await ev(() => { const a = window.__ob.G.menus.arg; window.__ob.G.menus.hide(); a.swap(); });
await wait(300);
const after = await ev(async () => ({ swap: (await import('/js/state.js')).save.swap, fits: window.__ob.play.anyFits(), rescued: window.__ob.play.S.rescued }));
check(after.swap === before - 1 && after.rescued, `räddningen med byt-block (${before} → ${after.swap}, nya block passar: ${after.fits})`);
r = 'ok'; n = 0;
while (r === 'ok' && n < 400) { r = await greedy(); n++; if (n % 20 === 0) await wait(30); }
await wait(1600);
open = await ev(() => window.__ob.G.menus.open);
const st = await ev(async () => { const s = (await import('/js/state.js')).save; return { rounds: s.rounds, best: s.best, cur: s.cur, mortar: s.mortar }; });
check(open === 'over' && st.rounds === 1 && st.best > 0 && !st.cur, `andra gången fast → omgången slut (${open}), rekord ${st.best}, sparad omgång rensad`);

// ---------- 3. dagens pussel med mästarens drag ----------
await ev(() => { window.__ob.G.menus.hide(); window.__ob.G.goto('play', { mode: 'daily' }); });
await wait(300);
const path = await ev(async () => { const b = await import('/js/blocks.js'); return b.solvePath(window.__ob.play.D); });
check(Array.isArray(path) && path.length > 0, `lösaren ger mästarens drag (${path?.length} block)`);
for (const [j, x, y] of path || []) { await ev(([j, x, y]) => window.__ob.play.placeAt(j, x, y), [j, x, y]); await wait(40); }
await wait(1200);
const dw = await ev(async () => { const s = (await import('/js/state.js')); return { open: window.__ob.G.menus.open, d: s.save.daily[s.dayNo()] }; });
check(dw.open === 'dailywin' && dw.d && dw.d.stars === 3, `dagens pussel klart med mästarens antal → 3 stjärnor (${dw.open}, ${JSON.stringify(dw.d)})`);

// ---------- 4. rumsfilmen, ny stensort och betygsfrågan ----------
await ev(async () => { const s = await import('/js/state.js'); s.save.mortar = 520; s.save.film = 0; s.save.days = ['a', 'b', 'c', 'd']; s.persist(); window.__ob.G.menus.hide(); window.__ob.G.goto('start'); });
await wait(400);
check(await ev(() => window.__ob.scene) === 'film', 'ett fullt rum spelar filmen när man kommer till startskärmen');
await ev(() => window.__ob.G.scene.done());
await wait(2500);
const film = await ev(async () => ({ scene: window.__ob.scene, film: (await import('/js/state.js')).save.film, rated: window.__rated }));
check(film.scene === 'start' && film.rated === 1, `efter filmen: startskärmen och betygsfrågan (${film.scene}, frågad ${film.rated} gång)`);

// ---------- 4b. dagens gåva och serien, med framflyttat datum ----------
const gift = await ev(async () => {
  const g = await import('/js/gavor.js'), D = 864e5, t0 = Date.now(), out = [];
  for (const [d, label] of [[0, 'dag 1'], [1, 'dag 2'], [2, 'dag 3'], [4, 'efter en missad dag']]) {
    const r = g.claim(t0 + d * D); out.push([label, r?.streak, g.giftReady(t0 + d * D), r?.milestone?.owl || null, !!r?.usedFreeze]);
  }
  out.push(['samma dag igen', g.claim(t0 + 4 * D) ? 'gav igen' : 'nej']);
  return out;
});
console.log('  ' + JSON.stringify(gift));
check(gift[0][1] === 1 && gift[1][1] === 2 && gift[2][1] === 3 && gift[2][3] === 'sno', 'serien: 1, 2, 3 dagar i rad, och snöugglan flyttar in dag 3');
check(gift[3][1] >= 3 && gift[4][1] === 'nej', `en missad dag: frysskyddet räddar serien (${gift[3][1]}, frysskydd ${gift[3][4]}), och bara en gåva per dag`);

// ---------- 5. statistiken ----------
await ev(() => window.stats8?.h?.('prov'));
await wait(2500);
const st8set = new Set(st8);
check(st8set.size > 0, `stats8 skickar händelser: ${[...st8set].slice(0, 12).join(', ')}`);

check(!errs.length, 'inga fel i sidan' + (errs.length ? ': ' + [...new Set(errs)].join(' | ') : ''));
await browser.close(); srv.close();
console.log(fel ? `\n${fel} FEL` : '\nAllt gick igenom.');
process.exit(fel ? 1 : 0);
