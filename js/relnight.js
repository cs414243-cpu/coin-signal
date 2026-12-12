// v114: 數據公布那一晚 — pure functions (no DOM, no network).
// (1) Homepage 「本週要注意」 follows the phone clock: once released a line says 「已公布」 and which morning's 08:00
//     recommendation first carries it; after that close it drops off; a release that entered the 7-day window after the
//     08:30 snapshot (events.json next_after) is shown too; the footnote states the rule once (FOOT).
// (2) Advanced card #relnight from data/releasenight.json (backtest/release_night.py, pre-registered 412cb04): Binance 1-hour
//     closes, move from the last full hour before the release to the next 08:00 Taipei close vs ordinary nights with the same
//     clock hours (2019–2023 and 2024+), share of big (≥3%) nights, and whether the first 1–2 h direction still holds at 08:00.
// Descriptive only: not a signal, the recommendation and rules are unchanged. Research only, not investment advice.
import { closeMDText } from './fresh.js';   // v138: same 「M/D 早上 8 點收盤」 wording as the rest of the app (v137)
const HOUR = 3600000, DAY = 86400000, TPE = 8 * HOUR;
export const KIND = { CPI: '美國 CPI（通膨）', NFP: '美國非農就業', FOMC: '聯準會利率決議' };
const md = ms => { const d = new Date(ms + TPE); return `${d.getUTCMonth() + 1}/${d.getUTCDate()}`; };
const pc1 = x => !Number.isFinite(x) ? '—' : `${(Math.abs(x) * 100).toFixed(1)}%`;
const sg1 = x => !Number.isFinite(x) ? '—' : Math.abs(x) < 0.0005 ? '0.0%' : `${x < 0 ? '−' : '+'}${(Math.abs(x) * 100).toFixed(1)}%`;
const mdOf = s => { const m = /^\d{4}-(\d{2})-(\d{2})/.exec(s || ''); return m ? `${+m[1]}/${+m[2]}` : '—'; };
const pc0 = x => Number.isFinite(x) ? `${Math.round(x * 100)}%` : '—';
// v138: p shown with its plain reading; < 0.01 instead of a misleading 「p 0.00」 (v129 always said 看不出來, wrong for FOMC)
const pTxt = p => `${p < 0.01 ? 'p &lt; 0.01' : `p ${p.toFixed(2)}`}，${p < 0.05 ? '看得出來' : '看不出來'}`;
const x1 = x => Number.isFinite(x) ? `${x.toFixed(1)} 倍` : '—';

/** Release time (ms UTC) from 'YYYY-MM-DD HH:MM' Taipei; NaN if malformed. */
export function releaseMs(e) {
  const m = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})$/.exec(e?.time_taipei || '');
  return m ? Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]) - TPE : NaN;
}
/** The first 08:00 Taipei (= 00:00 UTC) daily close after the release. */
export function closeMs(e) { const r = releaseMs(e); return Number.isFinite(r) ? (Math.floor(r / DAY) + 1) * DAY : NaN; }
/** 'before' | 'after' (released, its 08:00 close not yet) | 'done' (that close has passed) | null (bad time). */
export function state(e, now) {
  const r = releaseMs(e), c = closeMs(e);
  if (!Number.isFinite(r)) return null;
  return now < r ? 'before' : now < c ? 'after' : 'done';
}
/** Short note after the 本週要注意 line: only once released (before that the card's footnote states the rule). */
export function note(e, now) {
  const s = state(e, now); if (!s || s === 'done') return '';
  const c = md(closeMs(e));
  return s === 'before' ? '' : `（已公布，${c} 早上 8 點的建議才會算進去）`;   // before: the card footnote says the rule once (keeps the top card small)
}
/** events.json as seen at `now`: past releases (their 08:00 close done) removed, next_after added if it is now within 7 days.
 *  Each kept release gets _note. now == null → EV unchanged (old behaviour). */
export const FOOT = '公布的消息要到下一個早上 8 點收盤才算進建議（晚上公布的是隔天早上，凌晨的聯準會是當天早上）。';
export function timedEV(EV, now) {
  if (!EV || now == null || !Number.isFinite(now)) return EV;
  const up = (EV.upcoming || []).filter(e => state(e, now) && state(e, now) !== 'done');
  let next = EV.next_after || null;
  if (next && state(next, now) && releaseMs(next) <= now + 7 * DAY) { if (state(next, now) !== 'done') up.push(next); next = null; }
  return { ...EV, upcoming: up.map(e => ({ ...e, _note: note(e, now) })), next_after: next, _foot: FOOT };
}

