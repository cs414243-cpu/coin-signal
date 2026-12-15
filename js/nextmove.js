// v27: 這週可能要動手嗎 — pure functions (no DOM, no network).
// Base rates from backtest/next_move.py → data/nextmove.json: how often the champion trend_vt@1's trend state changed
// within the next 1 / 7 daily closes, by today's distance to the nearest flip price measured in weeks of typical move.
// Today's state is recomputed from the phone's CLOSED daily bars with the same formulas (reliability.flipLevels, vol30 as
// signals.series). Not a signal, not a forecast of direction; the 08:20 daily forecast stays authoritative.
import { closeMDText } from './fresh.js';
import { flipLevels, flipAction } from './reliability.js';
import { ruleAfter, pastLine } from './flips.js';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ntd = x => Number.isFinite(x) ? `NT$${Math.round(x).toLocaleString('en-US')}` : '—';
const usd = x => Number.isFinite(x) ? `${x.toLocaleString('en-US', { maximumFractionDigits: x > 1000 ? 0 : 2 })} 美元` : '—';
// v137: 「約 不到 1%」 → 「不到 1%」
const approx = x => { const t = pc0(x); return t.startsWith('不到') ? t : `約 ${t}`; };
const pc0 = x => x === null || x === undefined || !Number.isFinite(x) ? '—' : x > 0 && x < 0.005 ? '不到 1%' : `${Math.round(x * 100)}%`;
const p1 = x => Number.isFinite(x) ? `${(x * 100).toFixed(1)}%` : '—';
export const closeMD = s => { const d = new Date(s + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + 1); return `${d.getUTCMonth() + 1}/${d.getUTCDate()}`; };

export const EDGES = [0, 0.5, 1, 2, Infinity];          // same as backtest/next_move.py (fixed)
export const LABELS = ['lt05', '05to1', '1to2', 'ge2'];
export const BUCKET_ZH = { lt05: '不到半週的典型波動', '05to1': '半週到 1 週', '1to2': '1–2 週', ge2: '2 週以上' };
export const MIN_N = 100;                                // fewer samples than this → use both coins pooled
export const H = 7;
export function bucketOf(z) {
  if (!Number.isFinite(z) || z < 0) return null;
  for (let i = 0; i < LABELS.length; i++) if (z >= EDGES[i] && z < EDGES[i + 1]) return LABELS[i];
  return null;
}
/** Annualised 30-day volatility of log returns on the last 31 closes (ddof 1, √365) — same as signals.series / flip_stats. */
export function vol30(closes) {
  const n = closes.length; if (n < 31) return NaN;
  const lr = []; for (let i = n - 30; i < n; i++) lr.push(Math.log(closes[i] / closes[i - 1]));
  const m = lr.reduce((a, b) => a + b, 0) / lr.length;
  return Math.sqrt(lr.reduce((a, b) => a + (b - m) ** 2, 0) / (lr.length - 1)) * Math.sqrt(365);
}
export const vtScale = v => Number.isFinite(v) && v ? Math.min(1, 0.30 / v) : 0;
/** Today's state from closed closes (ascending). date = UTC candle date of the last close. */
export function stateFrom(closes, date = null) {
  const F = flipLevels(closes); if (!F) return null;
  const v = vol30(closes), wk = v / Math.sqrt(365) * Math.sqrt(H);
  // v40: nextExpo = the frozen rule with the next close just past this line (flips.ruleAfter) = the v39 price ladder's flip
  // row. v31–v39 used next × min(1, 0.30 ÷ TODAY's vol) (kept as nextEst), which overstated it after a big crossing day.
  const lv = F.levels.map(l => { const r = ruleAfter(closes, pastLine(l.price, l.above)), est = l.next * vtScale(v);
    return { ma: l.ma, price: l.price, dist: l.dist, above: l.above, next: r ? r.trend3 : l.next, nextExpo: r ? r.exposure : est, nextEst: est, exact: !!r }; });
  const near = lv.reduce((a, b) => Math.abs(Math.log(1 + b.dist)) < Math.abs(Math.log(1 + a.dist)) ? b : a);
  const z = Math.abs(Math.log(1 + near.dist)) / wk;
  return { date, close: F.close, trend: F.trend, vol30: v, exposure: F.trend * vtScale(v), z, bucket: bucketOf(z), levels: lv, near, src: 'phone', exact: near.exact };
}
/** Same shape from the weekly file (used only when the phone has no bars and the file is for the forecast's date). */
export function fileState(N, coin) {
  const c = N?.coins?.[coin]?.current; if (!c) return null;
  const lv = c.levels.map(l => ({ ma: l.ma, price: l.price, dist: l.dist, above: l.above, next: l.next_trend, nextExpo: l.next_exposure }));
  const near = lv.find(l => l.ma === c.nearest_ma) || lv[0];
  return { date: c.date, close: c.close, trend: c.trend3, vol30: c.vol30, exposure: c.exposure, z: c.z, bucket: c.bucket, levels: lv, near, src: 'file', exact: false };   // weekly file = today's-vol estimate
}
/** closes/date from the phone if available; else the file when it matches the forecast's candle date (asof); else undefined. */
export function pickState(N, coin, closes, date, asof) {
  if (closes && closes.length >= 200) { const s = stateFrom(closes, date); if (s) return s; }
  const f = fileState(N, coin);
  return f && (!asof || f.date === asof) ? f : undefined;
}
/** Historical rate for a bucket: this coin from 2023 (oos) when it has >= MIN_N days, else both coins pooled (oos). */
export function rateFor(N, coin, bucket) {
  const own = N?.coins?.[coin]?.stats?.oos?.buckets?.[bucket];
  if (own && own.n >= MIN_N) return { ...own, who: coin, per: 'oos' };
  const po = N?.pooled?.stats?.oos?.buckets?.[bucket];
  return po ? { ...po, who: 'pooled', per: 'oos' } : null;
}
const usd0 = x => Number.isFinite(x) ? x.toLocaleString('en-US', { maximumFractionDigits: x > 1000 ? 0 : 2 }) : '—';
const sgn = d => `${d > 0 ? '+' : '−'}${p1(Math.abs(d))}`;
export const actionAfter = s => flipAction(s.trend, s.near.next);
/** One short sentence for the top card. st: {BTC: state|null|undefined, ETH: …}; plan: {BTC: text|'' , …} (optional).
 *  Prices are the flip price for the next 08:00 close; % is vs the last 08:00 close (the base rates are close-to-close). */
