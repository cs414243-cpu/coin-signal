// v14: 「試過但沒通過的訊號」 — every candidate signal tested against the champion and why it was rejected.
// Pure functions (no DOM, no fetch). Data: data/tested_signals.json (backtest/tested_signals.py, read-only copy of
// forecast/proposals/proto_*_results.json). Lives only in 進階; the homepage is not touched.
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const md = s => { const m = /^(\d{4})-(\d\d)-(\d\d)/.exec(s || ''); return m ? `${+m[2]}/${+m[3]}` : '—'; };
export const GROUPS = [['news', '新聞和研究常提到的指標'], ['tweak', '調整目前規則的細節'], ['new', '剛測完、白話說明整理中']];   // v15: 'new' = generic rows

export function itemHtml(s) {
  return `<li class="ts-item" data-id="${esc(s.id)}" data-topic="${esc(s.topic || s.group || '')}"><p class="ts-head"><strong>${esc(s.name)}</strong> <span class="badge v-none">${esc(s.verdict)}</span></p>
    <p class="small">${esc(s.what)}</p>
    <p class="small">${esc(s.result_text)}<strong>${esc(s.judge_text)}</strong></p>
    <p class="small muted">為什麼沒通過：${esc(s.why)}（${md(s.tested_on)} 測試）</p></li>`;
}

export function holdHtml(T) {
  const H = T?.hold_less || [];
  if (!H.length && !T?.prob50) return '';
  const hold = H.length ? `<h3 class="sub">一再出現的發現：少放一點，結果差不多（未證實，不是建議）</h3>
    <ul class="facts small">${H.map(h => `<li>${esc(h.text)}</li>`).join('')}</ul>
    <p class="small">好幾個「更聰明的風控」最後打不過「同樣的規則、只是少放一點」。少放一點就是跌得少、也賺得少，夏普幾乎一樣，差距可能只是運氣。這不是新的訊號，也沒有經過 8 週實測，<strong>不是叫你改比例</strong>；要不要少放，看你自己能承受多大的跌幅。</p>` : '';
  const p = T?.prob50;
  const p50 = p ? `<p class="small">另一個一再出現的發現：沒有任何版本的一週上漲機率勝過「一律猜 50%」（冠軍的誤差 ${p.champ_brier.toFixed(5)}，一律猜 50% 是 ${p.const50_brier.toFixed(5)}）。所以首頁寫「約一半一半，無法預測」。</p>` : '';
  return `<div class="ts-note">${hold}${p50}</div>`;
}

export function testedCard(T, note = '') {   // v111: note = OF.testedNote() (回測比較好看，為什麼還是不採用？)
  if (!T || !Array.isArray(T.signals) || !T.signals.length) return '<section class="card" id="tested"><h2>試過但沒通過的訊號</h2><p class="small">資料暫時讀不到。</p></section>';
  const n = T.signals.length, rej = T.signals.filter(s => s.verdict === '沒通過').length;
  const groups = GROUPS.map(([g, title]) => {
    const xs = T.signals.filter(s => s.group === g);
    return xs.length ? `<div class="ts-grp" data-grp="${g}"><h3 class="sub">${title}</h3><ul class="ts-list">${xs.map(itemHtml).join('')}</ul></div>` : '';
  }).join('');
  const early = T.earlier_ideas?.length ? `<h3 class="sub">更早用大漲跌資料檢查過的說法（也沒有用）</h3>
    <ul class="facts small">${T.earlier_ideas.map(e => `<li>${esc(e.idea)}：${esc(e.why)}</li>`).join('')}</ul>` : '';
  return `<section class="card" id="tested"><h2>試過但沒通過的訊號</h2>
    <p class="small">這些都是新聞或研究常提到、聽起來有道理的訊號。每一個都和目前的預測規則（冠軍）比過：先只用 2022–23 年的資料事先選好版本，再看 <strong>2024 年起</strong>（選的時候沒看過的期間，BTC＋ETH 合計）的結果。</p>
    <p class="ts-sum"><strong>共 ${n} 個，${rej} 個沒通過${n > rej ? `，${n - rej} 個說明整理中` : ''}，0 個採用。</strong>看到這些標題時，不用為了它們調整買賣。</p>
    ${note || ''}
    ${searchHtml(T)}
    ${groups}
    ${holdHtml(T)}
    ${early}
    <p class="small muted">怎麼看：夏普＝每承擔一份波動換到多少報酬，越高越好；最大跌幅＝從高點最多跌掉多少；上漲機率誤差（Brier）越小越好；「比冠軍好的把握」是把過去的週重新抽樣估出來的。括號裡是冠軍同期的數字。一個新版本要取代冠軍，必須事先登記、在選模期間過關，再通過 8 週實測；這裡沒有任何一個被註冊成模型。</p>
    <p class="small muted">數字全部直接讀自 <code>${esc(T.source)}</code>，由 <code>backtest/tested_signals.py</code> 產生 <code>data/tested_signals.json</code>（最新一次測試 ${md(T.as_of)}）。只是研究紀錄，不是投資建議。</p></section>`;
}

