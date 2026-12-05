// v121: 「在幣安怎麼做」— turns today's recommendation (exposure per coin, from data/live.json) into manual Binance SPOT steps.
// Pure functions (no DOM, no network, no storage): the page passes in the recommendation, the price from live.json (the
// 08:00 Taipei close of the forecast day), the optional amounts the user typed (kept only in this phone's localStorage),
// and the tolerance from data/tradeband.json (same "差幾個百分點以內可以先不動" rule as the 「我的部位」 card).
// Nothing here talks to Binance: no API, no keys, no order placement.
export const KEY = 'cs-v121-binance';            // localStorage: { budget: {BTC,ETH}, qty: {BTC,ETH} } as typed strings (USDT / coin units)
export const DP = { BTC: 5, ETH: 4 };            // decimals shown for coin quantities ("約"; the order screen's own step decides)
export const CHANGE_PP = 0.10;                   // same 10-point step as run_daily.py action_for (add/reduce vs hold)
export const OUT = 0.005;                        // exposure below this = 空手 (same as run_daily.py)
export const TOL_DEFAULT = 0.2;                  // data/tradeband.json selection.tol when the file is missing (confirmed rule)

const num = v => { const x = parseFloat(String(v ?? '').replace(/,/g, '')); return Number.isFinite(x) ? x : null; };
const pos = v => { const x = num(v); return x !== null && x >= 0 ? x : null; };

/** Did the recommendation change since the previous forecast day? kind: enter | exit | up | down | same | unknown */
export function change(f) {
  const e = f?.exposure, p = f?.prev_exposure;
  if (!Number.isFinite(e)) return { kind: 'unknown', changed: false };
  if (!Number.isFinite(p)) return { kind: 'unknown', changed: false };
  const inNow = e >= OUT, inPrev = p >= OUT;
  if (inNow && !inPrev) return { kind: 'enter', changed: true };
  if (!inNow && inPrev) return { kind: 'exit', changed: true };
  const d = e - p;
  if (Math.abs(d) >= CHANGE_PP) return { kind: d > 0 ? 'up' : 'down', changed: true };
  return { kind: 'same', changed: false };
}

/** USDT shown to the dollar (to the cent below 10). */
export const fmtUsdt = x => (x >= 10 ? Math.round(x) : Math.round(x * 100) / 100).toLocaleString('en-US', { maximumFractionDigits: 2 }) + ' USDT';
/** Coin quantity: buy rounds DOWN (never more than the money), sell rounds DOWN (never more than held), at DP decimals. */
export function qtyDown(coin, q) { const m = 10 ** DP[coin]; return Math.floor(q * m + 1e-9) / m; }
export const fmtQty = (coin, q) => q.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: DP[coin] }) + ' ' + coin;

/**
 * One coin → { coin, kind, verb, line, notes[], usdt, qty, changed }
 *  kind: nothing | buy | sell | sellall | buy_pct | sell_pct | sellall_if   (…_pct/_if = no amount typed: % wording)
 *  f: live.json coin row (exposure, prev_exposure, price_usd); budget = USDT planned for this coin; holdQty = coin units held
 *  minUsdt: never suggest a trade smaller than this; tol: share of the budget that may differ before adjusting.
 */