export function homeSentence(N, st, plan = {}) {
  if (!N?.coins) return '';
  const parts = [];
  for (const c of ['BTC', 'ETH']) {
    const s = st?.[c]; if (!s || !s.bucket) continue;
    const r = rateFor(N, c, s.bucket); if (!r || r.p7 === null) continue;
    const first = !parts.length, hl = s.near.above ? '低於' : '高於';   // v40: side that flips the line (not the sign of dist)
    parts.push(first
      ? `${c} 收盤${hl} ${usd0(s.near.price)} 美元（比上次收盤${sgn(s.near.dist)}）就會轉為${actionAfter(s)}，過去類似距離 7 天內發生${approx(r.p7)}${plan[c] ? `（${plan[c]}）` : ''}`
      : `${c} ${hl} ${usd0(s.near.price)} 美元（${sgn(s.near.dist)}）轉為${actionAfter(s)}，${approx(r.p7)}${plan[c] ? `（${plan[c]}）` : ''}`);
  }
  if (!parts.length) return '';
  return `這週會不會要動手：${parts.join('；')}。這是過去紀錄、不是預測，細節在進階「這週可能要動手嗎」。`;
}
/** v29: one visible plain line per coin on the top card — the nearest flip price for the next 08:00 close and what the
 *  suggestion becomes. s: state from pickState (null/undefined → ''). Same numbers as homeSentence (which moved under 細節). */