export function valid(D) {
  const ok = c => ['IS', 'OOS'].every(p => { const a = D?.coins?.[c]?.periods?.[p]?.ALL; return a && Number.isFinite(a.event?.med_abs) && Number.isFinite(a.control?.med_abs) && Number.isFinite(a.ratio_mean) && Number.isFinite(a.p_ratio); });
  return !!D && ok('BTC') && ok('ETH');
}
const A = (D, c, p = 'OOS', k = 'ALL') => D.coins[c].periods[p][k];
/** "bigger than ordinary nights" only if p < 0.05 in BOTH periods (pre-registered). */
export const bigger = (D, c, k = 'ALL') => ['IS', 'OOS'].every(p => A(D, c, p, k) && A(D, c, p, k).p_ratio < 0.05);

export function headLine(D) {
  const b = bigger(D, 'BTC'), e = bigger(D, 'ETH');
  const r = `BTC ${x1(A(D, 'BTC').ratio_mean)}、ETH ${x1(A(D, 'ETH').ratio_mean)}`;
  return b && e ? `公布那一晚到隔天早上 8 點，幣價平均動的幅度是平常晚上同一段時間的 ${r}（2024 年起；2019–2023 年也差不多），不像是運氣。但第一個反應會不會繼續，跟平常晚上差不多——建議照樣只看早上 8 點收盤。`
    : `公布那一晚的漲跌幅，跟平常晚上同一段時間比（2024 年起 ${r}），前後兩段沒有都明顯比較大，看不出公布那晚特別會動。`;
}

/** v129: the most recent release night (rank among all since 2019, the champion's ledger exposure that night) + how much that one
 *  night moved its kind's 2024+ answer (before_latest = same pre-registered run cut just before it) + the next releases.
 *  '' when the v129 fields are missing (older snapshot). Descriptive only. */
export function latestHtml(D, opts = {}) {
  const lb = D?.coins?.BTC?.latest, le = D?.coins?.ETH?.latest;
  if (!lb || !Number.isFinite(lb.night) || !Number.isFinite(lb.rank)) return '';
  const k = lb.kind, ce = lb.champ_expo, same = le && le.date === lb.date;
  const rk = x => x.rank === 1 ? `是 2019 年以來 ${x.of} 次公布夜裡動最大的一次` : `在 2019 年以來 ${x.of} 次公布夜裡排第 ${x.rank} 大`;
  let t = `<p class="small"><strong>最近一次（${mdOf(lb.date)} ${KIND[k] || k}）</strong>：公布前到${Number.isFinite(lb.hours_to_close) && lb.hours_to_close < 8 ? '當天' : '隔天'}早上 8 點，BTC ${sg1(lb.night)}（${rk(lb)}）${same && Number.isFinite(le.night) ? `、ETH ${sg1(le.night)}（${rk(le)}）` : ''}。這只是那段時間的漲跌，不代表是這個數據造成的（當天的原因見「最近大漲大跌的原因」）。`;
  if (ce && Number.isFinite(ce.exposure)) t += `那一晚照建議${ce.exposure < 0.005 ? (lb.night < 0 ? '是空手 0%，沒有跟著跌' : '是空手 0%，這晚的漲幅也沒拿到') : `放約 ${Math.round(ce.exposure * 100)}%`}（公開紀錄 ${closeMDText(ce.asof)}的建議）。`;
  const B = D.before_latest, A0 = B?.coins?.BTC?.OOS?.[k], A1 = D.coins.BTC.periods?.OOS?.[k];
  if (B && B.kind === k && A0 && A1 && A0.n + 1 === A1.event.n) {
    t += x1(A0.ratio_mean) === x1(A1.ratio_mean) && (A0.p_ratio < 0.05) === (A1.p_ratio < 0.05)
      ? `只多這一晚，2024 年起${KIND[k] || k}那晚「比平常晚上大」仍是 ${x1(A1.ratio_mean)}（${pTxt(A1.p_ratio)}），這一晚沒有改變結論`   // v138
      : `只多這一晚，2024 年起${KIND[k] || k}那晚「比平常晚上大」的比較就從 ${x1(A0.ratio_mean)}（${pTxt(A0.p_ratio)}）變成 ${x1(A1.ratio_mean)}（${pTxt(A1.p_ratio)}）`;
    t += bigger(D, 'BTC', k) ? '，兩段時間都成立。' : `；但 2019–2023 年${KIND[k] || k}那晚並沒有比較大（p ${A(D, 'BTC', 'IS', k).p_ratio.toFixed(2)}），所以下表仍標<sup>*</sup>：一次特別大的晚上就能改變這種統計，不能說成「${KIND[k] || k}那晚一定大跌」。`;
  }
  t += '</p>';
  t += nextHtml(D, opts);
  return t;
}

