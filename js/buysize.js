// v106: 首頁寫「轉為加碼（放約 19%）」——真的等到建議轉成要放那天，會放多少？ — pure functions (no DOM, no network).
// backtest/buy_size.py → data/buysize.json: closed Binance daily bars from 2018, the frozen champion trend_vt@1 formula (checked
// against the frozen walk-forward file). Same 空手 events as v101 buy_price (first day of each 空手 spell in each gap bucket).
// shown = the share the homepage shows that day (rule with ONE next close just past the flip price = nextmove.stateFrom
// near.nextExpo); actual = the rule's share on the morning it really turns to 要放. One big jump raises the 30-day
// volatility, so the shown number is the smallest case; real buys after a long wait usually come on a calmer rise.
// Definitions + verdict thresholds committed before the first run (ffa5e3e; an exploratory peek is disclosed there).
// Anchoring: Tversky & Kahneman 1974 Science 185(4157):1124–1131 (doi 10.1126/science.185.4157.1124); volatility-managed
// sizing: Moreira & Muir 2017 JF 72(4):1611–1644 (doi 10.1111/jofi.12513). Research only, not investment advice.
import { asofInline, WEEKLY_NOTE } from './fresh.js';
export const BUCKETS = ['lt5', '5to10', '10to20', 'ge20'];   // = backtest/buy_price.py EDGES
export const BUCKET_ZH = { lt5: '不到 5%', '5to10': '5%～10%', '10to20': '10%～20%', ge20: '20% 以上' };
export const VERDICTS = ['larger', 'smaller', 'similar', 'unclear', 'too_few'];
const F = ['n', 'shown_med', 'actual_med', 'ratio_med', 'ratio_p25', 'ratio_p75', 'larger'];
const pc0 = x => Number.isFinite(x) ? `${Math.round(x * 100)}%` : '—';
const x2 = x => Number.isFinite(x) ? `${x.toFixed(2)} 倍` : '—';