export function triggerLine(c, s) {
  if (!s || !s.near || !Number.isFinite(s.near.price) || !Number.isFinite(s.near.dist)) return '';
  const hl = s.near.above ? '低於' : '高於';   // v40: side that flips the line (not the sign of dist)
  const sh = shareAfter(s);
  return `什麼時候會變：${c} 早上 8 點收盤${hl} ${usd0(s.near.price)} 美元（比上次收盤${sgn(s.near.dist)}），建議就會轉為${actionAfter(s)}${sh ? `（${sh}）` : ''}；盤中碰到不算。`;
}
/** v124: homepage hero, right under 現在價格 — the same flip price as triggerLine (coin name added by heroBlock) plus the
 *  historical 7-day rate for today's distance (data/nextmove.json, 2023+ out-of-sample buckets; its Brier skill vs the plain
 *  base rate is N.coins[c].check). No share (v106: far from the line the real share on flip day differs). */
export function heroLine(N, c, s) {
  if (!s || !s.near || !Number.isFinite(s.near.price) || !Number.isFinite(s.near.dist)) return '';
  const up = !s.near.above, d = p1(Math.abs(s.near.dist));   // below the line now → needs a close above it (and vice versa)
  const r = s.bucket ? rateFor(N, c, s.bucket) : null;
  const pr = r && Number.isFinite(r.p7) ? pc0(r.p7) : '', rate = pr ? `；過去${r.who === 'pooled' ? '兩個幣' : ''}差這麼多時，7 天內變的${pr.startsWith('不到') ? '' : '約 '}${pr}` : '';
  return `收盤${up ? '站上' : '跌破'} ${usd0(s.near.price)} 美元（比上次收盤${up ? '要再漲' : '再跌'} ${d}）就轉為${actionAfter(s)}${rate}。`;
}
/** lines = { BTC: heroLine(…), ETH: … } → small block (empty string when no line). */
export function heroBlock(lines) {
  const rows = ['BTC', 'ETH'].filter(c => lines?.[c]).map(c => `<p class="ht-row" data-trig="${c}"><span class="ht-coin">${c}</span>${esc(lines[c])}</p>`).join('');
  return rows ? `<div class="hero-trig" id="hero-trig-box"><p class="ht-h">什麼時候會變（只看早上 8 點收盤，盤中碰到不算）</p>${rows}</div>` : '';
}
// v153: placeholder while the day's 「什麼時候會變」 line is not known yet (new forecast date, phone's daily bars still loading).
// min-height = the real box's last height on this phone (localStorage 'cs-v153-trigh', saved by app.js), so the box does not
// push the page down ~170 px when the line arrives. Shows no number. Same markup in first.js trigWait (tests/v153.test.mjs).
export const TRIG_H_KEY = 'cs-v153-trigh';
// First visit ever (no saved height on this phone yet): the placeholder used to be one short row (about 60 px) and the real
// box about 166 px, so the page still moved down about 100 px once. Now the placeholder holds the place of two rows the
// length of a usual line (HOLD_EM full-width characters each, hidden by CSS .ht-hold: nothing of it is shown or read
// aloud, and it holds no number). Being text, it wraps like the real line on any screen width and text size. With a saved height nothing changes.
// Same constants in first.js trigWait (tests/trigwait_first.test.mjs compares the two).
export const HOLD = '\u53e3', HOLD_EM = 48;   // 口: a plain full-width character (1 em wide, can wrap after every one)
export function heroWait(h) {
  const mh = Number.isFinite(h) && h >= 40 && h <= 600 ? ` data-minh="${Math.round(h)}"` : '';   // CSP style-src 'self': no style="" in markup; applied by applyWait
  const hold = mh ? ['', ''] : [`<span class="ht-hold" aria-hidden="true">${HOLD.repeat(HOLD_EM - 10)}</span>`, `<p class="ht-row ht-hold" aria-hidden="true">${HOLD.repeat(HOLD_EM)}</p>`];
  return `<div class="hero-trig ht-wait" id="hero-trig-box" data-wait="1"${mh}><p class="ht-h">什麼時候會變（只看早上 8 點收盤，盤中碰到不算）</p><p class="ht-row ht-wait-row">正在用最新收盤計算…${hold[0]}</p>${hold[1]}</div>`;
}
export function applyWait(root) {   // set the placeholder's min-height from data-minh through the CSSOM (allowed by the page's CSP)
  try { const b = root?.querySelector?.('#hero-trig-box[data-minh]'); if (b) b.style.minHeight = b.dataset.minh + 'px'; } catch { /* optional */ }
}
/** v31: how much the suggestion becomes after the flip, in the same words as the top card's 「建議：」 line.
 *  v40: nextExpo = frozen rule with the next close just past the line (flips.ruleAfter) = the v39 ladder's flip row;
 *  backtest/flip_share_exact.py: within 5 points of the real share on 97% of 431 one-step flips (old today's-vol estimate
 *  93%, flip_size_check.py); a close far past the line still raises vol and lowers it. Weekly-file states → ''. */
