// Bilderna till händelsen «Vinterljus i klostret» i App Store (In-App Event): eventkortet 1920×1080 (kort.png/jpg) och
// sidan 1080×1920 (sida.png/jpg) i app/store/event/. Ritas med spelets egna bilder (himmel, kulle, snöäng, klostret
// färdigbyggt med snö, Abbot Hoo, Vinterugglan, lyktorna och snöfallet) i 480×270 och 270×480, förstorade 4× utan
// utjämning, utan text (samma bild på alla språk). Kör: node tools/event-bild.mjs   (PORT=… om 8983 är upptagen)
import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { startServer } from './serve.mjs';

const ROT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const UT = path.join(ROT, 'app', 'store', 'event');
fs.mkdirSync(UT, { recursive: true });
const PORT = +(process.env.PORT || 8983);
const srv = await startServer(PORT);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
await page.goto(`http://127.0.0.1:${PORT}/?fest=1`);
await page.waitForFunction(() => window.__ob?.ready, null, { timeout: 20000 });

for (const [namn, W, H] of [['kort', 480, 270], ['sida', 270, 480]]) {
  const data = await page.evaluate(async ([W, H]) => {
    const A = await import('/js/abbey.js'), S = await import('/js/assets.js'), V = await import('/js/vinter.js');
    A.setWinter(true);
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const c = cv.getContext('2d'); c.imageSmoothingEnabled = false;
    const t = 1.3;
    A.drawSky(c, W, H, t);
    const [aw, ah] = A.abbeySize();
    const ground = Math.round(W > H ? H * 0.66 : H * 0.6);
    const ax = Math.round((W - aw) / 2), ay = ground - ah;
    if (W > H) A.drawMeadow(c, W, ground + 6, H);   // brett kort: snöängen bär ugglorna bredvid kullen
    A.drawMeadow(c, W, A.drawHill(c, W, ground), H);
    A.drawAbbey(c, ax, ay, t, { mortar: A.TOTAL, hoist: false, sketch: false });
    for (const lx of [Math.round(W / 2) - 26, Math.round(W / 2) + 26]) {
      c.globalAlpha = 0.4; S.draw(c, 'fx_glow', lx - 12, ground - 8); c.globalAlpha = 1;
      S.drawFoot(c, 'lantern_post', lx, ground + 30, S.animFrame('lantern_post', 'lit', t + lx));
    }
    const hy = ground + 34, kant = W > H ? Math.round(W / 2 - aw / 2 - 30) : 40;
    if (S.spr('owl_hoo')) S.drawFoot(c, 'owl_hoo', kant, hy, S.animFrame('owl_hoo', 'idle', t));
    if (S.spr('owl_vinter')) S.drawFoot(c, 'owl_vinter', W - kant, hy, S.animFrame('owl_vinter', 'idle', t + 0.7), true);
    V.drawSnowfall(c, W, H, t * 7);
    // 4× utan utjämning
    const big = document.createElement('canvas'); big.width = W * 4; big.height = H * 4;
    const b = big.getContext('2d'); b.imageSmoothingEnabled = false; b.drawImage(cv, 0, 0, W * 4, H * 4);
    return [big.toDataURL('image/png'), big.toDataURL('image/jpeg', 0.92)];
  }, [W, H]);
  fs.writeFileSync(path.join(UT, namn + '.png'), Buffer.from(data[0].split(',')[1], 'base64'));
  fs.writeFileSync(path.join(UT, namn + '.jpg'), Buffer.from(data[1].split(',')[1], 'base64'));
  console.log(`✓ ${namn} ${W * 4}×${H * 4}`);
}
await browser.close(); srv.close();
