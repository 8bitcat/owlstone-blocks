// Händelsen i App Store (In-App Event) för Owlstone Blocks via API (kopierad från Tipsy Tug 2026-12-19, apprapporten p5:
// «Vinterljus i klostret» på produktsidan och i sökresultaten på 15 språk). Spelets egen händelse pågår 18 dec–6 jan
// (FEST i js/vinter.js), så händelsen i App Store slutar samma dag. Nyckeln (94H7H2CY53) signerar bara anropen och skrivs aldrig ut.
//   node app/tools/asc-event.mjs lage                             händelserna och deras läge
//   node app/tools/asc-event.mjs skapa vinter --start <ISO-tid>   skapa/uppdatera händelsen, texterna och tiderna
//   node app/tools/asc-event.mjs bilder vinter app/store/event   eventkortet (kort.jpg 1920×1080) och sidan (sida.jpg 1080×1920)
//   node app/tools/asc-event.mjs skicka vinter                    skicka händelsen till App Review (när 1.0 är godkänd)
// Bilderna ritas med node tools/event-bild.mjs (spelets egna bilder, ingen text, samma på alla språk).
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

const ISS = '08e19ca3-bbeb-4a09-8096-06f1e3eb6e4b', KID = '94H7H2CY53', APP = '6846871374';
const key = fs.readFileSync('C:/Users/palss/Downloads/AuthKey_94H7H2CY53.p8', 'utf8');
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
function jwt() {
  const n = Math.floor(Date.now() / 1000);
  const h = b64({ alg: 'ES256', kid: KID, typ: 'JWT' }), p = b64({ iss: ISS, iat: n, exp: n + 1200, aud: 'appstoreconnect-v1' });
  return `${h}.${p}.${crypto.sign('sha256', Buffer.from(`${h}.${p}`), { key, dsaEncoding: 'ieee-p1363' }).toString('base64url')}`;
}
const API = 'https://api.appstoreconnect.apple.com';
// högst ett anrop var 3:e sekund och tornets gemensamma paus (D:/GamesProjects/_lock/asc-paus.json) – nyckeln delas
let senast = 0;
async function call(method, p, body, forsok = 0) {
  for (;;) { let till = 0; try { till = JSON.parse(fs.readFileSync('D:/GamesProjects/_lock/asc-paus.json', 'utf8')).till || 0; } catch { /* ingen paus */ } if (till <= Date.now()) break; console.log(`ASC-paus (tornet) till ${new Date(till).toLocaleTimeString('sv')} – väntar`); await new Promise((ok) => setTimeout(ok, Math.min(till - Date.now() + 1000, 60000))); }
  const v = senast + 3000 - Date.now(); if (v > 0) await new Promise((ok) => setTimeout(ok, v)); senast = Date.now();
  const r = await fetch(p.startsWith('http') ? p : API + p, { method, headers: { Authorization: `Bearer ${jwt()}`, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const txt = await r.text();
  // 429 (för många anrop på den delade nyckeln): vänta 60 s och försök igen, högst tre gånger
  if (r.status === 429 && forsok < 3) { console.log('  (429 – väntar 60 s)'); await new Promise((ok) => setTimeout(ok, 60000)); return call(method, p, body, forsok + 1); }
  let j = null; try { j = JSON.parse(txt); } catch { /* tomt */ }
  if (!r.ok) { const e = new Error(`${method} ${p} → ${r.status}: ${txt.slice(0, 900)}`); e.status = r.status; throw e; }
  return j;
}
const get = (p) => call('GET', p);
async function alla(p) { const out = []; let next = p; while (next) { const j = await get(next); out.push(...(j.data || [])); next = j.links?.next || null; } return out; }
const steg = async (namn, fn) => { try { const r = await fn(); console.log(`✓ ${namn}${r ? ' – ' + r : ''}`); } catch (e) { console.log(`✗ ${namn}\n  ${e.message}`); process.exitCode = 1; } };

// appens språk i App Store Connect
const LOC = { sv: 'sv', en: 'en-US', de: 'de-DE', fr: 'fr-FR', es: 'es-ES', it: 'it', pt: 'pt-BR', nl: 'nl-NL', nb: 'no', da: 'da', fi: 'fi', pl: 'pl', tr: 'tr', id: 'id', cs: 'cs' };
const argv = process.argv.slice(2), opt = (k) => { const i = argv.indexOf('--' + k); return i >= 0 ? argv[i + 1] : null; };
const START = opt('start');
const plus = (iso, d) => new Date(new Date(iso).getTime() + d * 864e5).toISOString().replace('.000', '');
// text per språk: [kort ≤50, lång ≤120] – Apple tillåter inga emojier. Namnet (≤30) = spelets egen text t('Vinterfesten')
// ur språkfilerna, så händelsen heter samma sak i App Store som i spelet.
const SLUT = '2027-01-06T22:59:00Z';   // till och med 6 jan svensk tid, som FEST i js/vinter.js
const L15 = ['sv', 'en', 'de', 'fr', 'es', 'it', 'pt', 'nl', 'nb', 'da', 'fi', 'pl', 'tr', 'id', 'cs'];
const ROT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..', '..');
// namnet (≤30) = spelets egen rubrik t('Vinterljus i klostret'), annars den korta t('Vinterljus'); {0} = t('Vinterugglan')
const lasSprak = async (l) => l === 'sv' ? null : l === 'en'
  ? (await import('file:///' + path.join(ROT, 'js', 'i18n-en.js').replace(/\\/g, '/'))).EN
  : (await import('file:///' + path.join(ROT, 'js', 'i18n', l + '.js').replace(/\\/g, '/'))).default.t;
const NAMN = {}, UGGLA = {};
for (const l of L15) {
  const T = await lasSprak(l), tt = (k) => (T ? T[k] : k) || k;
  NAMN[l] = [...tt('Vinterljus i klostret')].length <= 30 ? tt('Vinterljus i klostret') : tt('Vinterljus');
  UGGLA[l] = tt('Vinterugglan');
}
const TXT = {
  sv: ['Snö över klostret och ett vinterpussel om dagen', 'Klara dagens vinterpussel och tänd en lykta. Fem lyktor ger en ny uggla: {0}. Varje dag väntar en gåva.'],
  en: ['Snow on the abbey and a winter puzzle each day', 'Solve the daily winter puzzle to light a lantern. Five lanterns bring a new owl: {0}. A gift waits every day.'],
  de: ['Schnee im Kloster und jeden Tag ein Winterrätsel', 'Löse das tägliche Winterrätsel und zünde eine Laterne an. Fünf Laternen bringen eine neue Eule: {0}.'],
  fr: ["Neige sur l'abbaye et une énigme d'hiver par jour", "Résous l'énigme d'hiver du jour et allume une lanterne. Cinq lanternes t'offrent une chouette : {0}."],
  es: ['Nieve en la abadía y un puzle de invierno al día', 'Resuelve el puzle de invierno del día y enciende un farol. Cinco faroles te dan un búho nuevo: {0}.'],
  it: ["Neve sull'abbazia e un puzzle invernale al giorno", 'Risolvi il puzzle invernale del giorno e accendi una lanterna. Cinque lanterne ti danno un gufo: {0}.'],
  pt: ['Neve na abadia e um desafio de inverno por dia', 'Resolva o desafio de inverno do dia e acenda uma lanterna. Cinco lanternas trazem uma coruja: {0}.'],
  nl: ['Sneeuw op de abdij en elke dag een winterpuzzel', 'Los de winterpuzzel van de dag op en steek een lantaarn aan. Vijf lantaarns brengen een nieuwe uil: {0}.'],
  nb: ['Snø over klosteret og et vinterpuslespill hver dag', 'Løs dagens vinterpuslespill og tenn en lykt. Fem lykter gir deg en ny ugle: {0}. Hver dag venter en gave.'],
  da: ['Sne over klosteret og et vinterpuslespil hver dag', 'Løs dagens vinterpuslespil og tænd en lygte. Fem lygter giver dig en ny ugle: {0}. Hver dag venter en gave.'],
  fi: ['Lunta luostarissa ja talvipulma joka päivä', 'Ratkaise päivän talvipulma ja sytytä lyhty. Viisi lyhtyä tuo uuden pöllön: {0}. Joka päivä odottaa lahja.'],
  pl: ['Śnieg w opactwie i zimowa łamigłówka co dzień', 'Rozwiąż zimową łamigłówkę dnia i zapal latarnię. Pięć latarni przynosi nową sowę: {0}. Co dzień czeka prezent.'],
  tr: ['Manastırda kar ve her gün bir kış bulmacası', 'Günün kış bulmacasını çöz ve bir fener yak. Beş fener sana yeni bir baykuş getirir: {0}. Her gün hediye var.'],
  id: ['Salju di biara dan teka-teki musim dingin harian', 'Selesaikan teka-teki musim dingin harian dan nyalakan lentera. Lima lentera memberimu burung hantu: {0}.'],
  cs: ['Sníh na klášteře a zimní hádanka každý den', 'Vyřeš denní zimní hádanku a rozsviť lucernu. Pět luceren ti přinese novou sovu: {0}. Každý den čeká dárek.'],
};
export const EVENTS = {
  vinter: {
    ref: 'Vinterljus i klostret (1.0)', badge: 'SPECIAL_EVENT', purpose: 'APPROPRIATE_FOR_ALL_USERS', priority: 'HIGH',
    publish: START, start: START, slut: SLUT,
    text: Object.fromEntries(L15.map((l) => [l, [NAMN[l], TXT[l][0], TXT[l][1].replace('{0}', UGGLA[l])]])),
  },
};
for (const [id, E] of Object.entries(EVENTS)) for (const [l, [a, b, c]] of Object.entries(E.text)) {
  if ([...a].length > 30 || [...b].length > 50 || [...c].length > 120) throw new Error(`${id} ${l}: för lång text (${[...a].length}/${[...b].length}/${[...c].length})`);
}
// inga emojier (Apple) och högst 31 dagar
for (const [id, E] of Object.entries(EVENTS)) {
  if (/\p{Extended_Pictographic}/u.test(JSON.stringify(E.text))) throw new Error(`${id}: emojier i texten`);
  if (E.start && (new Date(E.slut) - new Date(E.start)) / 864e5 > 31) throw new Error(`${id}: längre än 31 dagar`);
}
for (const [id, E] of Object.entries(EVENTS)) for (const [l, [n, k, lang]] of Object.entries(E.text)) {
  if ([...n].length > 30 || [...k].length > 50 || [...lang].length > 120) throw new Error(`${id} ${l}: ${[...n].length}/30 ${[...k].length}/50 ${[...lang].length}/120`);
}

const finns = async () => alla(`/v1/apps/${APP}/appEvents?limit=50`);
const [cmd, a1, a2] = argv;
if (cmd === 'lage') {
  for (const e of await finns()) {
    console.log(e.id, e.attributes.referenceName, e.attributes.eventState, e.attributes.badge);
    // bildernas läge per språk (COMPLETE = klar hos Apple)
    const lage = {};
    for (const l of await alla(`/v1/appEvents/${e.id}/localizations?limit=50`)) {
      for (const s of await alla(`/v1/appEventLocalizations/${l.id}/appEventScreenshots?limit=10`)) {
        const k = `${s.attributes.appEventAssetType} ${s.attributes.assetDeliveryState?.state}`;
        (lage[k] ||= []).push(l.attributes.locale);
      }
    }
    for (const [k, v] of Object.entries(lage)) console.log(`  ${k}: ${v.length} (${v.join(' ')})`);
  }
}
if (cmd === 'skapa') {
  // kontrollerna först, före första anropet
  if (a1 && !EVENTS[a1]) throw new Error(`okänd händelse: ${a1}`);
  if (!START) throw new Error('ange --start <ISO-tid>, t.ex. --start 2026-12-20T08:00:00Z (när 1.1 är ute)');
  // bara länderna där appen finns (Kina m.fl. är otillgängliga och ska inte få händelsen heller)
  const tillg = (await get(`/v1/apps/${APP}/appAvailabilityV2`)).data;
  const terr = (await alla(`/v2/appAvailabilities/${tillg.id}/territoryAvailabilities?limit=200&include=territory`))
    .filter((t) => t.attributes.available).map((t) => t.relationships?.territory?.data?.id).filter(Boolean);
  if (terr.length < 10) throw new Error(`för få länder (${terr.length}) – kolla tillgängligheten`);
  console.log(`länder: ${terr.length}${terr.includes('CHN') ? ' (MED Kina)' : ' (utan Kina)'}`);
  const har = await finns();
  for (const [id, E] of Object.entries(EVENTS).filter(([id]) => !a1 || id === a1)) {
    let ev = har.find((x) => x.attributes.referenceName === E.ref);
    const attrs = { referenceName: E.ref, badge: E.badge, primaryLocale: 'en-US', priority: E.priority, purpose: E.purpose, purchaseRequirement: 'NO_COST_ASSOCIATED',
      territorySchedules: [{ territories: terr, publishStart: E.publish, eventStart: E.start, eventEnd: E.slut }] };
    await steg(`händelse ${id}`, async () => {
      if (ev) { await call('PATCH', `/v1/appEvents/${ev.id}`, { data: { type: 'appEvents', id: ev.id, attributes: attrs } }); return `uppdaterad ${ev.id}`; }
      ev = (await call('POST', '/v1/appEvents', { data: { type: 'appEvents', attributes: attrs, relationships: { app: { data: { type: 'apps', id: APP } } } } })).data;
      return `skapad ${ev.id}`;
    });
    if (!ev) continue;
    const lok = await alla(`/v1/appEvents/${ev.id}/localizations?limit=50`);
    for (const [l, [name, shortDescription, longDescription]] of Object.entries(E.text)) {
      const locale = LOC[l], f = lok.find((x) => x.attributes.locale === locale);
      await steg(`  ${id} ${locale}`, async () => {
        if (f) { await call('PATCH', `/v1/appEventLocalizations/${f.id}`, { data: { type: 'appEventLocalizations', id: f.id, attributes: { name, shortDescription, longDescription } } }); return 'uppdaterad'; }
        await call('POST', '/v1/appEventLocalizations', { data: { type: 'appEventLocalizations', attributes: { locale, name, shortDescription, longDescription }, relationships: { appEvent: { data: { type: 'appEvents', id: ev.id } } } } });
        return 'ny';
      });
    }
  }
}
if (cmd === 'bilder') {
  const E = EVENTS[a1], mapp = a2;
  const ev = (await finns()).find((x) => x.attributes.referenceName === E?.ref);
  if (!ev) throw new Error('händelsen finns inte – kör skapa först');
  const lok = await alla(`/v1/appEvents/${ev.id}/localizations?limit=50`);
  for (const l of lok) {
    for (const [typ, fil] of [['EVENT_CARD', 'kort.jpg'], ['EVENT_DETAILS_PAGE', 'sida.jpg']]) {
      const loc = l.attributes.locale, egen = path.join(mapp, loc, fil), fall = path.join(mapp, fil);
      const f = fs.existsSync(egen) ? egen : fall;
      await steg(`  ${a1} ${loc} ${typ}`, async () => {
        const gamla = await alla(`/v1/appEventLocalizations/${l.id}/appEventScreenshots?limit=10`);
        for (const g of gamla.filter((x) => x.attributes.appEventAssetType === typ)) await call('DELETE', `/v1/appEventScreenshots/${g.id}`);
        const buf = fs.readFileSync(f);
        const res = (await call('POST', '/v1/appEventScreenshots', { data: { type: 'appEventScreenshots', attributes: { fileName: path.basename(f), fileSize: buf.length, appEventAssetType: typ }, relationships: { appEventLocalization: { data: { type: 'appEventLocalizations', id: l.id } } } } })).data;
        for (const op of res.attributes.uploadOperations) {
          const h = Object.fromEntries(op.requestHeaders.map((x) => [x.name, x.value]));
          const r = await fetch(op.url, { method: op.method, headers: h, body: buf.subarray(op.offset, op.offset + op.length) });
          if (!r.ok) throw new Error(`uppladdning ${r.status}`);
        }
        await call('PATCH', `/v1/appEventScreenshots/${res.id}`, { data: { type: 'appEventScreenshots', id: res.id, attributes: { uploaded: true } } });
        return path.relative(mapp, f);
      });
    }
  }
}
if (cmd === 'skicka') {
  const E = EVENTS[a1];
  const ev = (await finns()).find((x) => x.attributes.referenceName === E?.ref);
  if (!ev) throw new Error('händelsen finns inte');
  await steg(`${a1} → App Review`, async () => {
    const sub = await call('POST', '/v1/reviewSubmissions', { data: { type: 'reviewSubmissions', attributes: { platform: 'IOS' }, relationships: { app: { data: { type: 'apps', id: APP } } } } });
    await call('POST', '/v1/reviewSubmissionItems', { data: { type: 'reviewSubmissionItems', relationships: { reviewSubmission: { data: { type: 'reviewSubmissions', id: sub.data.id } }, appEvent: { data: { type: 'appEvents', id: ev.id } } } } });
    await call('PATCH', `/v1/reviewSubmissions/${sub.data.id}`, { data: { type: 'reviewSubmissions', id: sub.data.id, attributes: { submitted: true } } });
    return `inskickad (${sub.data.id})`;
  });
}