/** v138: the releases around the snapshot, sorted by the PHONE clock (`now`, ms) instead of only the snapshot's own
 *  `upcoming` list: snapshot upcoming ∪ events.json (refreshed every morning) upcoming/next_after, CPI/NFP/FOMC only,
 *  de-duplicated. Each gets st = 'before' | 'after' (released, its 08:00 close not yet) | 'done', and inSnap = its 08:00
 *  close is already in this card's data (closeMs <= the snapshot's last close). now == null → every release 'before'
 *  (the old v129 output). Descriptive only. */
export function releases(D, now, EV) {
  const snapClose = (() => { const m = /^(\d{4})-(\d{2})-(\d{2}) 08:00$/.exec(D?.last_close_taipei || ''); return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) : NaN; })();
  const all = [...(D?.upcoming || []), ...(EV?.upcoming || []), ...(EV?.next_after ? [EV.next_after] : [])]
    .filter(e => KIND[e?.kind] && Number.isFinite(releaseMs(e)));
  const seen = new Set(), out = [];
  for (const e of all.sort((a, b) => releaseMs(a) - releaseMs(b))) {
    const k = e.kind + '|' + e.time_taipei; if (seen.has(k)) continue; seen.add(k);
    const st = now == null || !Number.isFinite(now) ? 'before' : state(e, now);
    out.push({ kind: e.kind, time_taipei: e.time_taipei, st, inSnap: Number.isFinite(snapClose) && closeMs(e) <= snapClose });
  }
  return out.filter(e => !e.inSnap);
}
const when = (e, now) => {
  const h = +e.time_taipei.slice(11, 13), part = h < 6 ? '凌晨' : h < 12 ? '上午' : h < 18 ? '下午' : '晚上';
  const today = Number.isFinite(now) && md(now) === mdOf(e.time_taipei);
  return `${today ? (part === '晚上' ? '今天晚上' : `今天${part}`) : `${mdOf(e.time_taipei)} ${part}`} ${h > 12 ? h - 12 : h}:${e.time_taipei.slice(14, 16)}`;
};
/** v138: 「下一次」 (still to come, next 21 days, at most 3) + 「已公布，還沒算進來」 lines, by the phone clock. */
export function nextHtml(D, opts = {}) {
  const now = opts.now, R = releases(D, now, opts.ev);
  const next = R.filter(e => e.st === 'before' && (now == null || releaseMs(e) <= now + 21 * DAY)).slice(0, 3);
  const after = R.filter(e => e.st === 'after'), done = R.filter(e => e.st === 'done');
  let t = '';
  for (const e of after) t += `<p class="small"><strong>剛公布</strong>：${when(e, now)} ${KIND[e.kind]}已經公布，那一晚動多少要到 <strong>${md(closeMs(e))} 早上 8 點收盤</strong>才算數，建議也是那時才會反映。半夜的漲跌先不用跟。</p>`;
  if (done.length) t += `<p class="small muted">${done.map(e => `${mdOf(e.time_taipei)} ${KIND[e.kind]}`).join('、')}那一晚已經過了，但這張卡的資料只到 ${mdOf(D.last_close_taipei)} 早上 8 點收盤，<strong>還沒算進來</strong>；那晚的漲跌可以看首頁和「最近大漲大跌的原因」。</p>`;
  if (next.length) {
    const bothBig = next.every(e => bigger(D, 'BTC', e.kind) && bigger(D, 'ETH', e.kind));
    t += `<p class="small"><strong>下一次</strong>：${next.map(e => `${when(e, now)} ${KIND[e.kind]}`).join('、')}。${bothBig ? '這幾種公布過去（2019–2023 和 2024 年起都）比平常晚上動得大，' : ''}事前只知道「那晚可能動比較大」，不知道往哪邊；建議照樣看早上 8 點收盤。</p>`;
  }
  return t;
}

