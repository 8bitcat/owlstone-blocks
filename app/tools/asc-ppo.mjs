// Product Page Optimization (bonus 13) för Owlstone Blocks via App Store Connect API (kopierad från Tipsy Tug 2026-12-15):
// ett prov där hälften av besökarna ser skärmbilderna i en annan ordning – klostret som byggs först (variant B) i
// stället för blocket som dras (standard). Kostar ingenting och kräver inget bygge. Apple tillåter prov först när en
// version är ute i App Store, så skapa/inskick/starta körs när 1.0 är godkänd och släppt.
//   node app/tools/asc-ppo.mjs lage      proven och deras läge
//   node app/tools/asc-ppo.mjs skapa     provet, varianten och bilderna (app/store/skarmbilder/en-b och sv-b)
//   node app/tools/asc-ppo.mjs inskick   lägg provet i utkastet till inskick (skickas med asc-app.mjs skicka)
//   node app/tools/asc-ppo.mjs starta    starta provet när det är godkänt och 1.0 är ute; låt det gå minst 14 dagar
// Variantens bilder: tools/ppo-bilder.mjs (samma butiksbilder i ordningen kloster, film, dagens, drag, kombo).
// Nyckelfilen läses bara för att signera anropen – den skrivs aldrig ut.
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ISS = '08e19ca3-bbeb-4a09-8096-06f1e3eb6e4b', KID = '94H7H2CY53';
const KEYFILE = 'C:/Users/palss/Downloads/AuthKey_94H7H2CY53.p8';
const PIXELCITY = '6818844405';
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
const BUNDLE = opt('bundle', 'io.eightbitcat.owlstone');
const cmd = args.find((a) => !a.startsWith('--')) || 'lage';

