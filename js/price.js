// v122: 即時價格（BTC、ETH，USDT 計價）— public, keyless market-data endpoints only. Pure helpers + one fetch loop.
// Nothing the user typed is ever sent: requests carry only the fixed coin symbols. No keys, no account, no cookies
// (credentials: 'omit'). The recommendation itself never uses this price; it is based on the 08:00 Taipei close.
// Sources, first that answers wins (all verified CORS-enabled from a browser page, 2026-12-05):
//   1. Binance 公開行情 data-api.binance.vision /api/v3/ticker/price (one call, both coins, USDT)
//   2. Binance api.binance.com /api/v3/ticker/price (same data; some networks block one of the two hosts)
//   3. OKX /api/v5/market/ticker?instId=BTC-USDT / ETH-USDT
//   4. Coinbase /products/{BTC,ETH}-USD/ticker (USD, labelled 「美元報價」)
//   5. CoinGecko /simple/price?vs_currencies=usd (USD aggregate, labelled)
export const KEY = 'cs-v122-px';            // last good price, kept on this phone only (shown instantly on the next open)
export const REFRESH_MS = 20000;            // refresh every 20 s while the app is on screen
export const STALE_MS = 90000;              // older than 90 s = 「可能不是最新」
export const TIMEOUT_MS = 6000;
export const COINS = ['BTC', 'ETH'];
const num = x => { const v = typeof x === 'string' ? Number(x) : x; return typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : null; };
const both = (b, e) => (b && e ? { BTC: b, ETH: e } : null);

export function parseBinance(j) {
  if (!Array.isArray(j)) return null;
  const m = Object.fromEntries(j.filter(r => r && typeof r.symbol === 'string').map(r => [r.symbol, num(r.price)]));
  return both(m.BTCUSDT, m.ETHUSDT);
}
/** OKX /market/ticker?instId=… (one coin per call). */
export function parseOkxOne(j, inst) {
  if (!j || String(j.code) !== '0' || !Array.isArray(j.data)) return null;
  const r = j.data.find(x => x?.instId === inst); return r ? num(r.last) : null;
}
export const parseCoinbaseOne = j => num(j?.price);
export function parseGecko(j) { return both(num(j?.bitcoin?.usd), num(j?.ethereum?.usd)); }

const SYM = encodeURIComponent('["BTCUSDT","ETHUSDT"]');
export const SOURCES = [
  { name: 'Binance', quote: 'USDT', urls: [`https://data-api.binance.vision/api/v3/ticker/price?symbols=${SYM}`], parse: ([j]) => parseBinance(j), ticker: 'Binance 現貨' },
  { name: 'Binance', quote: 'USDT', urls: [`https://api.binance.com/api/v3/ticker/price?symbols=${SYM}`], parse: ([j]) => parseBinance(j), ticker: 'Binance 現貨' },
  { name: 'OKX', quote: 'USDT', urls: ['https://www.okx.com/api/v5/market/ticker?instId=BTC-USDT', 'https://www.okx.com/api/v5/market/ticker?instId=ETH-USDT'], parse: ([b, e]) => both(parseOkxOne(b, 'BTC-USDT'), parseOkxOne(e, 'ETH-USDT')), ticker: 'OKX' },
  { name: 'Coinbase', quote: 'USD', urls: ['https://api.exchange.coinbase.com/products/BTC-USD/ticker', 'https://api.exchange.coinbase.com/products/ETH-USD/ticker'], parse: ([b, e]) => both(parseCoinbaseOne(b), parseCoinbaseOne(e)), ticker: 'Coinbase' },
  { name: 'CoinGecko', quote: 'USD', urls: ['https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum&vs_currencies=usd'], parse: ([j]) => parseGecko(j), ticker: null },
];

/** Reject a price that is wildly off the model's last close (bad tick / wrong field): more than 50% away. */
export function sane(prices, ref) {
  if (!prices) return false;
  return COINS.every(c => { const p = prices[c], r = num(ref?.[c]); return num(p) && (!r || (p / r > 0.5 && p / r < 1.5)); });
}

async function getJ(url, fetchImpl, timeoutMs) {
  const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const t = ctl ? setTimeout(() => ctl.abort(), timeoutMs) : null;
  try {
    const r = await fetchImpl(url, { cache: 'no-store', credentials: 'omit', signal: ctl?.signal });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return await r.json();
  } finally { if (t) clearTimeout(t); }
}

/** Try each source in order. → { status:'ok', source, quote, ticker, prices:{BTC,ETH}, at, errors } | { status:'error', errors, at } */
export async function fetchLive({ fetchImpl = globalThis.fetch, ref = null, now = () => Date.now(), timeoutMs = TIMEOUT_MS, sources = SOURCES } = {}) {
  const errors = [];
  for (const s of sources) {
    try {
      const js = await Promise.all(s.urls.map(u => getJ(u, fetchImpl, timeoutMs)));
      const prices = s.parse(js);
      if (!prices) { errors.push(`${s.name}: 格式不對`); continue; }
      if (!sane(prices, ref)) { errors.push(`${s.name}: 價格異常`); continue; }
      return { status: 'ok', source: s.name, quote: s.quote, ticker: s.ticker, prices, at: now(), errors };
    } catch (e) { errors.push(`${s.name}: ${e?.name === 'AbortError' ? '逾時' : (e?.message || e)}`); }
  }
  return { status: 'error', errors, at: now() };
}

