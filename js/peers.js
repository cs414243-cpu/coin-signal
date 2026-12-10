// v75: 「今天每個方法怎麼說（只有冠軍的建議算數）」— inside the advanced 「預測模型與自我改善機制」 card.
// Today's exposure of every registered model comes from the public hash-chained ledger (ledger/forecasts.jsonl, the
// same rows the scorecard uses; the chain itself is verified by trust.js). The "should I follow the challengers when the
// champion is out?" answer comes from data/peers.json (backtest/peers_export.py ← pre-registered proposal
// P-model-disagreement, variant vote_floor; walk-forward, closed bars only, costs included, OOS 2024+). Pure functions;
// no DOM writes. Research only, not investment advice.
// v116: when the champion is out and k >= 1 challengers want in TODAY (k from the ledger), answer that exact k from
// data/peervote.json (backtest/peer_vote.py, pre-registered 2a3154b, re-run every Monday by refresh_all): what the next
// week looked like on such days (2024+ and 2022-23) and what "先跟著放一點" did (rule f2 for k >= 2, f3 for k = 3).
// Falls back to the old vote_floor line (peers.json) when peervote.json is missing / malformed.
import { asofInline, WEEKLY_NOTE, closeYMD } from './fresh.js';   // v137 closeYMD
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const p0 = x => `${Math.round(x * 100)}%`;
const p1 = x => `${(x * 100).toFixed(1)}%`;
export const closeMD = s => { const d = new Date(s + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + 1); return `${d.getUTCMonth() + 1}/${d.getUTCDate()}`; };
export const CHALLENGERS = ['knn@1', 'tsmom@1', 'logit@1'];
export const NOTE = { 'trend_vt@1': '首頁的建議就是這個', 'knn@1': '只會全放或不放', 'baseline@1': '永遠全放，拿來比較用' };

/** forecast rows → { model: { BTC: exposure, ETH: exposure } } for the forecast date asof[coin] (the champion's card date). */
export function today(rows, asof) {
  const out = {};
  for (const r of rows || []) {
    if (!r || !asof || r.asof !== asof[r.coin] || !Number.isFinite(r.exposure)) continue;
    (out[r.model] ||= {})[r.coin] = r.exposure;
  }
  return out;
}

/** How many challengers want exposure > 0 for a coin (null when any challenger row is missing). */
export function votes(T, coin) {
  let n = 0;
  for (const m of CHALLENGERS) { const e = T[m]?.[coin]; if (!Number.isFinite(e)) return null; if (e > 0) n++; }
  return n;
}

/** One plain line per coin. */
export function coinLine(T, coin, champKey) {
  const ce = T[champKey]?.[coin], v = votes(T, coin);
  if (!Number.isFinite(ce) || v === null) return '';
  if (ce > 0) return v === 3 ? `${coin}：冠軍和 3 個挑戰者都想放一些。` : `${coin}：冠軍說放 ${p0(ce)}；3 個挑戰者裡 ${v} 個想放一些。`;
  if (v === 0) return `${coin}：冠軍和 3 個挑戰者都說先不要放。`;
  return `${coin}：冠軍說先不要放，但 3 個挑戰者裡有 ${v} 個想放一些${v === 3 ? '——正好是下面「過去試過」的那種情況' : ''}。`;
}

/** The vote_floor comparison (OOS). '' when data/peers.json is missing or malformed. */
export function testedLine(P) {
  const v = P?.vote_floor?.OOS, c = P?.champ?.OOS;
  if (!v || !c || ![v.cagr, v.maxdd, c.cagr, c.maxdd].every(Number.isFinite)) return '';
  const worse = v.cagr < c.cagr && v.maxdd <= c.maxdd;
  return `過去試過「冠軍說空手、3 個挑戰者都想放時，先放一點（最多一半）」：${esc(P.periods?.OOS?.[0]?.slice(0, 4) || '2024')} 年起（事先沒看過的期間）年化 ${p1(v.cagr)} vs 只照冠軍 ${p1(c.cagr)}，最慘跌幅 ${p1(v.maxdd)} vs ${p1(c.maxdd)}${worse ? '——跟著挑戰者反而賺得少、跌得深' : ''}。所以首頁只用冠軍；挑戰者要實際記錄滿 8 週、而且明顯比冠軍好，才會換上來。`;
}