// v104: 「看到新聞說 X，要理嗎？」— search box + topic chips over the same rows (filtering only; nothing is recomputed,
// no row text or number changes, the homepage is untouched). 108 rows were one long scroll on a phone; with a keyword or a
// topic only the matching plain answers stay visible. Pure functions here; app.js only toggles `hidden`.
// Why: Iyengar & Lepper 2000 JPSP 79(6):995–1006 (doi 10.1037/0022-3514.79.6.995, too many options lowers use);
// Agnew & Szykman 2005 J. Behav. Finance 6(2):57–70 (doi 10.1207/s15427579jpfm0602_2, information overload in investing).
/** Normalise for matching: full-width → half-width (NFKC), lower case, drop spaces and common punctuation. */
export const norm = q => String(q ?? '').normalize('NFKC').toLowerCase().replace(/[\s「」『』（）()【】、，。,.!?！？:：;；"'“”‘’\-－—_/／]+/g, '');
/** Common news words → words that actually appear in the rows (so 「降息」 finds the FOMC/利率 rows). Matching only. */
export const ALIASES = [
  [['降息', '升息', '利率決議', '鮑爾', 'fed', 'fomc', '聯準會', '央行'], ['聯準會', 'fomc', '利率決議', '實質利率']],
  [['非農', '就業', '失業', '裁員', '勞動'], ['失業', '勞動', '非農']],
  [['cpi', '通膨', '通脹', '物價'], ['cpi', '通膨']],
  [['衰退', '景氣'], ['衰退', '薩姆', '殖利率曲線', '倒掛', '景氣']],
  [['關稅', '川普', '戰爭', '地緣', '政策'], ['政策不確定性', '地緣政治']],
  [['巨鯨', '大戶', '鯨魚'], ['大戶', '老幣', '有錢的地址']],
  [['恐慌', '恐懼', '貪婪', 'vix'], ['恐慌', '恐懼', 'vix']],
  [['槓桿', '爆倉', '清算', '合約', '資金費率'], ['槓桿', '永續合約', '借錢', '資金費率']],
  [['山寨', '山寨季', 'altcoin', '分化'], ['山寨', '各走各的']],
  [['etf', '貝萊德', 'blackrock', '資金流'], ['etf', '流入流出']],
  [['微策略', 'mstr', 'strategy', 'coinbase', '概念股'], ['mstr', 'coinbase', '概念股']],
  [['黃金', '數位黃金', '金價'], ['黃金', '金價']],
  [['美股', '那斯達克', '標普', 'sp500', '股市'], ['美股', 's&p', '股市']],
  [['台幣', '新台幣', '匯率', '外資'], ['台幣', '匯率']],
  [['黃金交叉', '死亡交叉', 'macd', '技術分析', 'k線', '看線', '指標'], ['死亡交叉', 'macd', '技術訊號', 'k 棒']],
  [['駭客', '被駭', '被盜'], ['被駭', '被盜', '駭客']],
  [['迷因', '狗狗幣', 'doge', 'meme'], ['迷因', 'doge', '狗狗幣']],
  [['穩定幣', 'usdt', 'usdc', '泰達'], ['穩定幣', 'usdt', 'usdc']],
  [['減半', '四年週期', '週期'], ['減半', '週期']],
  [['礦工', '算力', '挖礦'], ['礦工', '算力', '挖礦']],
  [['鏈上', '地址', '交易所流入'], ['鏈上', '地址', '交易所流入']],
].map(([ks, vs]) => [ks.map(norm), vs.map(norm)]);
const hay = s => norm([s.name, s.what, s.why, s.result_text].join(' '));
const termsOf = q => String(q ?? '').normalize('NFKC').split(/[\s,，、]+/).map(norm).filter(Boolean);
/** Does one row match every term (a term matches itself or any alias of a news word it contains)? */
/** Alias targets for one term: groups whose news word equals the term; if none, the group with the longest news word
 *  contained in the term (so 「黃金交叉」 uses the chart group, not 「黃金」). */
export function aliasTargets(t) {
  const ex = ALIASES.filter(([ks]) => ks.includes(t));
  if (ex.length) return ex.flatMap(([, vs]) => vs);
  let best = null, bl = 1;
  for (const [ks, vs] of ALIASES) for (const k of ks) if (k.length > bl && t.includes(k)) { best = vs; bl = k.length; }
  return best || [];
}
export function rowMatches(s, q) {
  const h = hay(s);
  return termsOf(q).every(t => h.includes(t) || aliasTargets(t).some(v => h.includes(v)));
}
/** ids of rows that match the keyword (empty = all) and the topic ('' = all). */
export function matchIds(T, q = '', topic = '') {
  return (T?.signals || []).filter(s => (!topic || (s.topic || s.group) === topic) && (!termsOf(q).length || rowMatches(s, q))).map(s => s.id);
}
/** Topic chips with counts (only topics that have rows). */
export function topicCounts(T) {
  const L = (T?.topics || []).map(t => ({ ...t, n: (T.signals || []).filter(s => s.topic === t.key).length })).filter(t => t.n > 0);
  const nNew = (T?.signals || []).filter(s => s.topic === 'new' || !s.topic).length;
  return nNew ? [...L, { key: 'new', label: '剛測完、說明整理中', n: nNew }] : L;
}
/** The plain line under the box. */
export function resultLine(T, q = '', topic = '') {
  const n = (T?.signals || []).length, ids = matchIds(T, q, topic), qs = String(q ?? '').trim();
  const tl = topic ? (topicCounts(T).find(t => t.key === topic)?.label || topic) : '';
  if (!qs && !topic) return `全部 ${n} 個都列在下面。打一個關鍵字或點一個主題，只留下相關的。`;
  const what = [qs ? `「${esc(qs)}」` : '', tl ? `主題「${esc(tl)}」` : ''].filter(Boolean).join('＋');
  if (!ids.length) return `沒有找到${what}。代表這個說法<strong>還沒有測過</strong>——不代表它有用，也不代表沒用。首頁建議只看價格趨勢和波動，不會因為這類新聞改變。`;
  const allRej = ids.every(id => T.signals.find(s => s.id === id)?.verdict === '沒通過');
  return `找到 ${ids.length} 個（${what}，全部 ${n} 個）：${allRej ? '都沒有通過' : '都沒有採用'}，${ids.length > 1 ? '它們' : '它'}出現時不需要因此改變買賣。`;
}
export function searchHtml(T) {
  if (!T?.signals?.length) return '';
  const chips = topicCounts(T).map(t => `<button type="button" class="ts-chip" data-topic="${esc(t.key)}" aria-pressed="false">${esc(t.label)} <span class="muted">${t.n}</span></button>`).join('');
  return `<div class="ts-find"><h3 class="sub">看到新聞說「X 出現了，幣要漲／跌」？先查一下</h3>
    <input type="search" id="ts-q" class="ts-q" enterkeyhint="search" autocomplete="off" placeholder="例：降息、ETF、資金費率、山寨幣" aria-label="搜尋試過的訊號">
    <div class="ts-chips">${chips}</div>
    <p class="small" id="ts-res" aria-live="polite">${resultLine(T)}</p></div>`;
}