const key = fs.readFileSync(KEYFILE, 'utf8');
const b64 = (o) => Buffer.from(typeof o === 'string' ? o : JSON.stringify(o)).toString('base64url');
// iat backdateras 60 s: datorns klocka gick före Apples och tokens med iat = nu fick 401 (2026-12-08)
function jwt() {
  const now = Math.floor(Date.now() / 1000);
  const h = b64({ alg: 'ES256', kid: KID, typ: 'JWT' }), p = b64({ iss: ISS, iat: now - 60, exp: now + 1140, aud: 'appstoreconnect-v1' });
  return `${h}.${p}.${crypto.sign('sha256', Buffer.from(`${h}.${p}`), { key, dsaEncoding: 'ieee-p1363' }).toString('base64url')}`;
}
const API = 'https://api.appstoreconnect.apple.com';
// Nyckeln delas av alla sessioner (3 600 anrop/h): högst ett anrop var 2:a sekund, tornets gemensamma paus
// (D:/GamesProjects/_lock/asc-paus.json) följs, och vid 429 väntar vi 60 s och försöker igen.
let senast = 0;
const sov = (ms) => new Promise((r) => setTimeout(r, ms));
async function call(method, p, body, forsok = 0) {
  for (;;) { let till = 0; try { till = JSON.parse(fs.readFileSync('D:/GamesProjects/_lock/asc-paus.json', 'utf8')).till || 0; } catch { /* ingen paus */ } if (till <= Date.now()) break; console.log(`ASC-paus (tornet) till ${new Date(till).toLocaleTimeString('sv')} – väntar`); await sov(Math.min(till - Date.now() + 1000, 60000)); }
  const v = senast + 2000 - Date.now(); if (v > 0) await sov(v); senast = Date.now();
  const r = await fetch(p.startsWith('http') ? p : API + p, { method, headers: { Authorization: `Bearer ${jwt()}`, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  if (r.status === 429 && forsok < 40) { console.log('ASC svarar 429 (för många anrop) – väntar 60 s och försöker igen'); await sov(60000); return call(method, p, body, forsok + 1); }
  const txt = await r.text(); let j = null; try { j = JSON.parse(txt); } catch { /* tomt */ }
  if (!r.ok) { const e = new Error(`${method} ${p} → ${r.status}: ${txt.slice(0, 900)}`); e.status = r.status; throw e; }
  return j;
}
async function alla(p) { const out = []; let next = p; while (next) { const j = await call('GET', next); out.push(...(j.data || [])); next = j.links?.next || null; } return out; }
const tyst404 = (pr) => pr.catch((e) => { if (e.status === 404) return null; throw e; });
const rel = (type, id) => ({ data: { type, id } });


// 429 (för många anrop på den delade nyckeln): vänta 60 s och försök igen, högst tre gånger
const call0 = call;
async function anrop(method, p, body) { for (let i = 0; ; i++) { try { return await call0(method, p, body); } catch (e) { if (e.status !== 429 || i >= 3) throw e; console.log('  (429 – väntar 60 s)'); await new Promise((r) => setTimeout(r, 60000)); } } }
const NAMN = 'Klostret först', VARIANT = 'B – klostret först';
const SPRAK = { 'en-US': 'en-b', sv: 'sv-b' };   // app/store/skarmbilder/<mapp>/ (node tools/ppo-bilder.mjs)
const BILDSET = [
  { typ: 'APP_IPHONE_67', prefix: 'iphone69-' },
  { typ: 'APP_IPHONE_65', prefix: 'iphone65-' },
  { typ: 'APP_IPAD_PRO_3GEN_129', prefix: 'ipad-' },
];
async function appId() { const j = await anrop('GET', `/v1/apps?filter[bundleId]=${BUNDLE}`); return j.data.find((d) => d.attributes.bundleId === BUNDLE).id; }
const prov = async (id) => (await alla(`/v1/apps/${id}/appStoreVersionExperimentsV2?limit=50`));
async function laddaUpp(setId, fil) {
  const buf = fs.readFileSync(fil), fileName = path.basename(fil);
  const r = await anrop('POST', '/v1/appScreenshots', { data: { type: 'appScreenshots', attributes: { fileName, fileSize: buf.length }, relationships: { appScreenshotSet: rel('appScreenshotSets', setId) } } });
  for (const op of r.data.attributes.uploadOperations) {
    const h = {}; for (const x of op.requestHeaders) h[x.name] = x.value;
    const u = await fetch(op.url, { method: op.method, headers: h, body: buf.subarray(op.offset, op.offset + op.length) });
    if (!u.ok) throw new Error(`uppladdningen av ${fileName}: ${u.status}`);
  }
  await anrop('PATCH', `/v1/appScreenshots/${r.data.id}`, { data: { type: 'appScreenshots', id: r.data.id, attributes: { uploaded: true, sourceFileChecksum: crypto.createHash('md5').update(buf).digest('hex') } } });
  return 'uppladdad';
}

if (cmd === 'lage') {
  const id = await appId();
  const list = await prov(id);
  if (!list.length) console.log('inga prov');
  for (const x of list) {
    console.log(`${x.attributes.name}: ${x.attributes.state}, ${x.attributes.trafficProportion} % av besökarna, start ${x.attributes.startDate || '–'} (${x.id})`);
    for (const tr of await alla(`/v2/appStoreVersionExperiments/${x.id}/appStoreVersionExperimentTreatments?limit=10`)) {
      const loks = await alla(`/v1/appStoreVersionExperimentTreatments/${tr.id}/appStoreVersionExperimentTreatmentLocalizations?limit=50`);
      const rader = [];
      for (const l of loks) { const sets = await alla(`/v1/appStoreVersionExperimentTreatmentLocalizations/${l.id}/appScreenshotSets`); const n = []; for (const s of sets) n.push(`${s.attributes.screenshotDisplayType}=${(await alla(`/v1/appScreenshotSets/${s.id}/appScreenshots`)).length}`); rader.push(`${l.attributes.locale}: ${n.join(' ') || 'inga bilder'}`); }
      console.log(`  variant «${tr.attributes.name}»: ${rader.join(' | ')}`);
    }
  }
} else if (cmd === 'skapa') {
  const id = await appId();
  let x = (await prov(id)).find((p) => p.attributes.name === NAMN);
  if (!x) { x = (await anrop('POST', '/v2/appStoreVersionExperiments', { data: { type: 'appStoreVersionExperiments', attributes: { name: NAMN, platform: 'IOS', trafficProportion: 50 }, relationships: { app: rel('apps', id) } } })).data; console.log(`+ provet «${NAMN}» skapat (${x.id})`); }
  else console.log(`✓ provet finns (${x.attributes.state})`);
  let tr = (await alla(`/v2/appStoreVersionExperiments/${x.id}/appStoreVersionExperimentTreatments?limit=10`)).find((t) => t.attributes.name === VARIANT);
  if (!tr) { tr = (await anrop('POST', '/v1/appStoreVersionExperimentTreatments', { data: { type: 'appStoreVersionExperimentTreatments', attributes: { name: VARIANT }, relationships: { appStoreVersionExperimentV2: rel('appStoreVersionExperiments', x.id) } } })).data; console.log(`+ varianten «${VARIANT}»`); }
  const loks = await alla(`/v1/appStoreVersionExperimentTreatments/${tr.id}/appStoreVersionExperimentTreatmentLocalizations?limit=50`);
  for (const [loc, mappNamn] of Object.entries(SPRAK)) {
    const mapp = path.join(APP, 'store', 'skarmbilder', mappNamn);
    if (!fs.existsSync(mapp)) { console.log(`✗ ${mapp} saknas`); continue; }
    let l = loks.find((q) => q.attributes.locale === loc);
    if (!l) l = (await anrop('POST', '/v1/appStoreVersionExperimentTreatmentLocalizations', { data: { type: 'appStoreVersionExperimentTreatmentLocalizations', attributes: { locale: loc }, relationships: { appStoreVersionExperimentTreatment: rel('appStoreVersionExperimentTreatments', tr.id) } } })).data;
    const sets = await alla(`/v1/appStoreVersionExperimentTreatmentLocalizations/${l.id}/appScreenshotSets`);
    for (const B of BILDSET) {
      const filer = fs.readdirSync(mapp).filter((f) => f.startsWith(B.prefix) && f.endsWith('.png')).sort((a, b) => +a.match(/-(\d+)\.png$/)[1] - +b.match(/-(\d+)\.png$/)[1]);
      let set = sets.find((s) => s.attributes.screenshotDisplayType === B.typ);
      if (!set) set = (await anrop('POST', '/v1/appScreenshotSets', { data: { type: 'appScreenshotSets', attributes: { screenshotDisplayType: B.typ }, relationships: { appStoreVersionExperimentTreatmentLocalization: rel('appStoreVersionExperimentTreatmentLocalizations', l.id) } } })).data;
      const har = await alla(`/v1/appScreenshotSets/${set.id}/appScreenshots`);
      // Apple kopierar standardsidans bilder till varianten när språket läggs till: --om byter dem mot variantens
      if (har.length && !args.includes('--om')) { console.log(`- ${loc} ${B.typ}: ${har.length} bilder finns (--om byter ut dem)`); continue; }
      for (const g of har) await anrop('DELETE', `/v1/appScreenshots/${g.id}`);
      for (const f of filer) await laddaUpp(set.id, path.join(mapp, f));
      console.log(`✓ ${loc} ${B.typ}: ${filer.length} bilder`);
    }
  }
} else if (cmd === 'inskick') {
  // lägger provet i samma utkast till inskick som appversionen (skickar inte – det gör asc-app.mjs skicka)
  const id = await appId();
  const x = (await prov(id)).find((p) => p.attributes.name === NAMN);
  if (!x) throw new Error('provet finns inte – kör skapa');
  if (x.attributes.state !== 'PREPARE_FOR_SUBMISSION') { console.log(`- provet är ${x.attributes.state}, läggs inte i något inskick`); }
  else {
    const rsAlla = await alla(`/v1/reviewSubmissions?filter[app]=${id}&filter[platform]=IOS&limit=50`);
    const rs = rsAlla.find((r) => r.attributes.state === 'READY_FOR_REVIEW') || (await anrop('POST', '/v1/reviewSubmissions', { data: { type: 'reviewSubmissions', attributes: { platform: 'IOS' }, relationships: { app: rel('apps', id) } } })).data;
    await anrop('POST', '/v1/reviewSubmissionItems', { data: { type: 'reviewSubmissionItems', relationships: { reviewSubmission: rel('reviewSubmissions', rs.id), appStoreVersionExperimentV2: rel('appStoreVersionExperiments', x.id) } } });
    console.log(`✓ provet i inskicket ${rs.id.slice(0, 8)}`);
  }
} else if (cmd === 'starta') {
  // när provet är godkänt (ACCEPTED) och 1.0 är ute: börja visa varianten för hälften av besökarna
  const id = await appId();
  const x = (await prov(id)).find((p) => p.attributes.name === NAMN);
  if (!x) throw new Error('provet finns inte');
  await anrop('PATCH', `/v2/appStoreVersionExperiments/${x.id}`, { data: { type: 'appStoreVersionExperiments', id: x.id, attributes: { started: true } } });
  console.log('✓ provet är startat – låt det gå minst 14 dagar');
} else console.log('kommandon: lage | skapa | inskick | starta');
