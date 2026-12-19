// Provet för iPhone-ljudfelet (LJUDFIX-16-DEC.md, APPLE-FEL.md): Capacitors filserver svarar ljudfiler med status 0
// och ok = false fast filen kom. Provet låtsas att varje ljudfil kommer så (fetch-svaret får status 0) och kollar att
// sound.js ändå avkodar filerna i stället för att kasta bort dem och spela syntljudet.
//   node tools/ljud-status0-prov.mjs
import { chromium } from 'playwright';
import { startServer } from './serve.mjs';

const PORT = +(process.env.PORT || 8986);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let fel = 0;
const check = (ok, s) => { console.log((ok ? '✓ ' : '✗ ') + s); if (!ok) fel++; };

// en kort ton som WAV (mappen audio/ är tom tills AI-ljudet finns; avkodaren bryr sig inte om filändelsen)
function wav(sek = 0.2, hz = 440, rate = 22050) {
  const n = Math.round(sek * rate), b = Buffer.alloc(44 + n * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVE', 8); b.write('fmt ', 12);
  b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(rate, 24);
  b.writeUInt32LE(rate * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(Math.sin((2 * Math.PI * hz * i) / rate) * 8000), 44 + i * 2);
  return b;
}
const TON = wav();

const srv = await startServer(PORT);
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 402, height: 874 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'sv-SE' });
const page = await ctx.newPage();
const errs = [];
page.on('pageerror', (e) => errs.push(e.message));
await page.route('**/stats.8bitcat.io/**', (r) => r.fulfill({ status: 204, body: '' }));
await page.route('**/owlstone.8bitcat.io/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' }));
await page.route('**/audio/**', (r) => r.fulfill({ status: 200, contentType: 'audio/mp4', body: TON }));
await page.addInitScript(() => {
  window.__ljud = { status0: 0, avkodade: 0 };
  const f0 = window.fetch.bind(window);
  // som Capacitors WebViewAssetHandler: ljudfilen kommer, men svaret har ingen HTTP-status
  window.fetch = async (u, o) => {
    const r = await f0(u, o);
    if (!String(u?.url || u).includes('/audio/')) return r;
    const s = new Response(await r.arrayBuffer());
    Object.defineProperty(s, 'status', { value: 0 }); Object.defineProperty(s, 'ok', { value: false });
    window.__ljud.status0++;
    return s;
  };
  const P = (window.AudioContext || window.webkitAudioContext).prototype, d0 = P.decodeAudioData;
  P.decodeAudioData = function (ab, ok, nej) {
    const p = d0.call(this, ab); p.then(() => window.__ljud.avkodade++, () => {});
    if (ok) p.then(ok, nej || (() => {}));
    return p;
  };
});
await page.goto(`http://127.0.0.1:${PORT}/index.html?safe=1`);
await page.waitForFunction(() => window.__ob?.ready, null, { timeout: 15000 });
await wait(400);
await page.mouse.click(201, 437);         // första trycket låser upp ljudet och startar laddningen
await page.waitForFunction(() => window.__ljud.avkodade >= 5, null, { timeout: 15000 }).catch(() => {});
await wait(500);
const L = await page.evaluate(() => window.__ljud);
check(L.status0 > 0, `ljudfilerna hämtades med status 0 som på iPhone (${L.status0} st)`);
check(L.avkodade > 0 && L.avkodade >= L.status0 - 1, `sound.js godtar status 0 och avkodar filerna (${L.avkodade} av ${L.status0})`);
check(errs.length === 0, 'inga sidfel' + (errs.length ? ': ' + errs.join(' | ') : ''));
await browser.close(); srv.close();
console.log(fel ? `\n${fel} FEL` : '\nALLA GODKÄNDA');
process.exit(fel ? 1 : 0);
