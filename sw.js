// App-shell cache. Market API calls are never cached here (always live; app keeps its own last-good copy).
const VERSION = 'v156-2026-12-16';
const SHELL = ['./', './index.html', './css/style.css', './js/app.js', './js/first.js', './js/deepdrop.js', './js/rebound.js', './js/buyprice.js', './js/buysize.js', './js/longflat.js', './data/longflat.json', './js/relnight.js', './data/releasenight.json', './js/weeklycheck.js', './js/idlepool.js', './js/sizeup.js', './js/stockweek.js', './js/digest.js', './js/twcost.js', './js/twdview.js', './js/signals.js', './js/data.js', './js/decision.js', './js/events.js', './js/reliability.js', './js/flips.js', './js/outcomes.js', './js/trust.js', './js/fresh.js', './js/pup.js', './js/journal.js', './js/backup.js', './js/textsize.js', './js/intraday.js', './js/tested.js', './js/weekrisk.js', './js/tradeband.js', './js/robust.js', './js/guard.js', './js/overfit.js', './js/xsrc.js', './js/spells.js', './js/nextmove.js', './js/scorenoise.js', './js/paperlog.js', './js/preclose.js', './js/flipdrift.js', './js/trips.js', './js/underwater.js', './js/costsens.js', './js/ladder.js', './js/offline.js', './js/answers.js', './js/moveweeks.js', './js/dipbuy.js', './js/fullpath.js', './js/cashyield.js', './js/startany.js', './js/advgroups.js', './js/pupcal.js', './js/usdtpark.js', './js/review.js', './js/years.js', './js/blend.js', './js/splitexit.js', './js/coinsplit.js', './js/sameavg.js', './js/quitcost.js', './js/lateentry.js', './js/dipstop.js', './js/takeprofit.js', './js/breakeven.js', './js/rellag.js', './js/quickexit.js', './js/scoretalk.js', './js/bigclues.js', './js/execlag.js', './js/calendar.js', './js/bandregime.js', './js/closehour.js', './js/peers.js',
  './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png', './icons/apple-touch-icon.png', './data/backtest.json', './data/decision.json', './data/dca.json', './data/live.json', './data/deepdrop.json', './data/rebound.json', './data/buyprice.json', './data/buysize.json', './data/weeklycheck.json', './data/idlepool.json', './data/sizeup.json', './data/stockweek.json', './data/twdview.json', './data/events.json', './data/flips.json', './data/outcomes.json', './data/trust.json', './data/intraday.json', './data/tested_signals.json', './data/weekrisk.json', './data/tradeband.json', './data/xsrc.json', './data/spells.json', './data/nextmove.json', './data/scorenoise.json', './data/flipdrift.json', './data/trips.json', './data/underwater.json', './data/costsens.json', './data/ladder.json', './data/bandnoise.json', './data/moveweeks.json', './data/dipbuy.json', './data/fullpath.json', './data/cashyield.json', './data/startany.json', './data/pupcal.json', './data/usdtpark.json', './data/review.json', './data/years.json', './data/blend.json', './data/splitexit.json', './data/coinsplit.json', './data/sameavg.json', './data/quitcost.json', './data/lateentry.json', './data/dipstop.json', './data/takeprofit.json', './data/breakeven.json', './data/rellag.json', './data/quickexit.json', './data/bigclues.json', './data/execlag.json', './data/peers.json', './data/peervote.json', './data/premwait.json', './data/earlyentry.json', './js/earlyentry.js', './data/promopower.json', './js/promopower.js', './data/briernoise.json', './js/firstweek.js', './js/precursors.js', './data/precursors.json', './data/movewarn.json', './js/trackbrief.js', './js/health.js', './data/health.json', './js/taxdrag.js', './js/limitorder.js', './data/taxdrag.json', './data/limitorder.json', './js/custody.js', './js/etfroute.js', './js/fundtiming.js', './js/prepalert.js', './data/etfroute.json', './data/fundtiming.json', './data/prepalert.json', './js/eventwait.js', './js/binance.js', './js/price.js', './ledger/forecasts.jsonl', './ledger/scores.jsonl', './ledger/paper.jsonl', './ledger/events.jsonl', './data/eventwait.json'];