export function card(D, opts = {}) {
  const id = 'relnight', h2 = '數據公布那一晚：要半夜看盤嗎？';
  if (!valid(D)) return `<section class="card" id="${id}"><h2>${h2}</h2><p class="muted small">資料讀不到，稍後再試。</p></section>`;
  const kinds = ['FOMC', 'CPI', 'NFP'];
  const row = k => {
    const b = A(D, 'BTC', 'OOS', k), e = A(D, 'ETH', 'OOS', k);
    const tag = c => bigger(D, c, k) ? '' : '<sup>*</sup>';
    return `<tr><td>${KIND[k]}</td><td>${b.event.n}</td><td>${pc1(b.event.med_abs)}（${pc1(b.control.med_abs)}）${tag('BTC')}</td><td>${pc1(e.event.med_abs)}（${pc1(e.control.med_abs)}）${tag('ETH')}</td><td>${pc0(b.event.big_share)}（${pc0(b.control.big_share)}）</td></tr>`;
  };
  const kb = A(D, 'BTC'), ke = A(D, 'ETH');
  const rec = (D.coins.BTC.recent || []).slice().reverse().map((x, i) => {
    const y = (D.coins.ETH.recent || []).slice().reverse()[i];
    return `<li>${mdOf(x.date)} ${KIND[x.kind] || x.kind}：到早上 8 點 BTC ${sg1(x.night)}、ETH ${y && y.date === x.date ? sg1(y.night) : '—'}</li>`;
  }).join('');
  return `<section class="card" id="${id}"><h2>${h2}</h2>
    <p class="small">建議只用每天<strong>早上 8 點的收盤價</strong>。晚上 8:30／9:30 公布的 CPI、非農就業，要到<strong>隔天早上 8 點</strong>收盤才算進去（約 10～11 小時後）；半夜 2:00／3:00 的聯準會利率決議，<strong>當天早上 8 點</strong>就算進去（約 5～6 小時後）。首頁「本週要注意」公布過了會標「已公布」和哪天早上的建議才會算進去。</p>
    <p><strong>結論</strong>：${headLine(D)}</p>
    ${latestHtml(D, opts)}
    <div class="tbl-wrap"><table class="small"><thead><tr><th>2024 年起</th><th>次數</th><th>BTC 一般動（平常晚上）</th><th>ETH 一般動（平常晚上）</th><th>BTC 動 3% 以上（平常）</th></tr></thead><tbody>${kinds.map(row).join('')}</tbody></table></div>
    <p class="small">「一般動」＝公布前最後一個整點到隔天早上 8 點收盤，漲或跌的幅度取中間值；括號是沒有公布的晚上、同一個時段。<sup>*</sup>＝這一種公布 2019–2023 和 2024 年起沒有都明顯比較大，可能只是運氣。三種合起來：BTC ${pc1(kb.event.med_abs)} vs 平常 ${pc1(kb.control.med_abs)}、ETH ${pc1(ke.event.med_abs)} vs ${pc1(ke.control.med_abs)}（2024 年起 ${kb.event.n} 次）。</p>
    <p class="small"><strong>第一個反應會不會變？</strong>公布後一兩個小時先往哪邊走（至少動 0.5%），到早上 8 點收盤還是同一邊：BTC ${pc0(kb.event.keep_share)}（平常晚上 ${pc0(kb.control.keep_share)}）、ETH ${pc0(ke.event.keep_share)}（平常 ${pc0(ke.control.keep_share)}）。也就是大約四次有三次方向不變、一次反過來，跟平常晚上差不多；半夜看到的方向不保證早上還在。</p>
    ${rec ? `<details><summary class="small">最近 ${D.coins.BTC.recent.length} 次公布那一晚</summary><ul class="small">${rec}</ul></details>` : ''}
    <p class="small"><strong>對你來說</strong>：建議不會在半夜變，公布那一晚不用守著看。過去「盤中碰到翻轉價就先買」沒有比等早上 8 點收盤好（「盤中已經漲過翻轉價」那張卡），「公布前先不動」也沒有比較好（上面那張）。如果擔心公布那晚跳得大，比較好的做法是一開始把打算放的錢調少一點。這張卡只是描述過去，不是訊號，不改建議。</p>
    <p class="small muted">算法：Binance 每小時收盤價；公布時間＝美國勞工統計局、聯準會的排程（同「本週要注意」）；2019–2023 ${A(D, 'BTC', 'IS').event.n} 次、2024 年起 ${kb.event.n} 次。「不像是運氣」＝隨機抽同時段的平常晚上 5,000 次比較，兩段時間都 p &lt; 0.05（2024 年起 BTC p ${kb.p_ratio.toFixed(4)}、ETH p ${ke.p_ratio.toFixed(4)}）。定義在算任何數字前先寫好並記錄（412cb04）。每週一自動重算，資料到 ${mdOf(D.last_close_taipei)} 早上 8 點收盤；公布後到下次重算之間的那一晚，上面會先寫「還沒算進來」。過去的結果不保證未來。</p>
  </section>`;
}
