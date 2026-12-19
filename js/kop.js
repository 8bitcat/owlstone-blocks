// Köpen i appen: vilka produkter som finns och vad som är köpt (betalplanen i KONCEPT.md).
// Det köpta sparas för sig (owlstone.kop), inte i sparfilen, så att «Börja om» aldrig tar bort ett köp.
// Inget köp låser progressionen: alla 12 rum och alla dagliga pussel går att klara utan att betala. Köpen sparar tid
// (hjälpmedel, dubbelt murbruk) och ger ett fjärde fack, stensorter och ugglefigurer.
import { save, persist } from './state.js';
export const KOP_KEY = 'owlstone.kop';
const DAY = 864e5;

// usd = reservpriset i App Store Connect (StoreKit visar spelarens egen valuta: 29/49/99 kr)
export const PRODUCTS = {
  kista: { once: true, usd: '$9.99', gives: ['verktyg'], chisel: 20, swap: 20, name: 'Mästarmurarens kista', desc: 'Alla stensorter och ugglefigurer, fjärde facket, 40 hjälpmedel och dubbelt murbruk för alltid', icon: 'chest' },
  verktyg: { once: true, usd: '$4.99', name: 'Stenhuggarens verktyg', desc: 'Ett fjärde fack för alltid: lägg undan ett block och se nästa block i förväg', icon: 'tools' },
  larling: { usd: '$2.99', chisel: 10, swap: 5, dblDays: 3, name: 'Lärlingspaket', desc: '10 mejslar, 5 byt-block och dubbelt murbruk i 3 dagar', icon: 'gift' },
};
export const ORDER = ['kista', 'verktyg', 'larling'];

function read() { try { const k = JSON.parse(localStorage.getItem(KOP_KEY) || '{}'); return { own: k.own || {}, tx: k.tx || [] }; } catch { return { own: {}, tx: [] }; } }
export const kop = read();
export function persistKop() { try { localStorage.setItem(KOP_KEY, JSON.stringify(kop)); } catch { /* ingen lagring */ } }
// kistan ger också verktyget
export const owns = (k) => !!kop.own[k] || (k !== 'kista' && !!kop.own.kista && (PRODUCTS.kista.gives.includes(k) || k === 'kista'));
// fjärde facket: köpt, eller under provomgången (apprapporten 19 dec, p3: «Prova Stenhuggarens verktyg en omgång»)
export const hasHold = () => owns('verktyg') || save.offers?.prov === 'nu';
// dubbelt murbruk: kistan för alltid, lärlingspaketet i 3 dagar
export const mortarMult = (now = Date.now()) => (owns('kista') || (save.dblUntil || 0) > now ? 2 : 1);

// ger köpet; → true om något nytt gavs
export function grantProduct(k) {
  const p = PRODUCTS[k];
  if (!p) return false;
  if (p.once && kop.own[k]) return false;
  if (p.once) kop.own[k] = true;
  if (p.chisel) save.chisel += p.chisel;
  if (p.swap) save.swap += p.swap;
  if (p.dblDays) save.dblUntil = Math.max(Date.now(), save.dblUntil || 0) + p.dblDays * DAY;
  persist(); persistKop();
  return true;
}
