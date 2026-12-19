// Köpen i App Store (StoreKit 2 via @capgo/native-purchases, samma tillägg som Santa Surfer och Kurvkungen).
// Produkterna skapas i App Store Connect med app/tools/asc-iap.mjs (id io.eightbitcat.owlstone.<nyckel>).
// Engångsköpen går att återställa; kassapåsarna är förbrukningsköp och bokförs per transaktions-id, så att samma
// köp aldrig ger kassa två gånger. Webben har inga köp ("Finns i appen"). ?testkop=1 låtsas köpa (testerna).
import { kop, persistKop, grantProduct, PRODUCTS } from './kop.js';

const PFX = 'io.eightbitcat.owlstone.';
const consumable = (k) => !PRODUCTS[k]?.once;
const TEST = (() => { try { return new URLSearchParams(location.search).has('testkop'); } catch { return false; } })();
const plug = () => { try { return window.Capacitor?.isNativePlatform?.() ? window.Capacitor.Plugins?.NativePurchases || null : null; } catch { return null; } };
export const canBuy = () => !!plug() || TEST;
const prices = {};
const belopp = {}, valuta = {};                          // kundpriset som tal och valutan, från App Store (getProducts)
// köpflödet i statistiken (stats8 version 2, apprapporten 19 dec, p1): kop_start → kop / kop_avbrutet / kop_fel /
// kop_vantar, med sku, pris, valuta och plats (varifrån: senaste stats8.butik() eller platsen som skickas med)
const S8 = (fn, ...a) => { try { window.stats8?.[fn]?.(...a); } catch { /* ingen statistik */ } };
const usd = (k) => Number(String(PRODUCTS[k]?.usd || '').replace(/[^0-9.]/g, '')) || undefined;
const kopKlar = (k, plats) => S8('kop', PFX + k, belopp[k] ?? usd(k), valuta[k] || (belopp[k] == null ? 'USD' : undefined), plats);
let kopPagar = false;                                    // ett köp via buy() pågår (statistiken räknar det där)
export const priceText = (k) => prices[k] || '';      // Apples pris i spelarens valuta; tomt tills StoreKit svarat (aldrig ett hårdkodat pris)

function book(tx) {
  const id = String(tx?.productIdentifier || '');
  if (!id.startsWith(PFX)) return null;
  const k = id.slice(PFX.length);
  if (!PRODUCTS[k] || tx.revocationDate) return null;
  const tid = String(tx.transactionId || tx.id || '');
  if (tid && kop.tx.includes(tid)) return null;
  const ok = grantProduct(k);
  if (tid) { kop.tx.push(tid); if (kop.tx.length > 400) kop.tx.splice(0, kop.tx.length - 400); }
  persistKop();
  return ok ? k : null;
}

// → 'ok' | 'cancel' | 'pending' | 'error' | 'web' | 'owned'
// plats: varifrån köpet trycktes (butik, erbjudande_kista …); utan plats gäller senaste stats8.butik()
export async function buy(k, plats) {
  const p = PRODUCTS[k];
  if (!p) return 'error';
  if (p.once && kop.own[k]) return 'owned';
  const NP = plug();
  S8('kopStart', PFX + k, plats);
  if (!NP) { if (TEST) { grantProduct(k); kopKlar(k, plats); return 'ok'; } return 'web'; }
  kopPagar = true;
  try {
    const tx = await NP.purchaseProduct({ productIdentifier: PFX + k, productType: 'inapp', quantity: 1, isConsumable: consumable(k) });
    if (!book(tx) && !tx?.transactionId) grantProduct(k);
    kopKlar(k, plats);
    return 'ok';
  } catch (e) {
    const m = String(e?.message || e || '');
    const r = /pending|deferred/i.test(m) ? 'pending' : /cancel/i.test(m) ? 'cancel' : 'error';
    if (r === 'cancel') S8('kopAvbrutet', PFX + k, plats, 'avbrutet');
    else if (r === 'pending') S8('kopVantar', PFX + k, plats);
    else S8('kopFel', PFX + k, plats, m.slice(0, 80));
    return r;
  } finally { kopPagar = false; }
}
// → antal engångsköp som kom tillbaka, eller 'web' / 'error'
export async function restore(quiet = false) {
  const NP = plug();
  if (!quiet) S8('aterstall');                             // bara när spelaren trycker, inte den tysta vid start
  if (!NP) return TEST ? 0 : 'web';
  try {
    if (!quiet) await NP.restorePurchases();
    const r = await NP.getPurchases({ productType: 'inapp', onlyCurrentEntitlements: true });
    let n = 0; const kvar = new Set();
    for (const tx of r?.purchases || []) { const k = String(tx.productIdentifier || '').slice(PFX.length); if (consumable(k)) continue; if (!tx.revocationDate) kvar.add(k); if (book(tx)) n++; }
    // återbetalda köp låses igen: det som står som ägt men inte längre finns bland Apples gällande köp
    if (Array.isArray(r?.purchases)) { let andrat = false; for (const k of Object.keys(kop.own)) if (PRODUCTS[k]?.once && kop.own[k] && !kvar.has(k)) { delete kop.own[k]; andrat = true; } if (andrat) { persistKop(); n = Math.max(n, 1); } }
    return n;
  } catch { return 'error'; }
}
// vid start: priser i rätt valuta och köp som blir klara senare (t.ex. när en förälder godkänner)
export function startShop(onBought) {
  const NP = plug();
  if (!NP) return;
  try { NP.addListener?.('transactionUpdated', (tx) => { const k = book(tx); if (k && !kopPagar) { kopKlar(k); onBought?.(k); } /* pågår buy() visar knappen själv tacket, annars blir det två rutor */ }); } catch { /* ok */ }
  NP.getProducts({ productIdentifiers: Object.keys(PRODUCTS).map((k) => PFX + k), productType: 'inapp' })
    .then((r) => { for (const pr of r?.products || []) { const k = String(pr.identifier || pr.productIdentifier || '').slice(PFX.length); if (!PRODUCTS[k]) continue; if (pr.priceString) prices[k] = pr.priceString;
        const n = Number(pr.price); if (Number.isFinite(n) && n > 0) belopp[k] = n; if (pr.currencyCode) valuta[k] = String(pr.currencyCode); } onBought?.(null); })
    .catch(() => {});
  setTimeout(() => { restore(true).then((n) => { if (n > 0) onBought?.(null); }).catch(() => {}); }, 3000);
}