export function shareAfter(s) {
  const e = s?.near?.nextExpo;
  if (!Number.isFinite(e) || s.exact === false) return '';   // v40: only the exact rule number (phone bars), never the weekly-file estimate
  if (e < 0.005) return '先不要放';
  const pct = Math.round(e * 100);
  return s.near.next < s.trend ? `降到約 ${pct}%` : `放約 ${pct}%`;
}
/** Short plan text for the home sentence from TB.act-like object {kind, amt}. */
export function planShort(a) {
  if (!a) return '';
  if (a.kind === 'buy') return `到時照你的部位約買 ${ntd(a.amt)}`;
  if (a.kind === 'sell') return `到時約賣 ${ntd(a.amt)}`;
  if (a.kind === 'sellall') return `到時全部賣出約 ${ntd(a.amt)}`;
  if (a.kind === 'wait' || a.kind === 'same') return '到時和建議差不多，可以先不動';
  return '';
}

// ---------- advanced card ----------
function rateCells(b) { return b?.n ? `<td>${pc0(b.p1)}</td><td><strong>${pc0(b.p7)}</strong><div class="muted small">${b.k7}／${b.n} 天</div></td>` : '<td>—</td><td>—</td>'; }
function coinBlock(N, c, s, P, twd) {
  const C = N.coins[c];
  let now;
  if (s === undefined) now = '<p class="small muted">手機還沒抓到最新日K，等一下再看。</p>';
  else if (!s) now = '<p class="small">資料不足，算不出來。</p>';
  else {
    const r = rateFor(N, c, s.bucket), act = actionAfter(s);
    const lv = s.levels.map(l => `${l.ma} 日線 ${usd(l.price)}${twd ? `（約 ${ntd(twd(l.price))}）` : ''}，${l.dist > 0 ? '要漲' : '要跌'} ${p1(Math.abs(l.dist))}`).join('；');
    now = `<p class="nm-now">依 ${closeMD(s.date)} 早上 8 點收盤 ${usd(s.close)}：最近的翻轉價是 <strong>${s.near.ma} 日線 ${usd(s.near.price)}</strong>${twd ? `（在 MAX 約 ${ntd(twd(s.near.price))}）` : ''}，收盤${s.near.above ? '低於' : '高於'}它，建議會從${s.trend === 0 ? '空手' : s.trend === 1 ? '持有' : '減碼'}轉為<strong>${act}</strong>（建議比例約 ${pc0(s.near.nextExpo)}）。距離 ${p1(Math.abs(s.near.dist))}＝${s.z.toFixed(2)} 週的典型波動（${BUCKET_ZH[s.bucket]}）。</p>
      <p class="small">過去${r?.who === 'pooled' ? '（兩個幣合計）' : ''}距離差不多時（2023 年起 ${r?.n ?? '—'} 天）：<strong>隔天早上就變 ${pc0(r?.p1)}</strong>、<strong>7 天內變 ${pc0(r?.p7)}</strong>。兩條線：${lv}。</p>
      ${P ? `<p class="nm-plan">${P}</p>` : '<p class="small muted">想看到時要買賣多少錢：在「我的部位」填總資產和持有數量。</p>'}
      ${s.src === 'file' ? `<p class="small muted">（用每週預先算好的資料，最新 ${closeMDText(C.last_bar)}）</p>` : ''}`;
  }
  const S = C.stats, row = (lab, k) => `<tr><th>${lab}</th>${rateCells(S.is.buckets[k])}${rateCells(S.oos.buckets[k])}</tr>`;
  return `<h3 class="sub">${c}</h3>${now}
    <div class="scroll"><table class="bt"><thead><tr><th>離翻轉價</th><th>隔天變<div class="muted small">～2022</div></th><th>7 天內變<div class="muted small">～2022</div></th><th>隔天變<div class="muted small">2023～</div></th><th>7 天內變<div class="muted small">2023～</div></th></tr></thead><tbody>
    ${LABELS.map(k => row(BUCKET_ZH[k], k)).join('')}
    <tr class="muted"><th>不分距離</th><td>${pc0(S.is.p1)}</td><td>${pc0(S.is.p7)}</td><td>${pc0(S.oos.p1)}</td><td>${pc0(S.oos.p7)}</td></tr></tbody></table></div>`;
}
/** st: {BTC, ETH} states; plans: {BTC: html|'' } ; twd: price → NT$ (or null). */
export function nextMoveCard(N, st, plans = {}, twd = null) {
  if (!N?.coins) return '';
  const k = N.pooled.check.p7, k1 = N.pooled.check.p1, PB = N.pooled.stats.oos.buckets;
  return `<section class="card" id="nextmove"><h2>這週可能要動手嗎</h2>
    <p id="nm-line">建議只在收盤穿過 50 日或 200 日均線時才會大改（空手⇄減碼⇄持有）。離那個價格越近，越可能這幾天就要動手；這張卡把「離多近」換成過去實際發生的比例，並先算好到時要做什麼。</p>
    ${['BTC', 'ETH'].filter(c => N.coins[c]).map(c => coinBlock(N, c, st?.[c], plans[c], twd)).join('')}
    <p class="small"><strong>重點</strong>：距離不到半週的典型波動時，2023 年起 7 天內建議改變 ${pc0(PB.lt05.p7)}（兩個幣合計）；超過 2 週的典型波動時幾乎不會（${pc0(PB.ge2.p7)}）。用 2022 年以前的比例去猜 2023 年起，7 天內會不會變的準確度（Brier）比只用平均比例好 ${pc0(k.skill)}（${k.brier_bucket} vs ${k.brier_base}，${k.n} 天），隔天會不會變好 ${pc0(k1.skill)}，所以這些比例在樣本外也站得住。<strong>它只說「會不會要動手」，不說會漲還是會跌</strong>；建議變了之後也常在兩週內又變回來（見「建議變化」）。真的變了以 08:20 的每日預測為準，盤中碰到不算。</p>
    <p class="small muted">算法：<code>backtest/next_move.py</code> → <code>data/nextmove.json</code>（${esc(N.source)}；${esc(N.model)}）。每天只用當天以前的收盤：翻轉價＝讓下一根收盤剛好等於含它的均線的價格（50 日＝最近 49 根平均、200 日＝最近 199 根平均）；${esc(N.z_def)}；距離分 4 組（事先固定）。「變」＝之後 1／7 根收盤中，趨勢狀態和今天不同。2023 年以前是選規則時看過的時期，之後才算樣本外；相鄰日子的 7 天會重疊，天數不是獨立樣本。翻轉後的建議比例（v40 起）用同一套規則，把「下一根收盤剛好過翻轉價」接上去算（那一天讓 30 日波動變大也算進去），和「看細節」價格對照表的翻轉價那一列是同一個數字：2018 年起 431 次翻轉（資料到 2026/11/13），和翻轉當天實際的比例差 5 個百分點以內 97%（2023 年起 97%）、中位差 0.1 個百分點；v31–v39 用今天的 30 日波動估，是 93%（2023 年起 90%）。剩下的差距來自收盤衝過翻轉價很多：那天波動跳更高、實際比例更低（差超過 15 個百分點 2 次，例如 ETH 2026/8/19 收在翻轉價上面 12.5%，算的 89%、實際 47%，那天的建議甚至是減碼），所以真的變了以 08:20 的每日預測為準（<code>backtest/flip_share_exact.py</code>）。金額用「我的部位」和「差一點要不要動手」同一套算法，成本用「買幣成本」的 MAX 掛單簿快照。只是過去紀錄、不是預測，也不是投資建議。每週一自動重算。</p>
  </section>`;
}