export function bucketOf(g) {
  if (!Number.isFinite(g)) return null;
  return g < 0.05 ? 'lt5' : g < 0.10 ? '5to10' : g < 0.20 ? '10to20' : 'ge20';
}
export function valid(D) {
  if (!D || D.is_only || D.model !== 'trend_vt@1' || D.oos_start !== '2024-01-01' || D.n_min !== 3 || !D.verdict) return false;
  if (JSON.stringify(D.buckets) !== JSON.stringify(BUCKETS)) return false;
  return BUCKETS.every(b => VERDICTS.includes(D.verdict[b]) && ['is_', 'oos', 'all'].every(p => { const s = D.pooled?.[b]?.[p]; return s && s.n > 0 && F.every(f => Number.isFinite(s[f])); }))
    && ['BTC', 'ETH'].every(c => D.coins?.[c]?.current);
}
/** s = nextmove state (phone bars). → {bucket, shown, est, verdict} or null. Only when 空手, phone-exact, flip above. */
export function estimate(D, s) {
  if (!valid(D) || !s || s.trend !== 0 || s.exact === false || !s.near || s.near.above) return null;
  const shown = s.near.nextExpo, g = s.near.dist, b = bucketOf(g);
  if (!Number.isFinite(shown) || !(shown > 0) || !b || !(g > 0)) return null;
  const v = D.verdict[b], r = D.pooled[b].all.ratio_med, cap = Number.isFinite(s.near.next) && s.near.next > 0 ? s.near.next : 1;
  return { bucket: b, shown, est: Math.min(shown * r, cap), ratio: r, verdict: v };
}
/** Short clause after the home 「什麼時候會變」 line — only when the bucket's verdict is 'larger' or 'smaller' (IS and OOS agree). */
export function homeClause(E) {
  if (!E || !['larger', 'smaller'].includes(E.verdict)) return '';
  const a = Math.round(E.shown * 100), b = Math.round(E.est * 100);
  if (a === b) return '';
  return `「放約 ${a}%」是明天一口氣漲到的情況；過去兩個幣差這麼多、真的轉成要放那天，一般放約 ${b}%。`;
}
/** Paragraph inside the v101 advanced card 「翻轉價還差很多」. nowE = { BTC: estimate|null, ETH: … } */
export function advPara(D, nowE = {}) {
  if (!valid(D)) return '';
  const P = (b, p) => D.pooled[b][p];
  const row = b => `<tr><th>${BUCKET_ZH[b]}</th>${['is_', 'oos'].map(p => { const s = P(b, p); return `<td>${x2(s.ratio_med)}<div class="muted small">${s.n} 次；首頁寫 ${pc0(s.shown_med)}、真的放 ${pc0(s.actual_med)}</div></td>`; }).join('')}<td>${pc0(P(b, 'all').larger)}</td></tr>`;
  const now = ['BTC', 'ETH'].map(c => [c, nowE[c]]).filter(([, e]) => e).map(([c, e]) => `${c} 現在差 ${BUCKET_ZH[e.bucket]}：首頁寫放約 ${Math.round(e.shown * 100)}%，照過去一般放約 ${Math.round(e.est * 100)}%`);
  const g = P('ge20', 'is_'), go = P('ge20', 'oos'), m = P('10to20', 'is_'), mo = P('10to20', 'oos'), l = P('lt5', 'is_'), lo = P('lt5', 'oos');
  return `<div id="bs-adv"><h3 class="sub">首頁寫的「放約 X%」：真的轉成要放那天會放多少？</h3>
    <p class="small">首頁「轉為加碼（放約 X%）」算的是<strong>明天收盤一口氣漲過翻轉價</strong>的情況。一天大漲會讓最近 30 天的波動變大，規則就放少一點，所以這是比較小的數。差很多時，過去真的轉成要放，多半是等了幾週、慢慢漲上去（翻轉價也降下來），波動比較小、放得比較多：首頁差 10%～20% 時，真的放的一般是首頁寫的 <strong>${x2(m.ratio_med)}／${x2(mo.ratio_med)}</strong>（2018–23 年 ${m.n} 次／2024 年起 ${mo.n} 次），差 20% 以上 <strong>${x2(g.ratio_med)}／${x2(go.ratio_med)}</strong>（${g.n}／${go.n} 次）；差不到 5% 時幾乎一樣（${x2(l.ratio_med)}／${x2(lo.ratio_med)}）。</p>
    ${now.length ? `<p class="small">${now.join('；')}。只有 2018–23 年和 2024 年起兩段都差一成以上、方向一樣時，首頁才多寫這一句。</p>` : ''}
    <div class="scroll"><table class="bt"><thead><tr><th>首頁差</th><th>真的放 ÷ 首頁寫<div class="muted small">2018–23</div></th><th>2024 起</th><th>真的放得比較多</th></tr></thead><tbody>${BUCKETS.map(row).join('')}</tbody></table></div>
    <p class="small">對你來說：差很多時，要準備的台幣用「一般放約」那個數估比較接近；首頁的數是下限附近（過去差 20% 以上時，真的放得比首頁寫的多的占 ${pc0(P('ge20', 'all').larger)}）。真的變了以當天早上的建議為準；這張卡不改建議。</p>
    <p class="small muted">算法：<code>backtest/buy_size.py</code> → <code>data/buysize.json</code>（同上面的空手事件；首頁寫的數＝規則加上「明天收盤剛好超過翻轉價」算出來的比例，和首頁同一算法；真的放＝轉成要放那天早上規則的比例；那天之後的價格只用來對答案；${asofInline(D.as_of)}，${WEEKLY_NOTE}）。定義與「多 10% 以上才算」事先寫好（ffa5e3e）。2018–23 年只算那天和轉買那天都在 2023 年底以前的。研究用途，不是投資建議。</p></div>`;
}