const sp1 = x => `${x >= 0 ? '+' : ''}${(x * 100).toFixed(1)}%`;
const GRP = ['0', '1', '2', '3', 'le1', 'ge2', 'all'];
/** Shape check of data/peervote.json (pre-registered constants + finite numbers). */
export function validVote(V) {
  try {
    if (!V || V.model !== 'trend_vt@1' || V.oos_start !== '2024-01-01' || V.is_only || V.size !== '0.5*min(1,0.30/vol30)') return false;
    if (V.sharpe_tol !== 0.05 || V.dd_tol !== 0.02 || V.p_max !== 0.10) return false;
    for (const r of ['champ', 'f2', 'f3']) for (const k of ['is_', 'oos']) { const x = V.rules[r][k]; if (![x.sharpe, x.cagr, x.maxdd].every(Number.isFinite)) return false; }
    for (const k of ['is_', 'oos']) for (const g of GRP) { const x = V.desc[k].pooled[g]; if (!Number.isInteger(x.n)) return false; if (x.n && ![x.up, x.mean].every(Number.isFinite)) return false; }
    const A = V.verdict?.answer, ok = ['follow_helps', 'follow_hurts', 'no_difference', 'unclear'];
    return !!A && ok.includes(A.f2) && ok.includes(A.f3) && ['k2plus_higher', 'k2plus_lower', 'no_consistent_gap'].includes(V.verdict.pattern);
  } catch { return false; }
}
/** Rule used for "先跟著放一點" when k challengers want in (null for k <= 1: not tested). */
export const ruleFor = k => k === 3 ? 'f3' : k === 2 ? 'f2' : null;
export const ANSWER = {
  follow_hurts: '跟著挑戰者先放，前後兩段時間都比只照冠軍差。照首頁的建議就好。',
  no_difference: '跟著挑戰者先放，和只照冠軍差不多，沒有比較好。照首頁的建議就好。',
  unclear: '跟著挑戰者先放有沒有比較好，兩段時間結果不一致，說不準。照首頁的建議就好。',
  follow_helps: '過去跟著挑戰者先放一點比較好，但還只是回測、沒有經過 8 週實盤驗證，首頁的建議不會因此改變。',
};
/** Plain paragraph for one k (champion out, k challengers want in). '' when not applicable. */
export function voteText(V, k, coins) {
  if (!validVote(V) || !(k >= 1 && k <= 3)) return '';
  const g = V.desc.oos.pooled[String(k)], all = V.desc.oos.pooled.all, gi = V.desc.is_.pooled[String(k)];
  let t = `<strong>${esc(coins.join('、'))} 今天：冠軍說空手、3 個挑戰者裡 ${k} 個想放。</strong>`;
  if (g.n >= 20) t += `過去同樣情況的日子（2024 年起，兩個幣合計 ${g.n} 天），一週後上漲的有 ${p0(g.up)}、平均 ${sp1(g.mean)}；冠軍空手的所有日子是 ${p0(all.up)}、平均 ${sp1(all.mean)}${gi.n >= 20 ? `（2022–23 年同樣情況：${p0(gi.up)}、平均 ${sp1(gi.mean)}）` : ''}。`;
  else t += `過去同樣情況的日子太少（2024 年起 ${g.n} 天），看不出之後怎麼走。`;
  const pat = V.verdict.pattern;
  t += pat === 'no_consistent_gap' ? '「多數挑戰者想放」的日子，前後兩段時間一次比較常漲、一次比較常跌，<strong>不能拿來事先判斷漲跌</strong>。'
    : pat === 'k2plus_higher' ? '「多數挑戰者想放」的日子，兩段時間一週後都比較常漲，但天數互相重疊、還沒證實。'
    : '「多數挑戰者想放」的日子，兩段時間一週後反而比較常跌。';
  const r = ruleFor(k);
  if (r) {
    const f = V.rules[r], c = V.rules.champ;
    t += `如果這種時候先放一點（最多一半）：2024 年起年化 ${p1(f.oos.cagr)} vs 只照冠軍 ${p1(c.oos.cagr)}、最慘跌幅 ${p1(f.oos.maxdd)} vs ${p1(c.oos.maxdd)}；2022–23 年 ${p1(f.is_.cagr)} vs ${p1(c.is_.cagr)}、${p1(f.is_.maxdd)} vs ${p1(c.is_.maxdd)}。${ANSWER[V.verdict.answer[r]]}`;
  } else t += '只有 1 個想放時沒有測「先跟著放」（多數方法都說不要）；照首頁的建議就好。';
  return t;
}
/** Coins whose champion exposure is 0 with k >= 1 challengers in, grouped by k (largest k first). */
export function voteBlock(T, champKey, V) {
  if (!validVote(V)) return '';
  const by = new Map();
  for (const c of ['BTC', 'ETH']) { const ce = T[champKey]?.[c], v = votes(T, c); if (ce === 0 && v >= 1) by.set(v, [...(by.get(v) || []), c]); }
  return [...by.entries()].sort((a, b) => b[0] - a[0]).map(([k, cs]) => voteText(V, k, cs)).filter(Boolean).map(t => `<p class="small pv-ans">${t}</p>`).join('');
}

