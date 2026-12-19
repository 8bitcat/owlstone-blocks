// Game Center i iPhone-appen: Ugglekullens topplistor och prestationer. Den nativa delen är pluginen
// app/plugins/owlstone-gamecenter (window.Capacitor.Plugins.GameCenter). Listorna och prestationerna skapas i
// App Store Connect med app/tools/asc-gamecenter.mjs ur app/gamecenter/data.json, med samma id:n som i GC nedan.
//
//   startGC()               vid start, utan await: tyst inloggning (Apple visar själv sin banner, spelet väntar inte)
//   gcReady()               true när spelaren är inloggad
//   gcScore(lista, värde)   lista = nyckel i GC.lb ('best_score') eller hela id:t ('owlstone.best_score')
//   gcAchieve(id, pct=100)  id = nyckel i GC.ach ('first_line') eller hela id:t; 0–100 (delvis klar går bra)
//   gcShow(vad)             'dashboard' | 'leaderboards' | 'achievements' | en topplista
//   gcState()               { available, authenticated, name }
// Allt är tyst utan pluginen (webben, äldre bygge), med Game Center avstängt eller utan nät: inget kastar och varje
// anrop har en tidsgräns. Det som kommer före inloggningen väntar i en liten kö och skickas när spelaren är inne.

const PREFIX = 'owlstone.';
const named = (keys) => keys.reduce((o, k) => ((o[k] = PREFIX + k), o), {});
export const GC = {
  // topplistorna (samma nycklar som TOPPLISTOR i js/prestationer.js)
  lb: named(['best_score', 'lines', 'daily']),
  // prestationerna (samma nycklar som PREST i js/prestationer.js och achievements i app/gamecenter/data.json)
  ach: named(['first_line', 'combo_3', 'lines_3', 'score_1000', 'score_3000', 'room_1', 'room_6', 'room_12', 'stones',
    'daily_1', 'daily_master', 'daily_7', 'streak_7', 'streak_30', 'friend', 'winter']),
};
const FEWEST_WINS = new Set([PREFIX + 'daily']);   // dagens pussel: färst block är bäst, övriga listor: högst
const WAIT_MS = { login: 8000, send: 6000, show: 4000 };
const SENT_KEY = 'owlstone.gc';
const QUEUE_MAX = 40;

function bridge() {
  try {
    if (window.__gcTest) return window.__gcTest;   // låtsaspluginen i proven
    const cap = window.Capacitor;
    return cap?.isNativePlatform?.() ? cap.Plugins?.GameCenter || null : null;
  } catch { return null; }
}
// kör fn med tidsgräns; ger fallback vid fel eller när tiden går ut, avvisas aldrig
function timed(fn, ms, fallback) {
  return new Promise((resolve) => {
    let over = false;
    const finish = (v) => { if (!over) { over = true; clearTimeout(timer); resolve(v); } };
    const timer = setTimeout(() => finish(fallback), ms);
    try { Promise.resolve(fn()).then(finish, () => finish(fallback)); } catch { finish(fallback); }
  });
}
// vilka prestationer som redan gått iväg, per Game Center-spelare (så att 100 % inte skickas om varje gång)
const sentLog = {
  read() { try { return JSON.parse(localStorage.getItem(SENT_KEY) || '{}') || {}; } catch { return {}; } },
  get(player, id) { return this.read().ach?.[player]?.[id] || 0; },
  set(player, id, pct) {
    const all = this.read(), mine = ((all.ach ||= {})[player] ||= {});
    mine[id] = Math.max(pct, mine[id] || 0);
    try { localStorage.setItem(SENT_KEY, JSON.stringify(all)); } catch { /* full lagring */ }
  },
};

