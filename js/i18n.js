// Ugglekullens språk (15). Den svenska texten är nyckeln: t('Svensk text') ger översättningen.
// Engelskan finns i i18n-en.js (EN) och övriga språk i js/i18n/<id>.js med formen
//   export default { t: { 'Svensk text': 'Översättning', … }, namn: { adj: [16 ord], noun: [7 ord], ordning? } }
// där t har alla nycklar i i18n-en.js med {0} {1} orörda, och namn är orden i vännernas namn (samma ordning som
// js/namn.js; ordning: 'noun' = substantivet först). En text som saknas visas på engelska.
// Valet görs under Inställningar → språkknappen och sparas i 'owlstone.lang'. Utan val gäller telefonens språk, och
// annars engelska. Ett byte laddar om sidan, eftersom pixeltexterna sparas som bilder.   ?lang=de tvingar ett språk.
// Kontroll: node tools/i18n-koll.mjs (svenska och engelska) och node tools/i18n-sprak.mjs (övriga språk).
import { EN } from './i18n-en.js';

export const LANGS = [
  ['en', 'English'], ['sv', 'Svenska'], ['de', 'Deutsch'], ['fr', 'Français'], ['es', 'Español'], ['it', 'Italiano'],
  ['pt', 'Português'], ['nl', 'Nederlands'], ['nb', 'Norsk'], ['da', 'Dansk'], ['fi', 'Suomi'], ['pl', 'Polski'],
  ['tr', 'Türkçe'], ['id', 'Bahasa Indonesia'], ['cs', 'Čeština'],
];
const STORE = 'owlstone.lang';
const known = (id) => LANGS.some(([k]) => k === id);
const ALIAS = { no: 'nb', nn: 'nb', in: 'id' };   // äldre och närliggande språkkoder

function chooseLanguage() {
  const wanted = [];
  try { wanted.push(new URLSearchParams(location.search).get('lang')); } catch { /* ingen adress */ }
  try { wanted.push(localStorage.getItem(STORE)); } catch { /* privat läge */ }
  const direct = wanted.find(known);
  if (direct) return direct;
  const device = typeof navigator === 'undefined' ? [] : navigator.languages?.length ? navigator.languages : [navigator.language];
  for (const tag of device) {
    const base = String(tag || '').toLowerCase().split('-')[0];
    if (known(ALIAS[base] || base)) return ALIAS[base] || base;
  }
  return 'en';
}
export const LANG = typeof location === 'undefined' ? 'en' : chooseLanguage();

let pack = {};
if (!['sv', 'en'].includes(LANG)) {
  try { pack = (await import(`./i18n/${LANG}.js`)).default || {}; } catch (e) { console.warn('språkfilen saknas:', LANG, e?.message); }
}
const local = pack.t || {};
const str = (v) => (typeof v === 'string' ? v : undefined);

export const langName = (id = LANG) => (LANGS.find(([k]) => k === id) || LANGS[0])[1];
export function setLang(id) {
  try { localStorage.setItem(STORE, id); } catch { /* privat läge */ }
  location.reload();
}
// t('Text {0} och {1}', a, b)
export function t(key, ...args) {
  const base = LANG === 'sv' ? key : str(local[key]) ?? str(EN[key]) ?? key;
  return args.length ? base.replace(/\{(\d)\}/g, (_, n) => String(args[+n] ?? '')) : base;
}
// namnet på ett dataobjekt med ett fält per språk ({ sv, en, de, … }): spelarens språk, annars språkfilens
// översättning av den svenska texten, annars engelska, annars svenska
export function nm(o) {
  if (!o) return '';
  return o[LANG] ?? (LANG === 'sv' ? undefined : str(local[o.sv])) ?? o.en ?? o.sv;
}
// orden i vännernas namn; null = js/namn.js (svenska och engelska)
export const NAMN = pack.namn || null;