// Incremental upgrade: a new version used to download all ~170 files again. When this phone already holds an older version's cache,
// install now downloads assets.json (program file -> sha256, written by tools/build_manifest.mjs for this exact VERSION) and then
//   - program files (js/, css/, icons/, index.html, manifest): the phone's old copy is reused when its bytes hash to the listed
//     value; otherwise the file is downloaded, and what arrives must hash to the listed value;
//   - data/ and ledger/ files: asked with If-None-Match (or If-Modified-Since); a 304 keeps the phone's copy, with its date refreshed.
// Anything unexpected (first install, no list, a list for another VERSION, bytes that do not match the list, no crypto.subtle,
// a failed request) falls back to fullInstall = the behaviour before this change. Nothing is written to the new cache until every
// file is in hand, so an abandoned incremental attempt cannot mix with the full download.
const ASSETS = './assets.json';
const isDataPath = u => /^\.\/(data|ledger)\//.test(u);
const sha256 = async r => [...new Uint8Array(await crypto.subtle.digest('SHA-256', await r.arrayBuffer()))].map(b => b.toString(16).padStart(2, '0')).join('');
const fullInstall = c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })));
async function incrementalInstall(c) {
  const olds = await Promise.all((await caches.keys()).filter(k => k !== VERSION).map(k => caches.open(k)));
  if (!olds.length) throw new Error('first install');
  const oldCopy = async u => { for (const o of olds) { const r = await o.match(u, { ignoreSearch: true }); if (r) return r; } return null; };
  const fresh = async u => { const r = await fetch(new Request(u, { cache: 'reload' })); if (!r.ok) throw new Error(u + ' ' + r.status); return r; };
  const list = await (await fresh(ASSETS)).json();
  if (!list || list.version !== VERSION || !list.files) throw new Error('asset list is not for ' + VERSION);
  const got = await Promise.all(SHELL.map(async u => {
    const have = await oldCopy(u);
    if (isDataPath(u)) {
      const et = have && have.headers.get('etag'), lm = have && have.headers.get('last-modified');
      if (!et && !lm) return [u, await fresh(u)];
      const r = await fetch(u, { cache: 'no-store', headers: et ? { 'If-None-Match': et } : { 'If-Modified-Since': lm } });
      if (r.status === 304) { const d = r.headers.get('date'); return [u, d ? marked(have, 'date', d) : have]; }
      if (!r.ok) throw new Error(u + ' ' + r.status);
      return [u, r];
    }
    const want = list.files[u === './' ? 'index.html' : u.slice(2)];
    if (have && want && await sha256(have.clone()) === want) return [u, have];
    const r = await fresh(u);
    if (want && await sha256(r.clone()) !== want) throw new Error(u + ' on the server is not the listed version');
    return [u, r];
  }));
  await Promise.all(got.map(([u, r]) => c.put(u, r)));
}
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => incrementalInstall(c).catch(() => fullInstall(c))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// v122: answer from the phone's copy first (stale-while-revalidate), refresh it in the background. Before v122 every file
// (about 170 per open) waited for the network first, so each open cost a round trip per file and up to 4 s on a bad
// connection. Now the page draws from the saved copy at once; when the background download finds a file has changed
// (ETag / Last-Modified / length differ) the SW tells the page (message 'data-updated') and the page redraws once.
// A new app version still arrives the usual way: a changed sw.js installs a fresh cache and the page reloads.
// ↻ (and coming back online) asks for network-first for the next few seconds (message 'fresh').
let freshUntil = 0;
const clientsMsg = msg => self.clients.matchAll({ type: 'window' }).then(cs => cs.forEach(c => c.postMessage(msg))).catch(() => {});
self.addEventListener('message', e => { if (e.data?.type === 'fresh') freshUntil = Date.now() + (+e.data.ms || 8000); });
const sig = r => r ? [r.headers.get('etag'), r.headers.get('last-modified'), r.headers.get('content-length')].join('|') : '';
const marked = (hit, name, val) => { const h = new Headers(hit.headers); h.set(name, val); return new Response(hit.body, { status: hit.status, statusText: hit.statusText, headers: h }); };
const isProgramFile = p => /\/(js|css|icons)\/[^/]+$/.test(p) || /\/(index\.html|manifest\.webmanifest)$/.test(p) || p.endsWith('/');
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (url.origin !== location.origin || e.request.method !== 'GET') return; // live APIs: network only, never cached
  if (url.pathname.endsWith('/sw.js')) return;
  e.respondWith(caches.open(VERSION).then(async c => {
    const hit = await c.match(e.request, { ignoreSearch: true });
    // v146: the program files (js/, css/, icons/, index.html, manifest) only change together with a new app version, and a new
    // version arrives as a new SW cache (sw.js changes → install → fresh copies). So they are answered from the saved copy with NO
    // background re-check (before: ~100 extra requests on every open). data/ and ledger/ change every day and keep the re-check.
    if (hit && Date.now() >= freshUntil && isProgramFile(url.pathname)) return marked(hit, 'x-from-cache', '1');
    const net = fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; });
    if (hit && Date.now() >= freshUntil) {
      e.waitUntil(net.then(r => {
        if (r.ok && sig(r) !== sig(hit)) clientsMsg({ type: 'data-updated', path: url.pathname });
      }).catch(() => { clientsMsg({ type: 'net-fail', path: url.pathname, date: hit.headers.get('date') }); }));
      return marked(hit, 'x-from-cache', '1');
    }
    net.catch(() => {});
    // no saved copy yet, or ↻ was pressed: network first, saved copy if the network is down or slower than 4 s
    const timeout = new Promise(res => setTimeout(res, 4000));
    try { const r = await Promise.race([net, timeout]); if (r) return r; } catch {}
    if (!hit) return net;
    // v41: mark answers from the saved copy so the page can say 「這是手機存的資料」 (the copy keeps the server's `date` header)
    const h = new Headers(hit.headers); h.set('x-saved-copy', '1');
    return new Response(hit.body, { status: hit.status, statusText: hit.statusText, headers: h });
  }));
});