// v154: the 'saved' status (reopen; the fresh price comes about a second later) is a plain short line, not a warning box (the box made the strip 17 px taller, then it shrank)
/** What to show. last = last good quote (from this session or saved), lastTry = result of the latest attempt. */
export function state(last, lastTry, now) {
  if (!last?.prices) return lastTry?.status === 'error' ? 'fail' : 'loading';
  if (lastTry?.status === 'error' && (lastTry.at || 0) >= (last.at || 0)) return 'failed-old';
  if (last.saved) return 'saved';
  return now - last.at > STALE_MS ? 'stale' : 'ok';
}

export function load(ls) {
  try { const v = JSON.parse(ls.getItem(KEY) || 'null'); return v && sane(v.prices, null) && num(v.at) ? { ...v, saved: true } : null; } catch { return null; }
}
export function save(ls, q) {
  try { ls.setItem(KEY, JSON.stringify({ prices: q.prices, at: q.at, source: q.source, quote: q.quote })); } catch {}
}

/** Change vs the 08:00 Taipei close the model used. */
export const vsClose = (p, close) => (num(p) && num(close) ? p / close - 1 : null);

const hms = t => new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Taipei', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }).format(new Date(t));
const fmtP = (c, p) => p.toLocaleString('en-US', { maximumFractionDigits: c === 'BTC' ? 0 : 2, minimumFractionDigits: c === 'BTC' ? 0 : 2 });
const esc = s => String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);

const noteHtml = (closes, closeLabel) => `<p class="px-note small muted">漲跌是和${esc(closeLabel || '早上 8 點收盤')}比（${COINS.map(c => closes?.[c] ? `${c} ${fmtP(c, closes[c])}` : '').filter(Boolean).join('、')}）。</p>`;
/** The price strip HTML. closes = {BTC, ETH} 08:00 close (USD≈USDT), closeLabel e.g. 「12/5 早上 8 點收盤」. */
export function stripHtml({ last, lastTry, closes, closeLabel, now }) {
  const st = state(last, lastTry, now);
  const head = '<p class="px-head">現在價格<span class="px-ref">只供參考，建議看早上 8 點收盤</span></p>';
  // v154: the loading strip has the same rows and lines as the loaded one (price shown as —, no number), so the page below
  // does not jump ~120 px when the price arrives (measured on the live page, iPhone 390 px, first open: 57 → 175 px).
  const waitRows = COINS.map(c => `<div class="px-row px-wait" data-coin="${c}"><span class="px-coin">${c}</span><span class="px-val">—</span></div>`).join('');
  if (st === 'loading') return `<div class="px" id="px" data-px-state="loading">${head}${waitRows}
    <p class="px-status small muted">讀取即時價格中…</p>
    ${noteHtml(closes, closeLabel)}</div>`;
  if (st === 'fail') return `<div class="px" id="px" data-px-state="fail">${head}${waitRows}<p class="px-status small warn">抓不到即時價格（網路或交易所暫時沒回應），20 秒後再試。建議本身不受影響。</p>${noteHtml(closes, closeLabel)}</div>`;   // v154: same rows as loading (no shrink when the first try fails)
  const unit = last.quote === 'USDT' ? 'USDT' : '美元';
  const rows = COINS.map(c => {
    const p = last.prices[c], ch = vsClose(p, closes?.[c]);
    const cls = ch === null ? '' : ch > 0.0005 ? 'up' : ch < -0.0005 ? 'down' : 'flat';
    const arrow = ch === null ? '' : ch > 0.0005 ? '▲' : ch < -0.0005 ? '▼' : '＝';
    const chs = ch === null ? '' : `<span class="px-chg ${cls}">${arrow} ${(Math.abs(ch) * 100).toFixed(1)}%</span>`;
    return `<div class="px-row" data-coin="${c}"><span class="px-coin">${c}</span><span class="px-val">${fmtP(c, p)}</span><span class="px-unit">${unit}</span>${chs}</div>`;
  }).join('');
  const src = `${esc(last.source || '')}${last.quote === 'USDT' ? '' : '，美元報價'}`;
  const when = { ok: `更新於 ${hms(last.at)}（${src}）`, stale: `更新於 ${hms(last.at)}（${src}），可能不是最新`,
    saved: `上次 ${hms(last.at)}（${src}），更新中…`, 'failed-old': `更新失敗，顯示 ${hms(last.at)} 的價格（${src}）` }[st];
  return `<div class="px" id="px" data-px-state="${st}">${head}${rows}
    <p class="px-status small ${st === 'ok' || st === 'saved' ? 'muted' : 'warn'}">${when}</p>
    ${noteHtml(closes, closeLabel)}</div>`;
}

/** Refresh loop: every REFRESH_MS while visible, paused when hidden, immediate refresh when shown again. Returns stop(). */
export function startLoop({ tick, doc = globalThis.document, every = REFRESH_MS, setT = setTimeout, clearT = clearTimeout }) {
  let timer = null, stopped = false, busy = false;
  const run = async () => {
    timer = null; if (stopped || busy) return;
    if (doc && doc.visibilityState === 'hidden') return;
    busy = true; try { await tick(); } catch {} finally { busy = false; }
    if (!stopped && (!doc || doc.visibilityState !== 'hidden')) timer = setT(run, every);
  };
  const onVis = () => { if (stopped) return; if (doc.visibilityState === 'hidden') { if (timer) clearT(timer); timer = null; } else if (!timer && !busy) run(); };
  doc?.addEventListener?.('visibilitychange', onVis);
  run();
  return () => { stopped = true; if (timer) clearT(timer); doc?.removeEventListener?.('visibilitychange', onVis); };
}