/** Whole block (table + lines). '' when the ledger rows for today are unavailable. */
export function block(rows, live, P, V = null) {
  if (!live?.coins || !Array.isArray(live.models)) return '';
  const asof = { BTC: live.coins.BTC?.asof, ETH: live.coins.ETH?.asof }, T = today(rows, asof), champ = live.champion?.key;
  if (!T[champ]) return '';
  const cell = (m, c) => Number.isFinite(T[m.key]?.[c]) ? p0(T[m.key][c]) : '—';
  const trs = live.models.filter(m => T[m.key]).map(m => `<tr${m.key === champ ? ' class="hl"' : ''}><th>${esc(m.name)}${NOTE[m.key] ? `<div class="muted small">${esc(NOTE[m.key])}</div>` : ''}</th><td>${cell(m, 'BTC')}</td><td>${cell(m, 'ETH')}</td></tr>`).join('');
  const lines = ['BTC', 'ETH'].map(c => coinLine(T, c, champ)).filter(Boolean).map(s => `<li>${esc(s)}</li>`).join('');
  const vb = voteBlock(T, champ, V), tl = vb ? '' : testedLine(P), d = asof.BTC ? closeMD(asof.BTC) : '—';
  return `<div id="peers"><h3>今天每個方法怎麼說（只有冠軍的建議算數）</h3>
    <div class="scroll"><table class="bt"><thead><tr><th>方法</th><th>BTC 建議放</th><th>ETH 建議放</th></tr></thead><tbody>${trs}</tbody></table></div>
    ${lines ? `<ul class="small">${lines}</ul>` : ''}
    ${vb}${tl ? `<p class="small">${tl}</p>` : ''}
    ${vb ? '<p class="small">挑戰者要實際記錄滿 8 週、而且明顯比冠軍好，才會換上來；在那之前首頁只用冠軍。</p>' : ''}
    <p class="small muted">各方法 ${esc(d)} 早上 8 點收盤後的建議，取自公開帳本 <code>ledger/forecasts.jsonl</code>。${validVote(V) ? `「過去同樣情況」用 4 個方法凍結的程式逐日重做（每天只用當天以前的資料、已扣成本、事先定好怎麼判定；<code>backtest/peer_vote.py</code> → <code>data/peervote.json</code>，${asofInline(V.as_of)}，${WEEKLY_NOTE}）。「3 個都想放」最早的比較來自提案` : '比較來自提案'} P-model-disagreement（${esc(String(P?.tested_at || '—').replace(' Taipei', ' 台北'))} 測試、資料到 ${esc(closeYMD(P?.as_of))}；每天只用當天以前的資料、已扣成本；<code>data/peers.json</code>）。「意見不一致」本身也測過，不能拿來事先判斷漲跌。研究用途，不是投資建議。</p>
  </div>`;
}
