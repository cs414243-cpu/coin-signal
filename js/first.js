// v146: first screen without waiting for the app. This tiny file (+ binance.js, tradeband.js, trust.js, fresh.js = about 45 KB)
// draws the top of the homepage (今天：不用動 + one tile per coin) as soon as data/live.json and data/tradeband.json are in.
// Before v146 nothing could be drawn until all 90 app modules (about 1.1 MB) had downloaded and run, so on a slow first visit the
// top line came last. app.js later replaces this with the full page (same data, same wording, plus live price and the rest) and
// reuses the two downloads started here (globalThis.__csEarly) instead of fetching them again. Anything that goes wrong here
// is swallowed: the full page then draws exactly as before.
const IN_PAGE = typeof document !== 'undefined' && typeof fetch === 'function';   // false under node --test (draw() is unit-tested there)
const E = IN_PAGE ? (globalThis.__csEarly = {}) : {};
const get = u => IN_PAGE ? fetch(u, { cache: 'no-cache' }) : Promise.reject(new Error('not in a page'));
E.live = get('data/live.json'); E.tband = get('data/tradeband.json');
const liveMine = E.live.then(r => r.clone()), tbMine = E.tband.then(r => r.clone());   // clone now: app.js reads the originals later
for (const p of [E.live, E.tband, liveMine, tbMine]) p.catch(() => {});
const closeLabel = f => {
  const t = f?.asof ? Date.parse(f.asof + 'T00:00:00Z') + 86400000 : NaN;
  if (!Number.isFinite(t)) return '上次收盤';
  const x = new Date(t); return `${x.getUTCMonth() + 1}/${x.getUTCDate()} 早上 8 點收盤`;
};
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// same markup as nextmove.js heroBlock (tests/v146.test.mjs compares the two) — nextmove.js itself pulls in 3 more modules
export function trigBlock(lines) {
  const rows = ['BTC', 'ETH'].filter(c => typeof lines?.[c] === 'string' && lines[c]).map(c => `<p class="ht-row" data-trig="${c}"><span class="ht-coin">${c}</span>${esc(lines[c])}</p>`).join('');
  return rows ? `<div class="hero-trig" id="hero-trig-box"><p class="ht-h">什麼時候會變（只看早上 8 點收盤，盤中碰到不算）</p>${rows}</div>` : '';
}
// 「什麼時候會變」 line of the same forecast date that app.js saved on this phone (key cs-v124-trig); '' when none / not the same date
export function savedTrig(storage, asof) {
  try { const s = JSON.parse(storage.getItem('cs-v124-trig') || 'null'); return s?.asof && s.asof === asof && s.lines ? trigBlock(s.lines) : ''; } catch { return ''; }
}
// v153: placeholder while the day's 「什麼時候會變」 line is not known yet (new forecast date, phone's daily bars still loading).
// min-height = the real box's last height on this phone (localStorage 'cs-v153-trigh', saved by app.js), so the box does not
// push the page down ~170 px when the line arrives. Shows no number. Same markup as nextmove.js heroWait (tests/v153.test.mjs).
// First visit ever (no saved height on this phone yet): the placeholder used to be one short row (about 60 px) and the real
// box about 166 px, so the page still moved down about 100 px once. Now the placeholder holds the place of two rows the
// length of a usual line (HOLD_EM full-width characters each, hidden by CSS .ht-hold: nothing of it is shown or read
// aloud, and it holds no number). Being text, it wraps like the real line on any screen width and text size. With a saved height nothing changes.
// Same constants in nextmove.js heroWait (tests/trigwait_first.test.mjs compares the two).
export const HOLD = '\u53e3', HOLD_EM = 48;   // 口: a plain full-width character (1 em wide, can wrap after every one)
export function trigWait(h) {
  const mh = Number.isFinite(h) && h >= 40 && h <= 600 ? ` data-minh="${Math.round(h)}"` : '';   // CSP style-src 'self': no style="" in markup; applied by applyWait
  const hold = mh ? ['', ''] : [`<span class="ht-hold" aria-hidden="true">${HOLD.repeat(HOLD_EM - 10)}</span>`, `<p class="ht-row ht-hold" aria-hidden="true">${HOLD.repeat(HOLD_EM)}</p>`];
  return `<div class="hero-trig ht-wait" id="hero-trig-box" data-wait="1"${mh}><p class="ht-h">什麼時候會變（只看早上 8 點收盤，盤中碰到不算）</p><p class="ht-row ht-wait-row">正在用最新收盤計算…${hold[0]}</p>${hold[1]}</div>`;
}
export function applyWait(root) {   // set the placeholder's min-height from data-minh through the CSSOM (allowed by the page's CSP)
  try { const b = root?.querySelector?.('#hero-trig-box[data-minh]'); if (b) b.style.minHeight = b.dataset.minh + 'px'; } catch { /* optional */ }
}
export function savedH(storage) { try { return Number(storage.getItem('cs-v153-trigh')) || NaN; } catch { return NaN; } }
export async function draw(BN, TB, TR, PX, live, tband, doc = document, storage = localStorage, now = Date.now()) {
  const el = doc.getElementById('content');
  if (!el || doc.getElementById('today') || !live?.coins) return false;   // the full page is already there (reopen from the phone's copy)
  const any = live.coins.BTC || live.coins.ETH; if (!any) return false;
  const inp = BN.loadInputs(storage), tol = TB.tolOf(tband).tol;
  const plans = ['BTC', 'ETH'].filter(c => live.coins[c]).map(c => BN.plan({ coin: c, f: live.coins[c], budget: inp.budget[c], holdQty: inp.qty[c], tol, minUsdt: 30 }));
  let stale = false; try { stale = !!TR.staleness(any.asof, now).level; } catch { /* keep false */ }
  const recs = {}; for (const c of ['BTC', 'ETH']) { const f = live.coins[c]; if (f) recs[c] = `${f.action_zh} ${Math.round(f.exposure * 100)}%`; }
  const label = closeLabel(any);
  let px = ''; try { px = PX.stripHtml({ last: PX.load(storage), lastTry: null, closes: { BTC: live.coins.BTC?.price_usd ?? null, ETH: live.coins.ETH?.price_usd ?? null }, closeLabel: label, now }); } catch { px = ''; }
  el.innerHTML = `<section class="card hero lite" id="today">${BN.heroHtml({ plans, stale, recs, label })}<div id="px-wrap">${px}</div><div id="hero-trig">${stale ? '' : (savedTrig(storage, any.asof) || trigWait(savedH(storage)))}</div><p class="small muted lite-note">其他內容載入中…</p></section>`;
  applyWait(el);
  return true;
}
// The rest of the app (js/app.js + its ~85 modules, preloaded from <template id="later">) is started right after the two fetches above, so
// live.json / tradeband.json are first in line (measured: the top line still appears at the same time, the full page is not slower).
let appStarted = false;
export function loadApp(doc = document) {
  if (appStarted) return; appStarted = true;
  const t = doc.getElementById('later'); if (t?.content) doc.head.append(t.content.cloneNode(true));
  const s = doc.createElement('script'); s.type = 'module'; s.src = 'js/app.js'; doc.head.append(s);
}
if (IN_PAGE) { loadApp(); }   // queued AFTER the two fetches above, so live.json / tradeband.json are first in line
if (IN_PAGE) (async () => {
  try {
    const [BN, TB, TR, PX] = await Promise.all([import('./binance.js'), import('./tradeband.js'), import('./trust.js'), import('./price.js')]);
    const lr = await liveMine; if (!lr.ok) return;
    const live = await lr.json();
    let tband = null; try { const t = await tbMine; if (t.ok) tband = await t.json(); } catch { tband = null; }
    await draw(BN, TB, TR, PX, live, tband);
  } catch { /* the full page draws as before */ } finally { loadApp(); }   // (already started above; this is the belt-and-braces call)
})();
