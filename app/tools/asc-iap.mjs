// Owlstone Blockss köp i App Store Connect via App Store Connect API (nyckeln "Codemagic", App Manager) – kopierad från
// santa-surfer/app/tools/asc-iap.mjs. Priser i USD med USA som basland (Apple räknar om övriga länder), priserna
// ur betalplanen i KONCEPT.md. Alla länder utom Kina. Spelets sida: js/kop.js (PRODUCTS) + js/shop.js.
// Nyckelfilen läses bara här för att signera anropen – den skrivs aldrig ut. Verktyget skickar aldrig in något
// (köpen följer med 1.0 i samma reviewSubmission: node app/tools/asc-app.mjs skicka).
//   node app/tools/asc-iap.mjs lista            vad som finns: produkter, språk, pris, länder, bild
//   node app/tools/asc-iap.mjs allt             skapa det som saknas: produkter, språk, pris, länder, bild, Review Notes
//   node app/tools/asc-iap.mjs bild <fil> [del av produkt-id]   byt/lägg granskningsbild (JPEG 1242×2208)
//   node app/tools/asc-iap.mjs not "<text>"     Review Notes på alla köp (ersätter)
//   node app/tools/asc-iap.mjs versioner        köpens versioner och läge
import fs from 'fs';
import crypto from 'crypto';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';

