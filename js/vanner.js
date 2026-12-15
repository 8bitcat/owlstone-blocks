// Vänner och dagens rabatt mot vår egen server (owlstone.8bitcat.io, se server/README.md). Inget konto och inga
// egna namn: telefonen har ett slumpat spelar-id (hemligt) och får en vänkod och ett namn som servern hittar på
// («Glada Solrosen 42»). Allt fungerar utan nät – då visas bara det som finns sparat.
import { SERVER } from './config.js';
import { LANG, NAMN } from './i18n.js';
import { pushToken } from './notify.js';
import { ADJ, VAXT } from './namn.js';

const KEY = 'owlstone.vanner';
function read() { try { return { id: '', kod: '', namn: null, lista: [], ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return { id: '', kod: '', namn: null, lista: [] }; } }
export const V = read();
function persistV() { try { localStorage.setItem(KEY, JSON.stringify(V)); } catch { /* ingen lagring */ } }
if (!/^[0-9a-f]{32}$/.test(V.id)) { const b = new Uint8Array(16); crypto.getRandomValues(b); V.id = [...b].map((x) => x.toString(16).padStart(2, '0')).join(''); persistV(); }

// språkfilernas namn (js/i18n/<id>.js → namn) går före namn.js; ordning 'noun' = substantivet först
export const nameText = (n) => {
  if (!n) return '';
  const adj = (NAMN?.adj || ADJ[LANG] || ADJ.en)[n.a] || '', noun = (NAMN?.noun || VAXT[LANG] || VAXT.en)[n.v] || '';
  return (NAMN?.ordning === 'noun' ? `${noun} ${adj} ${n.n}` : `${adj} ${noun} ${n.n}`).trim();
};
const off = () => { try { return new URLSearchParams(location.search).has('utannat'); } catch { return false; } };
async function post(path, body) {
  if (off()) return { ok: false, fel: 'nat' };
  try {
    const c = new AbortController(), tm = setTimeout(() => c.abort(), 8000);
    const r = await fetch(SERVER + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: V.id, ...body }), signal: c.signal });
    clearTimeout(tm);
    return await r.json();
  } catch { return { ok: false, fel: 'nat' }; }
}
// vid start och när appen kommer fram: servern vet att vi är inne (och får pushkoden om det finns en)
let helloT = 0;
export async function hello() {
  if (Date.now() - helloT < 20000) return;
  helloT = Date.now();
  const tok = pushToken();
  const r = await post('/hej', { lang: LANG, tz: new Date().getTimezoneOffset(), ...(tok ? { token: tok } : { on: false }) });
  if (r.ok) { V.kod = r.kod; V.namn = r.namn; persistV(); }
  return r;
}
export async function addFriend(kod) {
  const r = await post('/van', { kod: String(kod || '').trim().toUpperCase() });
  if (r.ok) try { window.stats8?.h('van_tillagd'); } catch { /* ok */ }
  return r;
}
export const removeFriend = (kod) => post('/bort', { kod });
export async function sendDaily(dag, t, h, s) { return post('/dagens', { dag, t: Math.max(5, Math.round(t)), h, s }); }
export async function loadFriends(dag) {
  const r = await post('/vanner', { dag });
  if (r.ok) { V.kod = r.kod; V.namn = r.namn; V.lista = r.vanner || []; V.hamtad = Date.now(); persistV(); }
  return r;
}
