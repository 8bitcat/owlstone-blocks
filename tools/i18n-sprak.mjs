// Kollar språkfilerna js/i18n/<id>.js mot engelskan (js/i18n-en.js):  node tools/i18n-sprak.mjs [de fr …]
// Fel (exit 1): saknad fil eller nyckel, okänd nyckel, platshållare {0} {1} som inte stämmer, tecken som något av
// pixeltypsnitten saknar (assets/manifest-c.json), namnlistor med fel antal ord (namn.adj 16, namn.noun 7).
// Varning (inte fel): korta texter (knappar, rubriker) som är mycket längre än både svenskan och engelskan.
//   --tyst   bara en rad per språk
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { EN } from '../js/i18n-en.js';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ALLA = ['de', 'fr', 'es', 'it', 'pt', 'nl', 'nb', 'da', 'fi', 'pl', 'tr', 'id', 'cs'];
const args = process.argv.slice(2), tyst = args.includes('--tyst');
const vilka = args.filter((a) => !a.startsWith('--')).length ? args.filter((a) => !a.startsWith('--')) : ALLA;
const fonts = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/manifest-c.json'), 'utf8')).fonts;
const GL = Object.values(fonts).map((f) => new Set([' ', ...Object.keys(f.glyphs)]));
const ph = (s) => (s.match(/\{\d\}/g) || []).sort().join('');
const keys = Object.keys(EN);
let fel = 0;
for (const id of vilka) {
  const fil = path.join(ROOT, 'js', 'i18n', id + '.js');
  if (!fs.existsSync(fil)) { console.log(`✗ ${id}: filen saknas (js/i18n/${id}.js)`); fel++; continue; }
  let P; try { P = (await import(pathToFileURL(fil).href + '?t=' + Date.now())).default; } catch (e) { console.log(`✗ ${id}: går inte att läsa (${e.message})`); fel++; continue; }
  const T = P?.t || {}, ut = [];
  for (const k of keys) {
    const v = T[k];
    if (typeof v !== 'string' || !v) { ut.push(`saknas: ${JSON.stringify(k)}`); continue; }
    if (ph(v) !== ph(k)) ut.push(`platshållare: ${JSON.stringify(k)} → ${JSON.stringify(v)}`);
    const bad = [...new Set([...v].filter((ch) => ch !== '\n' && GL.some((g) => !g.has(ch))))];
    if (bad.length) ut.push(`tecken som typsnittet saknar (${bad.join(' ')}): ${JSON.stringify(v)}`);
  }
  for (const k of Object.keys(T)) if (!(k in EN)) ut.push(`okänd nyckel: ${JSON.stringify(k)}`);
  if (!Array.isArray(P?.namn?.adj) || P.namn.adj.length !== 16) ut.push('namn.adj ska ha 16 ord');
  if (!Array.isArray(P?.namn?.noun) || P.namn.noun.length !== 7) ut.push('namn.noun ska ha 7 ord');
  for (const w of [...(P?.namn?.adj || []), ...(P?.namn?.noun || [])]) {
    const bad = [...new Set([...String(w)].filter((ch) => GL.some((g) => !g.has(ch))))];
    if (bad.length) ut.push(`tecken som typsnittet saknar (${bad.join(' ')}) i namnet ${JSON.stringify(w)}`);
  }
  const lang = keys.filter((k) => typeof T[k] === 'string' && Math.max(k.length, EN[k].length) <= 22 && T[k].length > Math.max(k.length, EN[k].length) + 5);
  console.log(`${ut.length ? '✗' : '✓'} ${id}: ${Object.keys(T).length}/${keys.length} texter, ${ut.length} fel, ${lang.length} långa`);
  if (!tyst) {
    for (const u of ut.slice(0, 40)) console.log('    ' + u);
    if (ut.length > 40) console.log(`    … och ${ut.length - 40} till`);
    for (const k of lang.slice(0, 60)) console.log(`    lång: ${JSON.stringify(EN[k])} (${EN[k].length}) → ${JSON.stringify(T[k])} (${T[k].length})`);
  }
  fel += ut.length;
}
process.exit(fel ? 1 : 0);