class Kullen {
  constructor() { this.signedIn = false; this.player = ''; this.pendingLogin = null; this.listening = false; this.flushing = false; this.scores = new Map(); this.badges = new Map(); }
  onState(s) {
    this.signedIn = !!s?.authenticated;
    this.player = this.signedIn ? String(s.displayName || '') : '';
    if (this.signedIn) this.flush().catch(() => {});
  }
  // väntande topplistevärde: det bästa av det gamla och det nya
  keepScore(id, v) {
    if (this.scores.size >= QUEUE_MAX && !this.scores.has(id)) return;
    const old = this.scores.get(id);
    this.scores.set(id, old === undefined ? v : FEWEST_WINS.has(id) ? Math.min(old, v) : Math.max(old, v));
  }
  keepBadge(id, pct) {
    if (this.badges.size >= QUEUE_MAX && !this.badges.has(id)) return;
    this.badges.set(id, Math.max(pct, this.badges.get(id) ?? pct));
  }
  async sendScore(P, id, v) { return !!(await timed(() => P.submitScore({ leaderboardId: id, value: v }), WAIT_MS.send, null))?.ok; }
  async sendBadge(P, id, pct) {
    const who = (this.player || '?').toLowerCase();
    if (pct <= sentLog.get(who, id)) return true;
    const ok = !!(await timed(() => P.reportAchievement({ achievementId: id, percent: pct }), WAIT_MS.send, null))?.ok;
    if (ok) sentLog.set(who, id, pct);
    return ok;
  }
  // skicka kön i ordning; stannar vid första felet (nätet borta) och försöker nästa gång
  async flush() {
    const P = bridge();
    if (this.flushing || !P || !this.signedIn) return;
    this.flushing = true;
    try {
      for (const [id, v] of [...this.scores]) { this.scores.delete(id); if (!(await this.sendScore(P, id, v))) { this.keepScore(id, v); break; } }
      for (const [id, pct] of [...this.badges]) { this.badges.delete(id); if (!(await this.sendBadge(P, id, pct))) { this.keepBadge(id, pct); break; } }
    } finally { this.flushing = false; }
  }
}
const kullen = new Kullen();
const boardId = (b) => (typeof b === 'string' ? GC.lb[b] || b : '');
const badgeId = (a) => (typeof a === 'string' ? GC.ach[a] || a : '');

export function gcState() { return { available: !!bridge(), authenticated: kullen.signedIn, name: kullen.player }; }
export function gcLogin() {
  const P = bridge();
  if (!P?.login) return Promise.resolve({ available: false, authenticated: false });
  if (P.addListener && !kullen.listening) {
    kullen.listening = true;
    try { Promise.resolve(P.addListener('authChanged', (s) => kullen.onState(s))).catch(() => {}); } catch { /* ingen lyssnare */ }
  }
  kullen.pendingLogin ||= timed(() => P.login(), WAIT_MS.login, null).then((s) => {
    if (s) { kullen.onState(s); return s; }
    kullen.pendingLogin = null;   // tiden gick ut: nytt försök nästa gång
    return { available: true, authenticated: false, error: 'timeout' };
  });
  return kullen.pendingLogin;
}
export async function gcScore(board, value) {
  try {
    const P = bridge(), id = boardId(board), v = Math.round(Number(value));
    if (!P?.submitScore || !id || !Number.isFinite(v) || v < 0) return false;
    if (kullen.signedIn && (await kullen.sendScore(P, id, v))) return true;
    kullen.keepScore(id, v);
    return false;
  } catch { return false; }
}
export async function gcAchieve(ach, percent = 100) {
  try {
    const P = bridge(), id = badgeId(ach), pct = Math.min(100, Math.max(0, Number(percent)));
    if (!P?.reportAchievement || !id || !Number.isFinite(pct)) return false;
    if (kullen.signedIn && (await kullen.sendBadge(P, id, pct))) return true;
    kullen.keepBadge(id, pct);
    return false;
  } catch { return false; }
}
export async function gcShow(kind = 'dashboard') {
  try {
    const P = bridge();
    if (!P?.show) return false;
    if (!kullen.signedIn) await timed(() => gcLogin(), 2500, null);   // Apples inloggningsruta om spelaren inte är inne
    const what = ['dashboard', 'leaderboards', 'achievements'].includes(kind) ? { kind } : { kind: 'leaderboards', leaderboardId: boardId(kind) };
    return !!(await timed(() => P.show(what), WAIT_MS.show, null))?.shown;
  } catch { return false; }
}
export const startGC = () => { try { gcLogin().catch(() => {}); } catch { /* ingen Game Center */ } };
export const gcReady = () => kullen.signedIn;
