// Skriver app/gamecenter/data.json (läses av app/tools/asc-gamecenter.mjs): node app/gamecenter/gor-data.mjs
// Topplistorna och prestationerna står i js/prestationer.js (TOPPLISTOR och PREST: id, sv, how), samma som rutan
// «Game Center» i spelet visar. Översättningarna tas ur spelets egna språkfiler (js/i18n-en.js och js/i18n/<id>.js),
// så Game Center säger samma sak som spelet. Ett språk tas med först när dess fil har ALLA Game Center-texterna;
// till dess hoppas det över (en rad om det), och asc-gamecenter.mjs lägger till det när skriptet körs igen.
//   --strikt   stoppa i stället om något av de 15 språken saknas (inför inskicket, när språkfilerna är klara)
// id blir vendorIdentifier owlstone.<id> i App Store Connect och i js/gamecenter.js (GC).
import fs from 'fs';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const L = ['sv', 'en', 'de', 'fr', 'es', 'it', 'pt', 'nl', 'nb', 'da', 'fi', 'pl', 'tr', 'id', 'cs'];
const STRIKT = process.argv.includes('--strikt');
const { EN } = await import(pathToFileURL(path.join(ROOT, 'js', 'i18n-en.js')).href);
const TX = { sv: null, en: EN };
for (const l of L.slice(2)) {
  const f = path.join(ROOT, 'js', 'i18n', l + '.js');
  if (fs.existsSync(f)) TX[l] = (await import(pathToFileURL(f).href)).default?.t || {};
}

// js/prestationer.js läses som text (modulen behöver webbläsaren)
const src = fs.readFileSync(path.join(ROOT, 'js', 'prestationer.js'), 'utf8');
const block = (namn) => { const i = src.indexOf(`export const ${namn} = [`); if (i < 0) throw new Error(`${namn} saknas i js/prestationer.js`); return src.slice(i, src.indexOf('\n];', i)); };
const LB = [...block('TOPPLISTOR').matchAll(/\{ id: '([a-z_0-9]+)', sv: '([^']+)'/g)].map((m) => ({ id: m[1], sv: m[2] }));
const PREST = [...block('PREST').matchAll(/\{ id: '([a-z_0-9]+)', sv: '([^']+)', how: '([^']+)'/g)].map((m) => ({ id: m[1], sv: m[2], how: m[3] }));

// poäng per prestation (högst 100 var, högst 1000 sammanlagt)
const POANG = { first_line: 10, combo_3: 30, lines_3: 40, score_1000: 30, score_3000: 60, room_1: 20, room_6: 60, room_12: 100, stones: 60,
  daily_1: 20, daily_master: 40, daily_7: 50, streak_7: 50, streak_30: 80, friend: 20, winter: 50 };
// topplistornas inställningar (BEST_SCORE: bästa värdet gäller; daily: lägst bäst och nollas varje dygn)
const LBX = {
  best_score: { sort: 'DESC', min: 1, max: 999999 },
  lines: { sort: 'DESC', min: 1, max: 9999999 },
  daily: { sort: 'ASC', min: 1, max: 99, recurring: { start: '2026-12-16T00:00:00Z', duration: 'PT24H', rule: 'FREQ=DAILY;INTERVAL=1' } },
};

// språken som har alla texter
const texter = [...LB.map((x) => x.sv), ...PREST.flatMap((a) => [a.sv, a.how])];
const sprak = L.filter((l) => {
  if (l === 'sv') return true;
  if (!TX[l]) { if (STRIKT) throw new Error(`språkfilen js/i18n/${l}.js saknas`); console.log(`- ${l}: språkfilen saknas än, tas med senare`); return false; }
  const saknas = texter.filter((s) => typeof TX[l][s] !== 'string' || !TX[l][s]);
  if (saknas.length) { if (STRIKT) throw new Error(`${l} saknar ${saknas.length} texter, t.ex. ${JSON.stringify(saknas[0])}`); console.log(`- ${l}: ${saknas.length} Game Center-texter saknas, tas med senare`); return false; }
  return true;
});
const tr = (l, s) => (l === 'sv' ? s : TX[l][s]);
const per = (s) => Object.fromEntries(sprak.map((l) => [l, tr(l, s)]));

const data = {
  _om: 'Game Center för Owlstone Blocks. Skapas av app/gamecenter/gor-data.mjs ur js/prestationer.js och språkfilerna, läses av app/tools/asc-gamecenter.mjs (koll | allt | version | inskick). id blir vendorIdentifier owlstone.<id> i App Store Connect och i js/gamecenter.js (GC). Bilderna görs av app/gamecenter/gor-bilder.py.',
  prefix: 'owlstone.',
  sprak,
  leaderboards: LB.map((l) => {
    const x = LBX[l.id]; if (!x) throw new Error('inställningar saknas för topplistan ' + l.id);
    return { id: l.id, referens: l.sv, namn: per(l.sv), format: 'INTEGER', sort: x.sort, typ: 'BEST_SCORE', min: x.min, max: x.max, ...(x.recurring ? { recurring: x.recurring } : {}) };
  }),
  achievements: PREST.map((a) => {
    if (!POANG[a.id]) throw new Error('poäng saknas: ' + a.id);
    const besk = per(a.how);
    return { id: a.id, referens: `${a.sv} (${a.id})`, poang: POANG[a.id], dold: false, namn: per(a.sv), fore: besk, efter: besk, bild: `gamecenter/bilder/${a.id}.png` };
  }),
};
// samma nycklar som js/gamecenter.js
const gc = fs.readFileSync(path.join(ROOT, 'js', 'gamecenter.js'), 'utf8');
for (const x of [...data.leaderboards, ...data.achievements]) if (!gc.includes(`'${x.id}'`)) throw new Error(`${x.id} saknas i GC i js/gamecenter.js`);
for (const x of [...data.leaderboards, ...data.achievements]) for (const [k, v] of Object.entries(x.namn)) if (v.length > 30) throw new Error(`${x.id} ${k}: namnet är ${v.length} tecken (högst 30): ${v}`);
for (const a of data.achievements) for (const [k, v] of Object.entries(a.fore)) if (v.length > 200) throw new Error(`${a.id} ${k}: beskrivningen är för lång`);
const summa = data.achievements.reduce((a, x) => a + x.poang, 0);
if (summa > 1000) throw new Error('poäng ' + summa);
fs.writeFileSync(path.join(ROOT, 'app', 'gamecenter', 'data.json'), JSON.stringify(data, null, 1) + '\n');
console.log(`✓ data.json: ${data.leaderboards.length} topplistor, ${data.achievements.length} prestationer, ${summa} poäng, språk: ${sprak.join(' ')}`);