export function plan({ coin, f, budget, holdQty, tol = TOL_DEFAULT, minUsdt = 30 }) {
  const e = f?.exposure, px = f?.price_usd, ch = change(f), B = pos(budget), Q = pos(holdQty);
  const base = { coin, changed: ch.changed, notes: [], usdt: null, qty: null };
  if (!Number.isFinite(e)) return { ...base, kind: 'nothing', verb: '先看預測', line: '這個幣今天沒有可用的建議，先不要動。' };
  const pct = Math.round(e * 100), isOut = e < OUT;
  // ---- no budget typed: wording in % of "the money you planned for this coin" ----
  if (!(B > 0)) {
    if (isOut) {
      if (ch.kind === 'exit' || Q > 0) return { ...base, kind: 'sellall_if', verb: '全部賣成 USDT', line: `建議變成空手：如果手上有 ${coin}，全部賣成 USDT；沒有就不用動。` };
      return { ...base, kind: 'nothing', verb: '不用動', line: `維持空手${ch.kind === 'same' ? '（和昨天一樣）' : ''}。如果手上還有 ${coin}，才需要全部賣成 USDT。` };
    }
    if (ch.kind === 'enter' || ch.kind === 'up') return { ...base, kind: 'buy_pct', verb: '買進', line: `讓 ${coin} 占你打算投入的錢的 ${pct}%（${ch.kind === 'enter' ? '剛從空手轉進場' : '比昨天多放一些'}），其餘留在 USDT。` };
    if (ch.kind === 'down') return { ...base, kind: 'sell_pct', verb: '賣出', line: `降到你打算投入的錢的 ${pct}%：賣掉一部分，其餘轉成 USDT。` };
    return { ...base, kind: 'nothing', verb: '不用動', line: `維持你打算投入的錢的 ${pct}%（${ch.kind === 'same' ? '和昨天一樣' : '沒有昨天的紀錄'}）。` };
  }
  // ---- budget typed: amounts in USDT ----
  const assumed = Q === null;
  const have = assumed ? (Number.isFinite(f.prev_exposure) ? f.prev_exposure * B : 0) : Q * px;
  if (assumed) base.notes.push(`沒填持有數量，先假設你昨天有照建議放（約 ${fmtUsdt(have)}）。`);
  const tgt = e * B, diff = tgt - have;
  if (Q !== null && have > B * 1.0001 && !isOut) base.notes.push(`你現在持有 ${fmtUsdt(have)}，比你打算投入的 ${fmtUsdt(B)} 還多。`);
  if (isOut) {
    if (have >= minUsdt) return { ...base, kind: 'sellall', verb: '全部賣成 USDT', usdt: have, qty: Q, line: `建議是空手：把 ${coin} 全部賣掉，約 ${fmtUsdt(have)}${Q !== null ? `（${fmtQty(coin, Q)}）` : ''}。` };
    return { ...base, kind: 'nothing', verb: '不用動', line: have > 0 ? `建議空手；你的 ${coin} 只剩約 ${fmtUsdt(have)}，不用特地賣。` : '維持空手，不用動。' };
  }
  const gap = Math.abs(diff) / B, gapPp = Math.round(gap * 100);
  if (Math.abs(diff) < Math.max(minUsdt, tol * B)) {
    return { ...base, kind: 'nothing', verb: '不用動', line: `建議放 ${fmtUsdt(tgt)}（${pct}%）。你的${assumed ? '（假設）' : ''}持有約 ${fmtUsdt(have)}，差 ${gapPp} 個百分點，在 ${Math.round(tol * 100)} 個以內，可以先不動。` };
  }
  const q = qtyDown(coin, Math.abs(diff) / px);
  if (diff > 0) return { ...base, kind: 'buy', verb: '買進', usdt: diff, qty: q, line: `建議放 ${fmtUsdt(tgt)}（${pct}%）：再買約 ${fmtUsdt(diff)}，大約 ${fmtQty(coin, q)}。` };
  return { ...base, kind: 'sell', verb: '賣出', usdt: -diff, qty: q, line: `建議放 ${fmtUsdt(tgt)}（${pct}%）：賣出約 ${fmtUsdt(-diff)}，大約 ${fmtQty(coin, q)}。` };
}

/** Whole-card headline: 「今天不用做任何事」 only when every coin is 不用動. */
export function headline(plans, stale) {
  // v123: `short` = the one big line at the very top (「今天：不用動」); `text` = the longer plain sentence (kept for the sub line)
  if (stale) return { kind: 'stale', short: '先別動：資料還沒更新', text: '預測資料還沒更新，先別照下面做；等每天早上 8:20 之後的新建議。' };
  const allNothing = plans.every(p => p.kind === 'nothing');
  if (allNothing) return { kind: 'none', short: '今天：不用動', text: '今天不用做任何事。' };
  const anyChange = plans.some(p => p.changed);
  return anyChange ? { kind: 'act', short: '今天：要動手', text: '今天有要動的：' } : { kind: 'adjust', short: '今天：微調一下', text: '建議和昨天一樣，但你手上的和建議有差，下面是要調的：' };
}

export function loadInputs(storage) {
  const o = { budget: { BTC: '', ETH: '' }, qty: { BTC: '', ETH: '' } };
  try {
    const j = JSON.parse(storage.getItem(KEY) || 'null');
    for (const k of ['budget', 'qty']) for (const c of ['BTC', 'ETH']) if (typeof j?.[k]?.[c] === 'string') o[k][c] = j[k][c].slice(0, 20);
  } catch { /* blocked or corrupt → empty */ }
  return o;
}
export function saveInputs(storage, o) { try { storage.setItem(KEY, JSON.stringify({ budget: o.budget, qty: o.qty })); } catch { /* storage blocked: still works for this visit */ } }

// ---------------- HTML (pure: strings only; the page wires the inputs) ----------------
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const VERB_CLS = { nothing: 'bn-none', buy: 'bn-buy', buy_pct: 'bn-buy', sell: 'bn-sell', sell_pct: 'bn-sell', sellall: 'bn-all', sellall_if: 'bn-all' };

