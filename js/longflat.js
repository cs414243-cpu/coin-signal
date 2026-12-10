// v108: 「空手很久（2 個月以上）之後第一次轉加碼：會是假的嗎？要等第二次再跟嗎？」 — pure functions (no DOM, no network).
// backtest/long_flat.py → data/longflat.json: closed Binance daily bars from 2018, the frozen champion trend_vt@1 formula,
// the same trips and costs as backtest/trips.py (v36). Definitions + verdicts committed before the first run (4649bd9),
// IS-only stage (1a5c0c4) before any 2024+ number. A one-off snapshot (not in the Monday refresh): the card says so.
// Turning points / rebounds after long declines: Daniel & Moskowitz 2016 JFE 122(2):221–247 (doi 10.1016/j.jfineco.2015.12.002);
// Goulding, Harvey & Mazzoleni 2023 JFE 149(3):378–406 (doi 10.1016/j.jfineco.2023.05.007). Research only, not investment advice.
import { closeYMD } from './fresh.js';   // v137: 「資料到 2026/12/7 早上 8 點收盤」
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const p1 = x => !Number.isFinite(x) ? '—' : Math.abs(x) < 0.0005 ? '0.0%' : `${x > 0 ? '+' : '−'}${Math.abs(x * 100).toFixed(1)}%`;
const pc0 = x => !Number.isFinite(x) ? '—' : `${Math.round(x * 100)}%`;
const md = s => `${+s.slice(5, 7)}/${+s.slice(8, 10)}`;
/** generated_at (UTC ISO) → Taipei date YYYY-MM-DD. */
export const tpeDate = iso => new Date(Date.parse(iso) + 8 * 3600e3).toISOString().slice(0, 10);
const ymd = s => s.replace(/-/g, '/');
export const COLS = ['coin', 'start', 'end', 'days', 'gap', 'r', 'period', 'next_wait', 'next_dearer', 'next_r'];
export const VERDICT_ZH = {
  unclear: '說不準，照規則跟就好',
  follow: '過去跳過不划算，照規則跟就好',
  skip: '過去跳過這一次比較好——但樣本很少，規則不會因此改',
};
const G_KEYS = ['G30', 'G60', 'G90'];

export function valid(D) {
  if (!D || D.is_only || D.model !== 'trend_vt@1' || D.oos_start !== '2024-01-01' || D.G !== 60 || D.nmin !== 3 || D.quick_days !== 7) return false;
  if (JSON.stringify(D.long_columns) !== JSON.stringify(COLS) || !Array.isArray(D.long_trips)) return false;
  if (!D.verdict || !(D.verdict.skip in VERDICT_ZH) || !['more', 'less', 'unclear'].includes(D.verdict.quick)) return false;
  if (!G_KEYS.every(k => ['is_', 'oos', 'all'].every(p => D.grid?.[k]?.[p]?.both?.long && D.grid[k][p].both.other))) return false;
  const a = D.grid.G60.all.both.long;
  if (!(a.n > 0) || a.n !== D.long_trips.length || ![a.mean, a.worst, a.best, a.quick].every(Number.isFinite)) return false;
  return ['BTC', 'ETH'].every(c => D.coins?.[c]?.last_bar);
}

/** Money per NT$1,000,000 put in that coin (mean whole-trip result), rounded to NT$100. */
export const perMillion = m => Math.round(Math.abs(m) * 1e6 / 100) * 100;

/** Facts the text uses — every number straight from the file. */
export function facts(D) {
  const g = D.grid.G60, L = D.long_trips.map(r => Object.fromEntries(COLS.map((k, i) => [k, r[i]])));
  const nx = L.filter(x => Number.isFinite(x.next_wait) && Number.isFinite(x.next_r));
  return {
    n: g.all.both.long.n, nIs: g.is_.both.long.n ?? 0, nOos: g.oos.both.long.n ?? 0,
    all: g.all.both.long, other: g.all.both.other, list: L,
    nNext: nx.length, nSoon: nx.filter(x => x.next_wait <= 3).length,
    g30: { is_: D.grid.G30.is_.both.long, oos: D.grid.G30.oos.both.long },
  };
}

function nowLine(D, cur) {
  const parts = ['BTC', 'ETH'].map(c => {
    const sp = cur?.[c], C = D.coins[c];
    const days = sp && Number.isFinite(sp.days) ? sp.days : sp === null ? null : (C.open_trip ? null : C.flat_days);
    if (days === null || days === undefined) return `${c} 現在沒有在空手`;
    return `${c} 已空手 ${days} 天${days >= D.G ? '（已超過 2 個月：下一次轉加碼就是這種情況）' : ''}`;
  });
  const anyLong = ['BTC', 'ETH'].some(c => { const sp = cur?.[c]; const d = sp && Number.isFinite(sp.days) ? sp.days : D.coins[c].flat_days; return Number.isFinite(d) && d >= D.G; });
  return `現在：${parts.join('、')}${anyLong ? '' : `，還不到 2 個月（${D.G} 天）`}。`;
}

