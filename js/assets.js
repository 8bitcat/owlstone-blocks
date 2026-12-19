// Klostrets bilder: pixelremsor beskrivna i assets/manifest-*.json. Lagren:
//   a klostret och ramen, b ugglorna och stenarna, c gränssnittet och typsnitten, ai himlarna (Z-Image),
//   v Vinterljus i klostret (snö, lyktor, isstenar, Vinterugglan), l stenarna i 24 och 12 px (apprapporten 19 dec, u1).
// Saknas en bild ritar spelet en enkel reserv, så att det alltid går att köra.
const LAGER = ['a', 'b', 'c', 'ai', 'v', 'l'];
const store = { sprites: {}, fonts: {}, rooms: {}, ready: false };
export const assets = store;

function picture(file) {
  return new Promise((done) => {
    const im = new Image();
    im.onload = () => done(im);
    im.onerror = () => done(null);
    im.src = 'assets/' + file;
  });
}
async function manifest(lager) {
  try {
    const svar = await fetch(`assets/manifest-${lager}.json`, { cache: 'no-cache' });
    return svar.ok ? await svar.json() : null;
  } catch { return null; }
}
// en sprite får sin bild när den laddats; utan angiven storlek gäller bildens egen
function addSprite(name, def, waits) {
  const sp = Object.assign({ frames: 1 }, def, { img: null });
  store.sprites[name] = sp;
  waits.push(picture(def.file).then((im) => { sp.img = im; if (im && !def.w) Object.assign(sp, { w: im.width, h: im.height }); }));
}
function addFont(name, def, waits) {
  const fo = Object.assign({}, def, { img: null, tint: new Map() });
  store.fonts[name] = fo;
  waits.push(picture(def.file).then((im) => { fo.img = im; }));
}
export async function loadAssets() {
  const lists = await Promise.all(LAGER.map(manifest));
  const waits = [];
  for (const m of lists.filter(Boolean)) {
    Object.entries(m.sprites || {}).forEach(([name, def]) => addSprite(name, def, waits));
    Object.entries(m.fonts || {}).forEach(([name, def]) => addFont(name, def, waits));
    if (m.rooms) Object.assign(store.rooms, m.rooms);
  }
  await Promise.all(waits);
  store.ready = true;
  return store;
}
export const spr = (name) => (store.sprites[name]?.img ? store.sprites[name] : null);

// en ruta ur remsan med övre vänstra hörnet i (x, y); flip speglar i sidled. Ger true om bilden fanns.
export function draw(ctx, name, x, y, frame = 0, flip = false) {
  const sp = spr(name);
  if (!sp) return false;
  const n = sp.frames, ruta = (((frame | 0) % n) + n) % n, sx = ruta * sp.w;
  const px = Math.round(x), py = Math.round(y);
  if (!flip) { ctx.drawImage(sp.img, sx, 0, sp.w, sp.h, px, py, sp.w, sp.h); return true; }
  ctx.save();
  ctx.translate(px + sp.w, py);
  ctx.scale(-1, 1);
  ctx.drawImage(sp.img, sx, 0, sp.w, sp.h, 0, 0, sp.w, sp.h);
  ctx.restore();
  return true;
}
// med fotpunkten (nederkantens mitt) i (x, y)
export function drawFoot(ctx, name, x, y, frame = 0, flip = false) {
  const sp = store.sprites[name];
  return !!sp && draw(ctx, name, x - (sp.w >> 1), y - sp.h, frame, flip);
}
// vilken ruta som visas vid tiden t (sekunder); anims[namn] = [första rutan, antal, bilder per sekund]
export function animFrame(name, anim, t, once = false) {
  const sp = store.sprites[name];
  if (!sp) return 0;
  const a = sp.anims && sp.anims[anim];
  const [start, count, fps] = a ? a : [0, sp.frames, sp.fps || 6];
  const k = Math.floor((a ? Math.max(0, t) : t) * fps);
  return start + (once ? Math.min(count - 1, k) : k % count);
}
export function animLen(name, anim) {
  const a = store.sprites[name]?.anims?.[anim];
  return a ? a[1] / a[2] : 0;
}
