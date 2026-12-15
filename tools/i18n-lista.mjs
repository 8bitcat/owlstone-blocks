// Listar alla svenska textnycklar som spelet skickar genom t() och vilka som saknas i js/i18n-en.js.
//   node tools/i18n-lista.mjs [--saknas] [--var]
// --saknas skriver ut de saknade nycklarna som en mall att klistra in, --var visar var varje nyckel står.
// Nycklarna kommer från två håll:
//   1. direkta anrop t('…') i js/*.js
//   2. datatabeller vars strängar når t() via en variabel: TUTORIAL, SAY, ROOM_DONE och NOTIS_DAILY (texts.js),
//      PRODUCTS (kop.js), ROOMS/STONES/OWLS (abbey.js), POOL (quests.js) och Abbot Hoos say('…') i play.js.
// Spelarnamnen (namn.js) och «Fler spel» (more.js) har egna sv/en-listor och går inte genom t().
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const rd = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const unq = (s) => s.replace(/\\(['"\\])/g, '$1').replace(/\\n/g, '\n');
export const jsFiles = () => fs.readdirSync(path.join(ROOT, 'js')).filter((f) => f.endsWith('.js') && !f.startsWith('i18n')).map((f) => 'js/' + f);
const lineOf = (src, ix) => src.slice(0, ix).split('\n').length;

// → Map(nyckel → ['fil:rad', …])
export async function collectKeys() {
  const keys = new Map();
  const add = (k, where) => { if (typeof k !== 'string' || !k) return; if (!keys.has(k)) keys.set(k, []); if (where && !keys.get(k).includes(where)) keys.get(k).push(where); };
  // var en sträng står i en fil (första träffen), för datatabellerna
  const find = (f, s) => { const src = rd(f); const esc = s.replace(/\\/g, '\\\\').replace(/'/g, "\\'"); let ix = src.indexOf("'" + esc + "'"); if (ix < 0) ix = src.indexOf(JSON.stringify(s)); return ix < 0 ? f : f + ':' + lineOf(src, ix); };

  // 1. direkta anrop
  for (const f of jsFiles()) {
    const src = rd(f);
    for (const m of src.matchAll(/(?<![\w.$])t\(\s*(['"])((?:(?!\1)[^\\\n]|\\.)*)\1/g)) add(unq(m[2]), f + ':' + lineOf(src, m.index));
  }
  // 2a. texts.js (inga beroenden, kan läsas in direkt)
  const T = await import(pathToFileURL(path.join(ROOT, 'js/texts.js')).href);
  for (const st of T.TUTORIAL) add(st.s, find('js/texts.js', st.s));
  for (const st of T.GUIDE) add(st.s, find('js/texts.js', st.s));
  for (const arr of Object.values(T.SAY)) for (const s0 of arr) add(s0, find('js/texts.js', s0));
  for (const s0 of Object.values(T.ROOM_DONE)) add(s0, find('js/texts.js', s0));
  for (const s0 of T.NOTIS_DAILY) add(s0, find('js/texts.js', s0));
  // 2b. tabeller i filer som behöver webbläsaren: läs strängarna ur källkoden
  const grab = (f, re, block = null) => {
    let src = rd(f), off = 0;
    if (block) { const m = block.exec(src); if (!m) throw new Error(`${f}: hittar inte ${block}`); off = m.index; src = m[0]; }
    let n = 0;
    for (const m of src.matchAll(re)) { add(unq(m[2]), f + ':' + lineOf(rd(f), off + m.index)); n++; }
    if (!n) throw new Error(`${f}: inga strängar för ${re} – har tabellen bytt form?`);
  };
  const STR = "(['\"])((?:(?!\\1)[^\\\\\\n]|\\\\.)*)\\1";
  grab('js/kop.js', new RegExp('\\b(?:name|desc): ' + STR, 'g'), /export const PRODUCTS = \{[\s\S]*?\n\};/);
  grab('js/abbey.js', new RegExp('\\bname: ' + STR, 'g'));
  grab('js/quests.js', new RegExp('\\bs: ' + STR, 'g'), /const POOL = \[[\s\S]*?\n\];/);
  grab('js/play.js', new RegExp('\\bsay\\(' + STR, 'g'));
  // Game Center (js/prestationer.js): topplistornas och prestationernas namn och beskrivningar
  grab('js/prestationer.js', new RegExp('\\b(?:sv|how): ' + STR, 'g'));
  return keys;
}
// engelskan som redan står i manifestet (sv → en), som förslag och för jämförelse
export function manifestEn() {
  const out = {};
  for (const l of ['a', 'b', 'c']) {
    const f = path.join(ROOT, `assets/manifest-${l}.json`); if (!fs.existsSync(f)) continue;
    for (const r of Object.values(JSON.parse(fs.readFileSync(f, 'utf8')).rooms || {})) for (const it of r.items || []) if (it.sv && it.en) out[it.sv] = it.en;
  }
  return out;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { EN } = await import('../js/i18n-en.js');
  const keys = await collectKeys();
  const list = [...keys.keys()].sort((a, b) => a.localeCompare(b, 'sv'));
  const miss = list.filter((k) => typeof EN[k] !== 'string');
  if (process.argv.includes('--var')) for (const k of list) console.log(JSON.stringify(k) + '  ← ' + keys.get(k).join(', '));
  if (process.argv.includes('--saknas')) { const sug = manifestEn(); for (const k of miss) console.log(`  ${JSON.stringify(k)}: ${JSON.stringify(sug[k] || '')},`); }
  console.log(`${list.length} nycklar, ${miss.length} saknas på engelska`);
}