/** recs = { BTC: '空手 0%', ETH: … } (the model's recommendation in two words; optional). */
export function resultHtml(plans, stale, recs = {}) {
  const h = headline(plans, stale);
  const rows = stale ? '' : plans.map(p => `<div class="bn-row ${VERB_CLS[p.kind] || 'bn-none'}" data-coin="${p.coin}" data-kind="${p.kind}">
      <div class="bn-top"><span class="coin">${p.coin}</span><span class="bn-verb">${esc(p.verb)}</span>${recs[p.coin] ? `<span class="bn-rec">建議：${esc(recs[p.coin])}</span>` : ''}</div>
      <p class="bn-line">${esc(p.line)}</p>${p.notes.map(n => `<p class="small muted bn-note">${esc(n)}</p>`).join('')}</div>`).join('');
  const sub = h.kind === 'stale' || h.kind === 'adjust' ? `<p class="small muted bn-sub">${esc(h.text)}</p>` : '';
  return `<p class="bn-head bn-h-${h.kind}" id="bn-head">${esc(h.short)}</p>${sub}${rows}`;
}

/** The top of the homepage (v123): one big status line + one coloured tile per coin. `out` is re-drawn when the user types. */
export function heroHtml({ plans, stale, recs, label }) {
  return `<div class="hero-sub small muted">${esc(label)}的建議；價格只是參考。</div><div id="bn-out">${resultHtml(plans, stale, recs)}</div>`;
}

export const STEPS = [
  '打開幣訊號的建議後，再打開幣安 App，點【交易】→【現貨】。',
  '在上方選交易對：BTC/USDT 或 ETH/USDT。',
  '點【買入】或【賣出】。',
  '訂單類型選【市價】（馬上以現在的價格成交）；【限價委託】要自己填價格，價格沒到就不會成交。想馬上照建議做，選市價。',
  '買入：市價單可以選【成交額】輸入要花的 USDT，或選【數量】輸入要買的幣。賣出：輸入要賣的數量；要全部賣掉，數量填你持有的全部。',
  '確認金額後送出，再到訂單記錄看有沒有成交。（如果拉到「100%」剛好遇到價格跳動，可能下單失敗，再下一次就好。）',
];
export const SAFETY = [
  '只做「現貨」。不要用槓桿、合約、借幣。',
  '等每天早上 8:20 之後的新建議再動手；不要在盤中追價。',
  '手續費：幣安一般用戶現貨每筆約 0.1%（用 BNB 付會打折；實際以你的帳戶為準）。',
  '上面的金額用的是收盤價；實際成交價會差一點，市價單常常差更多。',
  '這個 App 不連幣安、不下單、不傳任何資料；你填的數字只存在這支手機。',
];
export const SOURCES = [
  ['幣安：市價單與限價單怎麼下', 'https://www.binance.com/zh-CN/support/faq/detail/12cba755d6334ad98ced0b66ddde66ec'],
  ['幣安：現貨手續費率', 'https://www.binance.com/en-GB/fee/trading'],
];

/** Whole card. `in` = typed strings; label = e.g. "12/5 早上 8 點收盤"; prices = {BTC, ETH} in USD (from live.json). */
export function cardHtml({ plans, stale, inputs, label, prices }) {
  const px = ['BTC', 'ETH'].filter(c => Number.isFinite(prices?.[c])).map(c => `${c} $${Math.round(prices[c]).toLocaleString('en-US')}`).join('、');
  const inp = (k, c, ph, lab) => `<label>${lab}<input type="text" inputmode="decimal" data-bn="${k}" data-coin="${c}" value="${esc(inputs[k][c])}" placeholder="${ph}" autocomplete="off"></label>`;
  return `<section class="card bn" id="binance">
    <h2>在幣安下單</h2>
    <p class="small muted">金額用 ${esc(label)}（${esc(px)}）算的；實際成交價會不一樣。</p>
    <details id="bn-input"><summary>填我的金額，算出要買賣多少（只存在這支手機）</summary>
      <p class="small muted">「打算投入」是你願意放在這個幣的錢上限（用 USDT 算）。建議的百分比是這筆錢的幾成。持有數量可以不填。</p>
      ${inp('budget', 'BTC', '例如 1000', '打算投入 BTC 的錢（USDT）')}${inp('qty', 'BTC', '例如 0.01', '目前持有 BTC 數量（可不填）')}
      ${inp('budget', 'ETH', '例如 1000', '打算投入 ETH 的錢（USDT）')}${inp('qty', 'ETH', '例如 0.3', '目前持有 ETH 數量（可不填）')}
      <button type="button" id="bn-clear" class="bn-clear">清除我填的數字</button>
    </details>
    <details id="bn-steps"><summary>在幣安 App 怎麼點（現貨）</summary>
      <ol class="bn-steps">${STEPS.map(s => `<li>${esc(s)}</li>`).join('')}</ol>
      <p class="small muted">畫面上的字可能和這裡略有不同，以你手機上看到的為準。說明來源：${SOURCES.map(([t, u]) => `<a href="${u}" target="_blank" rel="noopener noreferrer">${esc(t)}</a>`).join('、')}。</p>
    </details>
    <ul class="bn-safe small">${SAFETY.map(s => `<li>${esc(s)}</li>`).join('')}</ul>
    <p class="small muted">僅供研究，不是投資建議。</p>
  </section>`;
}
