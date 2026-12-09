// v35: 翻轉價會自己移動 — pure functions (no DOM, no network).
// The 「什麼時候會變」 price is recomputed every morning (the 50-/200-day averages roll forward), so a fixed price alert
// set today can be wrong a week later. Projection = "if every close stays at the last close" (flat closes), same formula
// as backtest/flip_drift.py; history from data/flipdrift.json (Binance closed daily bars, 2018→, OOS = 2023→).
// Not a signal, not a forecast of direction; the 08:20 daily forecast stays authoritative.
import { asofInline, WEEKLY_NOTE } from './fresh.js';   // v44
export const K = 7;                 // = backtest/flip_drift.py K
export const HOME_MIN = 0.02;       // show the short home clause only when the projected one-week move is >= 2% of price
const usd0 = x => Number.isFinite(x) ? x.toLocaleString('en-US', { maximumFractionDigits: x > 1000 ? 0 : 2 }) : '—';
const p1 = x => Number.isFinite(x) ? `${(x * 100).toFixed(1)}%` : '—';
const sgn = d => `${d >= 0 ? '+' : '−'}${p1(Math.abs(d))}`;
const pc0 = x => Number.isFinite(x) ? `${Math.round(x * 100)}%` : '—';
/** Taipei date (M/D) of the 08:00 close that the flip price after k more closes applies to (candle date + k + 1 closes at +k+2). */
export function closeMDk(date, k) { const d = new Date(date + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + k + 2); return `${d.getUTCMonth() + 1}/${d.getUTCDate()}`; }
/** Flip price of line L after k more closes that all equal the last close (k = 0 → today's flip price = flipLevels). */
export function flatFlip(closes, L, k) {
  const n = closes.length, w = L - 1; if (n < w || k < 0 || k > w) return NaN;
  let s = 0; for (let i = n - (w - k); i < n; i++) s += closes[i];
  return (s + k * closes[n - 1]) / w;
}
/** s: nextmove state (near.ma, near.price, date, trend, levels). → {ma, now, wk, wkMa, switched, switchK, move (vs price), from, to}
 * or null. v112: when BOTH lines are on the same side of the price (空手 = both above, 持有 = both below) the top card shows the
 * nearer one; after K flat closes the OTHER line can be the nearer one (e.g. BTC 12/3: 200-day 71,338 today, but the 50-day
 * falls ~600/day and is nearer from the 3rd close on). wk = the nearer of both projected lines (min when below both, max when
 * above both) — same definition as backtest/flip_drift.py proj_switch. Otherwise (between the lines) = v35 (today's line only). */
const LNAME = { 50: '近兩個月', 200: '近一年' };
export function drift(s, closes) {
  if (!s?.near || !closes || closes.length < 200 || !s.date) return null;
  const L = s.near.ma, now = flatFlip(closes, L, 0), c = closes[closes.length - 1];
  if (!Number.isFinite(now) || Math.abs(now / s.near.price - 1) > 1e-9) return null;   // must be the card's price
  const same = (s.trend === 0 || s.trend === 1) && Array.isArray(s.levels)
    ? s.levels.filter(l => l.above === s.near.above).map(l => l.ma) : [];
  const pickAt = k => {
    if (same.length < 2) return { ma: L, v: flatFlip(closes, L, k) };
    const xs = same.map(ma => ({ ma, v: flatFlip(closes, ma, k) }));
    return xs.reduce((a, b) => (s.trend === 0 ? b.v < a.v : b.v > a.v) ? b : a);
  };
  const w = pickAt(K); if (!Number.isFinite(w.v)) return null;
  let switchK = null; if (w.ma !== L) for (let k = 1; k <= K; k++) if (pickAt(k).ma !== L) { switchK = k; break; }
  return { ma: L, now, wk: w.v, wkMa: w.ma, switched: w.ma !== L, switchK, close: c, move: (w.v - now) / c, distWk: w.v / c - 1,
    from: closeMDk(s.date, 0), to: closeMDk(s.date, K), switchMD: switchK ? closeMDk(s.date, switchK) : null };
}
/** Short clause appended to the home 「什麼時候會變」 line, only when the projected move is material (|move| ≥ 2% of price).
 * v134: the % is now the change of the FLIP PRICE itself (wk / now − 1) — the same number 「看 X 的細節」 shows — plus where
 * that price sits vs the last close (distWk). Before v134 it printed move = (wk − now) / close (% of price), so BTC 12/9 read
 * 「往下移 10.2%」 here but 「−7.2%」 one paragraph below for the same 67,530 → 62,683 move. */
