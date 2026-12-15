// Spelets språk (15). Svenskan är nyckeln: t('Svensk text') slår upp översättningen. Engelskan ligger i
// i18n-en.js (EN), övriga språk i js/i18n/<id>.js:
//   export default {
//     t: { 'Svensk text': 'Översättning', … },      alla nycklar i i18n-en.js, {0} {1} orörda
//     namn: { adj: [16 ord], noun: [7 ord], ordning? },  vännernas namn (samma ordning som js/namn.js);
//                                                         ordning: 'noun' = substantivet först
//   };
// Saknas en text (eller hela filen) visas engelskan. Språket väljs i Inställningar → språkknappen (sparas per enhet i
// 'owlstone.lang'); utan val gäller enhetens språk, annars engelska. Byte av språk laddar om sidan, eftersom
// pixeltexterna cachas i bilder.
//   ?lang=de   tvingar ett språk (prov, skärmbilder)
// Kontroll: node tools/i18n-koll.mjs (svenska/engelska) och node tools/i18n-sprak.mjs (övriga språk).
import { EN } from './i18n-en.js';

export const LANGS = [
  ['en', 'English'], ['sv', 'Svenska'], ['de', 'Deutsch'], ['fr', 'Français'], ['es', 'Español'], ['it', 'Italiano'],
  ['pt', 'Português'], ['nl', 'Nederlands'], ['nb', 'Norsk'], ['da', 'Dansk'], ['fi', 'Suomi'], ['pl', 'Polski'],
  ['tr', 'Türkçe'], ['id', 'Bahasa Indonesia'], ['cs', 'Čeština'],
];
const IDS = LANGS.map((l) => l[0]);
const LANG_KEY = 'owlstone.lang';
function pick() {
  try { const q = new URLSearchParams(location.search).get('lang'); if (IDS.includes(q)) return q; } catch { /* ingen URL */ }
  try { const s = localStorage.getItem(LANG_KEY); if (IDS.includes(s)) return s; } catch { /* privat läge */ }
  const navs = (typeof navigator !== 'undefined' && (navigator.languages?.length ? navigator.languages : [navigator.language])) || [];
  for (const l of navs) {
    const b = String(l || '').toLowerCase().split('-')[0];
    const id = b === 'no' || b === 'nn' ? 'nb' : b === 'in' ? 'id' : b;
    if (IDS.includes(id)) return id;
  }
  return 'en';
}
export const LANG = typeof location === 'undefined' ? 'en' : pick();
let P = {};
if (LANG !== 'sv' && LANG !== 'en') {
  try { P = (await import(`./i18n/${LANG}.js`)).default || {}; } catch (e) { console.warn('språket saknas:', LANG, e?.message); }
}
const TX = P.t || {};
export const langName = (id = LANG) => (LANGS.find((l) => l[0] === id) || LANGS[0])[1];
export function setLang(id) {
  try { localStorage.setItem(LANG_KEY, id); } catch { /* privat läge */ }
  location.reload();
}

// t('Text {0} och {1}', a, b)
export function t(s, ...vals) {
  let out = LANG === 'sv' ? s : (typeof TX[s] === 'string' ? TX[s] : typeof EN[s] === 'string' ? EN[s] : s);
  if (vals.length) out = out.replace(/\{(\d)\}/g, (_, i) => String(vals[+i] ?? ''));
  return out;
}
// namnet på ett dataobjekt med fält per språk ({ sv, en, de, … }): spelarens språk, annars språkfilens översättning
// av svenskan (t-nyckeln), annars engelska, annars svenska
export const nm = (o) => (o ? o[LANG] ?? (LANG !== 'sv' && typeof TX[o.sv] === 'string' ? TX[o.sv] : undefined) ?? o.en ?? o.sv : '');
// orden i vännernas namn – null = använd js/namn.js (sv/en)
export const NAMN = P.namn || null;