const HAR = path.dirname(fileURLToPath(import.meta.url)), STORE = path.join(HAR, '..', 'store');
const ISS = '08e19ca3-bbeb-4a09-8096-06f1e3eb6e4b', KID = '94H7H2CY53', APP = '6846871374';   // Owlstone Blocks
const KEYFILE = 'C:/Users/palss/Downloads/AuthKey_94H7H2CY53.p8';
const BILD = path.join(STORE, 'iap', 'granskning.jpg');   // butiken i spelet, 1242×2208 (node tools/shot.mjs --en --size iap --only butik)
const REVIEW = 'Open the SHOP with the button on the bottom row of the title screen. Master Mason\'s Chest (non-consumable) unlocks all five stone types and all owls (chosen under ABBEY), includes the Stonemason\'s Tools, gives 20 chisels and 20 swaps and doubles the mortar earned forever (shown as x2 on the score). Stonemason\'s Tools (non-consumable) adds a fourth slot on the shelf below the frame: drag a block there to set it aside, and the next set of blocks is shown in advance; without it the slot shows a lock. Apprentice\'s Pack (consumable) gives 10 chisels and 5 swaps (the two buttons under the shelf during a round) and double mortar for 3 days. Non-consumables can be restored with Restore purchases in the shop. All twelve rooms of the abbey and the Daily Puzzle can be finished without buying anything. No account needed.';
const key = fs.readFileSync(KEYFILE, 'utf8');
const b64 = (o) => Buffer.from(typeof o === 'string' ? o : JSON.stringify(o)).toString('base64url');
function jwt() {
  const now = Math.floor(Date.now() / 1000);
  const h = b64({ alg: 'ES256', kid: KID, typ: 'JWT' }), p = b64({ iss: ISS, iat: now - 60, exp: now + 1140, aud: 'appstoreconnect-v1' });
  return `${h}.${p}.${crypto.sign('sha256', Buffer.from(`${h}.${p}`), { key, dsaEncoding: 'ieee-p1363' }).toString('base64url')}`;
}
const API = 'https://api.appstoreconnect.apple.com';
// 429 (för många anrop): vänta och försök igen
async function call(method, p, body) {
  for (let n = 0; ; n++) {
    const r = await fetch(p.startsWith('http') ? p : API + p, { method, headers: { Authorization: `Bearer ${jwt()}`, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
    const txt = await r.text();
    if (r.status === 429 && n < 8) { const w = 60 + 30 * n; console.log(`(429, väntar ${w} s)`); await new Promise((res) => setTimeout(res, w * 1000)); continue; }
    let j = null; try { j = JSON.parse(txt); } catch { /* tomt svar */ }
    if (!r.ok) { const e = new Error(`${method} ${p} → ${r.status}: ${txt.slice(0, 700)}`); e.status = r.status; throw e; }
    return j;
  }
}
async function alla(p) { const out = []; let next = p; while (next) { const j = await call('GET', next); out.push(...(j.data || [])); next = j.links?.next || null; } return out; }
const tyst404 = (pr) => pr.catch((e) => { if (e.status === 404) return null; throw e; });

// ---------- köpen (1.0, betalplanen i KONCEPT.md; innehållet som i js/kop.js PRODUCTS). Namn ≤ 30, beskrivning ≤ 45 tecken. ----------
const PFX = 'io.eightbitcat.owlstone.';
const PRODUKTER = [
  { sku: PFX + 'kista', typ: 'NON_CONSUMABLE', usd: 9.99, loc: {
    'en-US': ["Master Mason's Chest", 'All stones & owls, 4th slot, double mortar'], sv: ['Mästarmurarens kista', 'Alla stenar och ugglor, 4:e fack, x2 murbruk'] } },
  { sku: PFX + 'verktyg', typ: 'NON_CONSUMABLE', usd: 4.99, loc: {
    'en-US': ["Stonemason's Tools", 'A fourth slot and a peek at the next blocks'], sv: ['Stenhuggarens verktyg', 'Ett fjärde fack och nästa block i förväg'] } },
  { sku: PFX + 'larling', typ: 'CONSUMABLE', usd: 2.99, loc: {
    'en-US': ["Apprentice's Pack", '10 chisels, 5 swaps, double mortar 3 days'], sv: ['Lärlingspaket', '10 mejslar, 5 byt, dubbelt murbruk 3 dagar'] } },
];
// övriga 13 språk (2026-12-19): namnet är spelets egen text ur js/i18n/<id>.js (samma som i butiken), beskrivningen här
const LOC13 = { de: 'de-DE', fr: 'fr-FR', es: 'es-ES', it: 'it', pt: 'pt-BR', nl: 'nl-NL', nb: 'no', da: 'da', fi: 'fi', pl: 'pl', tr: 'tr', id: 'id', cs: 'cs' };
const BESK = {
  kista: { de: 'Alle Steine & Eulen, 4. Fach, Mörtel x2', fr: 'Pierres et chouettes, 4e case, mortier x2', es: 'Piedras y búhos, cuarto hueco, mortero x2', it: 'Pietre e gufi, quarto spazio, malta x2', pt: 'Pedras e corujas, 4º espaço, argamassa x2', nl: 'Alle stenen en uilen, 4e vak, mortel x2', nb: 'Alle steiner og ugler, 4. plass, mørtel x2', da: 'Alle sten og ugler, 4. plads, mørtel x2', fi: 'Kivet ja pöllöt, lisäpaikka, laasti x2', pl: 'Kamienie i sowy, 4. pole, zaprawa x2', tr: 'Tüm taşlar ve baykuşlar, 4. yuva, harç x2', id: 'Batu & burung hantu, slot ke-4, semen x2', cs: 'Kameny a sovy, 4. místo, malta x2' },
  verktyg: { de: 'Viertes Fach und die nächsten Blöcke sehen', fr: 'Une 4e case et un aperçu des blocs suivants', es: 'Un cuarto hueco y ver los próximos bloques', it: 'Un quarto spazio e i prossimi blocchi', pt: 'Um quarto espaço e os próximos blocos', nl: 'Vierde vak en de volgende blokken zien', nb: 'Ekstra plass og se de neste klossene', da: 'Ekstra plads og se de næste klodser', fi: 'Lisäpaikka ja näe seuraavat palat', pl: 'Czwarte pole i podgląd kolejnych bloków', tr: 'Dördüncü yuva ve sonraki blokları gör', id: 'Slot keempat dan lihat blok berikutnya', cs: 'Čtvrté místo a náhled dalších bloků' },
  larling: { de: '10 Meißel, 5 Tausche, Mörtel x2 für 3 Tage', fr: '10 burins, 5 échanges, mortier x2 3 jours', es: '10 cinceles, 5 cambios, mortero x2 3 días', it: '10 scalpelli, 5 scambi, malta x2 3 giorni', pt: '10 cinzéis, 5 trocas, argamassa x2 3 dias', nl: '10 beitels, 5 wissels, mortel x2 3 dagen', nb: '10 meisler, 5 bytter, mørtel x2 i 3 dager', da: '10 mejsler, 5 byt, mørtel x2 i 3 dage', fi: '10 talttaa, 5 vaihtoa, laasti x2 3 päivää', pl: '10 dłut, 5 zamian, zaprawa x2 na 3 dni', tr: '10 keski, 5 takas, 3 gün harç x2', id: '10 pahat, 5 tukar, semen x2 selama 3 hari', cs: '10 dlát, 5 výměn, malta x2 na 3 dny' },
};
{
  const rot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
  for (const [id, loc] of Object.entries(LOC13)) {
    const T = (await import(pathToFileURL(path.join(rot, 'js', 'i18n', id + '.js')).href)).default.t;
    for (const P of PRODUKTER) { const k = P.sku.slice(PFX.length); P.loc[loc] = [T[P.loc.sv[0]] || P.loc['en-US'][0], BESK[k][id]]; }
  }
}
for (const P of PRODUKTER) {
  P.namn = P.loc['en-US'][0];   // referensnamnet i App Store Connect
  for (const [l, [n, d]] of Object.entries(P.loc)) if (!n || !d || n.length > 30 || d.length > 45) throw new Error(`fel längd (${P.sku} ${l}): "${n}" ${n?.length}/30, "${d}" ${d?.length}/45`);
}

const befintliga = () => alla(`/v1/apps/${APP}/inAppPurchasesV2?limit=200`);
async function status(iap) {
  const id = iap.id;
  const loc = await alla(`/v2/inAppPurchases/${id}/inAppPurchaseLocalizations?limit=50`);
  const sched = await tyst404(call('GET', `/v2/inAppPurchases/${id}/iapPriceSchedule`));
  const avail = await tyst404(call('GET', `/v2/inAppPurchases/${id}/inAppPurchaseAvailability`));
  const bild = await tyst404(call('GET', `/v2/inAppPurchases/${id}/appStoreReviewScreenshot`));
  let pris = '–', lander = '–';
  if (sched?.data) {
    const mp = await call('GET', `/v1/inAppPurchasePriceSchedules/${sched.data.id}/manualPrices?include=inAppPurchasePricePoint,territory&limit=5`);
    const bas = await tyst404(call('GET', `/v1/inAppPurchasePriceSchedules/${sched.data.id}/baseTerritory`));
    const pp = (mp.included || []).find((x) => x.type === 'inAppPurchasePricePoints');
    pris = `${pp?.attributes?.customerPrice ?? 'satt'} (${bas?.data?.id || '?'})`;
  }
  if (avail?.data) {
    const t = await alla(`/v1/inAppPurchaseAvailabilities/${avail.data.id}/availableTerritories?limit=200`);
    lander = t.length + (avail.data.attributes.availableInNewTerritories ? '+nya' : '') + (t.some((x) => x.id === 'CHN') ? ' MED KINA' : ' utan Kina');
  }
  return { sku: iap.attributes.productId, typ: iap.attributes.inAppPurchaseType, state: iap.attributes.state, sprak: loc.map((l) => l.attributes.locale).sort().join(' ') || '–', pris, lander, bild: bild?.data ? (bild.data.attributes.assetDeliveryState?.state || 'finns') : '–', note: iap.attributes.reviewNote ? 'ja' : '–', id };
}

// Laddar upp en granskningsbild (jpg/png) till ett köp och väntar på Apples besked (COMPLETE eller FAILED + fel).
async function laddaUppBild(id, fil) {
  const buf = fs.readFileSync(fil), fileName = path.basename(fil);
  const r = await call('POST', '/v1/inAppPurchaseAppStoreReviewScreenshots', { data: { type: 'inAppPurchaseAppStoreReviewScreenshots', attributes: { fileName, fileSize: buf.length }, relationships: { inAppPurchaseV2: { data: { type: 'inAppPurchases', id } } } } });
  for (const op of r.data.attributes.uploadOperations) {
    const h = {}; for (const x of op.requestHeaders) h[x.name] = x.value;
    const u = await fetch(op.url, { method: op.method, headers: h, body: buf.subarray(op.offset, op.offset + op.length) });
    if (!u.ok) throw new Error(`uppladdningen: ${u.status} ${await u.text()}`);
  }
  await call('PATCH', `/v1/inAppPurchaseAppStoreReviewScreenshots/${r.data.id}`, { data: { type: 'inAppPurchaseAppStoreReviewScreenshots', id: r.data.id, attributes: { uploaded: true, sourceFileChecksum: crypto.createHash('md5').update(buf).digest('hex') } } });
  for (let i = 0; i < 20; i++) {
    await new Promise((res) => setTimeout(res, 3000));
    const st = (await call('GET', `/v1/inAppPurchaseAppStoreReviewScreenshots/${r.data.id}`)).data.attributes.assetDeliveryState;
    if (st?.state === 'COMPLETE') return `COMPLETE (${fileName})`;
    if (st?.state === 'FAILED') return `FAILED ${JSON.stringify(st.errors)} (${fileName})`;
  }
  return 'väntar fortfarande';
}

const cmd = process.argv[2] || 'lista';
if (cmd === 'lista') {
  const list = await befintliga();
  for (const iap of list) console.log(await status(iap));
  if (!list.length) console.log('(inga köp än)');
}
if (cmd === 'versioner') {
  for (const iap of await befintliga()) {
    const v = await alla(`/v2/inAppPurchases/${iap.id}/versions?limit=20`).catch((e) => [{ attributes: { state: 'FEL ' + e.status } }]);
    console.log(iap.attributes.productId, iap.attributes.state, v.map((x) => x.attributes.state).join(' | '));
  }
}
if (cmd === 'bild') {
  const fil = process.argv[3], filt = process.argv[4] || '';
  if (!fil || !fs.existsSync(fil)) throw new Error('ange bilden: node app/tools/asc-iap.mjs bild <fil.jpg> [del av produkt-id]');
  for (const iap of (await befintliga()).filter((x) => x.attributes.productId.includes(filt))) {
    const bild = await tyst404(call('GET', `/v2/inAppPurchases/${iap.id}/appStoreReviewScreenshot`));
    if (bild?.data) { await call('DELETE', `/v1/inAppPurchaseAppStoreReviewScreenshots/${bild.data.id}`); console.log(`- gammal bild borttagen (${bild.data.attributes.assetDeliveryState?.state})`); }
    console.log(iap.attributes.productId, await laddaUppBild(iap.id, fil));
  }
}
if (cmd === 'not') {
  const text = process.argv[3];
  if (!text) throw new Error('ange texten: node app/tools/asc-iap.mjs not "…"');
  for (const iap of await befintliga()) {
    await call('PATCH', `/v2/inAppPurchases/${iap.id}`, { data: { type: 'inAppPurchases', id: iap.id, attributes: { reviewNote: text } } });
    console.log(`✓ Review Notes: ${iap.attributes.productId}`);
  }
}
if (cmd === 'allt') {
  const list = await befintliga();
  const terr = (await alla('/v1/territories?limit=200')).filter((t) => t.id !== 'CHN');   // utom Kina (se APPSTORE-AUTOMATION.md)
  for (const P of PRODUKTER) {
    let iap = list.find((x) => x.attributes.productId === P.sku);
    if (!iap) {
      const attributes = { name: P.namn, productId: P.sku, inAppPurchaseType: P.typ, ...(REVIEW ? { reviewNote: REVIEW } : {}) };
      iap = (await call('POST', '/v2/inAppPurchases', { data: { type: 'inAppPurchases', attributes, relationships: { app: { data: { type: 'apps', id: APP } } } } })).data;
      console.log(`+ skapad: ${P.sku} (${iap.id}, ${P.typ})`);
    } else console.log(`✓ finns: ${P.sku} (${iap.id})`);
    const id = iap.id;
    // språken
    const har = await alla(`/v2/inAppPurchases/${id}/inAppPurchaseLocalizations?limit=50`);
    for (const [locale, [name, description]] of Object.entries(P.loc)) {
      const fin = har.find((x) => x.attributes.locale === locale);
      if (!fin) { await call('POST', '/v1/inAppPurchaseLocalizations', { data: { type: 'inAppPurchaseLocalizations', attributes: { locale, name, description }, relationships: { inAppPurchaseV2: { data: { type: 'inAppPurchases', id } } } } }); console.log(`  + ${locale}: ${name} – ${description}`); }
      else if (fin.attributes.name !== name || fin.attributes.description !== description) console.log(`  (${locale} finns redan: "${fin.attributes.name}" / "${fin.attributes.description}" – lämnas)`);
    }
    // priset: USA som basland, exakt Apple-prispunkt i USD
    const sched = await tyst404(call('GET', `/v2/inAppPurchases/${id}/iapPriceSchedule`));
    if (!sched?.data) {
      const pts = await alla(`/v2/inAppPurchases/${id}/pricePoints?filter[territory]=USA&limit=200`);
      const pt = pts.find((p) => Math.abs(+p.attributes.customerPrice - P.usd) < 0.001);
      if (!pt) throw new Error(`ingen prispunkt $${P.usd} för ${P.sku}`);
      await call('POST', '/v1/inAppPurchasePriceSchedules', { data: { type: 'inAppPurchasePriceSchedules', relationships: { inAppPurchase: { data: { type: 'inAppPurchases', id } }, baseTerritory: { data: { type: 'territories', id: 'USA' } }, manualPrices: { data: [{ type: 'inAppPurchasePrices', id: '${p0}' }] } } }, included: [{ type: 'inAppPurchasePrices', id: '${p0}', attributes: { startDate: null }, relationships: { inAppPurchasePricePoint: { data: { type: 'inAppPurchasePricePoints', id: pt.id } } } }] });
      console.log(`  + pris $${P.usd} (basland USA)`);
    }
    // alla länder utom Kina, även nya
    const avail = await tyst404(call('GET', `/v2/inAppPurchases/${id}/inAppPurchaseAvailability`));
    if (!avail?.data) { await call('POST', '/v1/inAppPurchaseAvailabilities', { data: { type: 'inAppPurchaseAvailabilities', attributes: { availableInNewTerritories: true }, relationships: { inAppPurchase: { data: { type: 'inAppPurchases', id } }, availableTerritories: { data: terr.map((t) => ({ type: 'territories', id: t.id })) } } } }); console.log(`  + ${terr.length} länder (inte Kina)`); }
    // granskningsbilden, när den finns
    if (fs.existsSync(BILD)) {
      const bild = await tyst404(call('GET', `/v2/inAppPurchases/${id}/appStoreReviewScreenshot`));
      if (!bild?.data) console.log('  + granskningsbild:', await laddaUppBild(id, BILD));
    }
  }
  console.log('--- läget nu:');
  for (const iap of await befintliga()) console.log(await status(iap));
  if (!fs.existsSync(BILD)) console.log(`(ingen granskningsbild än: lägg ${path.relative(process.cwd(), BILD)} och kör allt igen, eller bild <fil>)`);
}