/** Collapsible section placed at the end of the v26 「空手要等多久」 card. cur = spells current spell per coin (or {}). */
export function section(D, cur = {}) {
  if (!valid(D)) return '';
  const F = facts(D), a = F.all, o = F.other;
  const head = `<strong>${VERDICT_ZH[D.verdict.skip]}</strong>：2018 年以來空手超過 2 個月、第一次轉加碼的只有 ${F.n} 次（2023 年以前 ${F.nIs} 次、2024 年起 ${F.nOos} 次），`
    + `結果都很小：平均 ${p1(a.mean)}（最好 ${p1(a.best)}、最差 ${p1(a.worst)}），每 NT$100 萬放在這個幣的錢，每一次平均${a.mean < 0 ? '少' : '多'}約 NT$${perMillion(a.mean).toLocaleString('en-US')}。`;
  const quick = `其中 ${pc0(a.quick)} 在 7 天內又變回空手（其他時候的轉加碼是 ${pc0(o.quick)}）——${D.verdict.quick === 'more' ? '比較常是假的' : '次數太少，看不出是不是比較常是假的'}。`;
  const second = F.nNext ? `「等第二次再跟」：${F.nNext} 次裡有 ${F.nSoon} 次，下一次轉加碼在 3 天內就出現（中位隔 ${Math.round(D.next_summary.wait_median)} 天），第二次的價格中位比第一次${D.next_summary.dearer_median >= 0 ? '高' : '低'} ${p1(Math.abs(D.next_summary.dearer_median)).replace('+', '')}，下一趟平均 ${p1(D.next_summary.next_r_mean)}——等第二次多半只是等到明後天，沒有比較好。` : '';
  const row = (lab, s) => !s?.n ? `<tr><th>${lab}</th><td colspan="3">0 次</td></tr>`
    : `<tr><th>${lab}</th><td>${s.n}</td><td>${p1(s.mean)}<div class="muted small">最差 ${p1(s.worst)}、最好 ${p1(s.best)}</div></td><td>${pc0(s.quick)}</td></tr>`;
  const g = D.grid.G60;
  const table = `<div class="scroll"><table class="bt"><thead><tr><th>時期</th><th>次數</th><th>那一趟平均</th><th>7 天內又賣掉</th></tr></thead><tbody>`
    + row('2023 年以前', g.is_.both.long) + row('2024 年起', g.oos.both.long)
    + row('對照：其他轉加碼', o) + `</tbody></table></div>`;
  const list = `<ul class="small">${F.list.map(x => `<li>${x.coin} ${ymd(x.start)}（之前空手 ${x.gap} 天）→ ${x.days} 天後出場，${p1(x.r)}${Number.isFinite(x.next_wait) ? `；下一次轉加碼隔 ${x.next_wait} 天${Number.isFinite(x.next_r) ? `、那一趟 ${p1(x.next_r)}` : '（還沒結束）'}` : ''}</li>`).join('')}</ul>`;
  const g30 = `參考（門檻改成 1 個月，事先說好只報告）：2023 年以前 ${F.g30.is_.n ?? 0} 次平均 ${p1(F.g30.is_.mean)}、2024 年起 ${F.g30.oos.n ?? 0} 次平均 ${p1(F.g30.oos.mean)}——兩段方向不一樣。`;
  return `<details class="sub-q" id="longflat"><summary><strong>空手很久（2 個月以上）之後第一次轉加碼：會是假的嗎？要等第二次再跟嗎？</strong></summary>
    <p id="lf-head">${head}</p>
    <p class="small">${quick}</p>
    ${second ? `<p class="small" id="lf-second">${second}</p>` : ''}
    ${table}
    ${list}
    <p class="small">${g30}（2023 年以前是選規則時看過的時期，2024 年起才算之後的考驗。）</p>
    <p class="small" id="lf-now">${nowLine(D, cur)}</p>
    <p class="small"><strong>對你來說</strong>：空很久之後第一次叫你買，過去常常很快又叫你賣，但每次賠得都很少；自己跳過也省不了多少，下一次常常隔天就又出現。照規則跟就好；如果怕被來回洗，把「打算投入的錢」調少，比自己跳過簡單。樣本只有 ${F.n} 次，這是過去紀錄、不是預測。</p>
    <p class="small muted">算法：<code>backtest/long_flat.py</code> → <code>data/longflat.json</code>（資料到 ${closeYMD(D.as_of)}；${esc(D.source)}）。每一趟和成本與「每一次進場的結果」卡相同（${esc(D.costs.note)}）；「之前空手幾天」＝上一趟出場到這次轉加碼的天數，每個幣第一趟不算。定義和判斷標準在第一次執行前先寫好、單獨存檔（4649bd9），2023 年以前的結果先算（1a5c0c4）、才看 2024 年起。<strong>這張是 ${md(tpeDate(D.generated_at))}（台北）算的一次快照，不會每週自動重算</strong>；上面「現在空手幾天」是手機用最新日K算的。不是投資建議。</p>
  </details>`;
}