export const relNow = d => d && d.now ? d.wk / d.now - 1 : NaN;
export function homeClause(d) {
  if (!d || Math.abs(d.move) < HOME_MIN) return '';
  const r = relNow(d); if (!Number.isFinite(r)) return '';
  const sw = d.switched && LNAME[d.wkMa] ? `，改由${LNAME[d.wkMa]}的平均價決定` : '';
  const dist = Number.isFinite(d.distWk) ? `，離上次收盤 ${sgn(d.distWk)}` : '';
  return `這個價格每天會重算：收盤都不動的話，一週後約 ${usd0(d.wk)} 美元（比今天的翻轉價${r < 0 ? '低' : '高'} ${p1(Math.abs(r))}${dist}${sw}）。`;
}
/** One plain line inside 「看 X 的細節」. D = data/flipdrift.json (or null). */
export function detailLine(c, d, D) {
  if (!d) return '';
  const F = D?.pooled?.flips?.oos;
  const hist = F?.n ? `2023 年起兩個幣 ${F.n} 次趨勢翻轉，有 ${pc0(F.not_reached)} 是翻轉價移過來、收盤其實沒到一週前看到的價格；` : '';
  const sw = d.switched && LNAME[d.ma] && LNAME[d.wkMa]
    ? `今天最近的是${LNAME[d.ma]}的平均價，但${LNAME[d.wkMa]}的平均價移得比較快，大約從 ${d.switchMD} 收盤起換成它比較近（只要收盤過其中一條，建議就會變）。` : '';
  return `翻轉價每天早上重算，不是固定的：${c} 收盤如果每天都停在 ${usd0(d.close)} 美元，翻轉價會從 ${usd0(d.now)}（${d.from} 收盤用）慢慢變成約 ${usd0(d.wk)}（${d.to} 收盤用，${sgn(relNow(d))}）。${sw}${hist}設價格提醒的話，每天早上看一下新的翻轉價。`;
}
/** v112: 「會換一條線」 paragraph (D.pooled.switch, OOS). '' when the data file has no switch block. */
export function swPara(D) {
  const W = D?.pooled?.switch?.oos, I = D?.pooled?.switch?.is; if (!W?.n || !W.sw?.n) return '';
  return `<p class="small" id="fd-switch"><strong>會換一條線：</strong>空手（價格在兩條平均價下面）或持有（兩條上面）時，首頁寫的是比較近的那條；但兩條移動的速度不一樣，一週後可能換成另一條比較近。2023 年起這種日子（一週後狀態沒變）${W.n} 天裡有 ${pc0(W.switched)}（${W.k_switched} 天）一週內換了線；這些天只看今天那條去估，一般差 ${p1(W.sw.med_v35)}（10 次有 9 次在 ${p1(W.sw.p90_v35)} 以內），兩條都估、取比較近的那條一般差 ${p1(W.sw.med_v112)}（${p1(W.sw.p90_v112)}），${pc0(W.sw.v112_closer)} 的天比較準（2022 年以前：${pc0(I?.sw?.v112_closer)}，${I?.sw?.n} 天）。所以首頁的「一週後約」兩條都估（v112 起），換線時會寫「改由近兩個月／近一年的平均價決定」。</p>`;
}
/** Paragraph for the advanced 「這週可能要動手嗎」 card. */
export function advPara(D) {
  const F = D?.pooled?.flips, P = D?.pooled?.projection; if (!F?.oos?.n || !P?.oos?.n) return '';
  const o = F.oos, p = P.oos;
  return `<div id="fd-adv"><h3 class="sub">翻轉價會自己移動</h3>
    <p class="small">翻轉價是用最近 49／199 天的收盤算的，每天早上舊的一天移出、新的一天加入，所以就算價格不動，它也會變。2023 年起兩個幣 <strong>${o.n} 次</strong>趨勢翻轉中，<strong>${pc0(o.not_reached)}</strong>（${o.k_not} 次）的翻轉收盤其實沒到一週前看到的翻轉價——是翻轉價移過來；50 日線 ${pc0(o.l50?.not_reached)}（${o.l50?.n} 次）、200 日線 ${pc0(o.l200?.not_reached)}（${o.l200?.n} 次，200 日線移得慢）。2022 年以前：${pc0(F.is.not_reached)}（${F.is.n} 次）。</p>
    <p class="small">「收盤都不動」的估法：一週後的翻轉價一般差 ${p1(p.med_err_flat)}（10 次有 9 次在 ${p1(p.p90_err_flat)} 以內），當成固定不動則一般差 ${p1(p.med_err_naive)}（${p1(p.p90_err_naive)}）；${pc0(p.flat_closer)} 的日子比較準（${p.n} 天）。一週內翻轉價移動 2% 以上的日子占 ${pc0(p.drift_ge_2pct)}，這時首頁會多一句提醒。</p>${swPara(D)}
    <p class="small muted">算法：<code>backtest/flip_drift.py</code> → <code>data/flipdrift.json</code>（Binance 已收完日K，${asofInline(D.as_of)}，${WEEKLY_NOTE}；定義事先固定在程式說明）。只用當天以前的收盤；「一週前看到的」＝翻轉前第 7 根收盤後算的價格，且這 7 天內同一條線沒穿過。它只說翻轉價會怎麼移，不說價格會漲會跌；真的變了以 08:20 的每日預測為準。</p></div>`;
}
