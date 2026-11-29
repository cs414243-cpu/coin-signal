// v9: 預測新鮮度與紀錄可信度 — pure functions + one on-device chain check (no DOM writes, same-origin fetch only).
// Build-time facts come from forecast/trust_export.py → data/trust.json (verified with forecast/common.py).
export const RUN_GRACE_MS = 3600000;   // daily.sh runs 08:20 Taipei (00:20 UTC); count a day as missed only after 09:00 Taipei
export const LEDGER_FILES = ['forecasts.jsonl', 'scores.jsonl', 'paper.jsonl', 'events.jsonl'];
const DAY = 86400000;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const dnum = s => Date.parse(s + 'T00:00:00Z') / DAY;
const ymd = n => new Date(n * DAY).toISOString().slice(0, 10);
/** candle date D closes at D+1 08:00 Taipei → "M/D" of that morning */
export const closeMD = s => { const d = new Date(s + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + 1); return `${d.getUTCMonth() + 1}/${d.getUTCDate()}`; };
const ntd = x => 'NT$' + Math.round(x).toLocaleString('en-US');
const spct = (x, d = 2) => `${x > 0 ? '+' : x < 0 ? '−' : ''}${Math.abs(x * 100).toFixed(d)}%`;
const tpe = t => new Intl.DateTimeFormat('zh-TW', { timeZone: 'Asia/Taipei', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(t)) + '（台北）';

/** Latest candle date the daily run should have forecast by `now` (ms). After 09:00 Taipei on day X it is X−1 (UTC). */
export function expectedAsof(now) { return ymd(Math.floor((now - RUN_GRACE_MS) / DAY) - 1); }

/** Freshness of the forecast the top card shows. level: null (fresh) | 'yellow' (1 day missed) | 'red' (≥ 2). */
export function staleness(asof, now) {
  if (!asof) return { level: 'red', missed: null, expected: expectedAsof(now) };
  const exp = expectedAsof(now), missed = Math.max(0, Math.round(dnum(exp) - dnum(asof)));
  return { level: missed >= 2 ? 'red' : missed === 1 ? 'yellow' : null, missed, expected: exp };
}

/** One plain line for the top card, or '' when everything is fine. */
export function topLine(live, trust, now, dev) {
  const asof = live?.coins?.BTC?.asof || live?.coins?.ETH?.asof;
  if ((trust && trust.chain_ok === false) || dev?.ok === false) return `<p class="stale stale-red" id="fc-stale">⛔ 預測紀錄檢查沒通過，先別照做。</p>`;
  const s = staleness(asof, now);
  if (!s.level) return '';
  const n = s.missed === null ? '多' : s.missed;
  return `<p class="stale stale-${s.level}" id="fc-stale" data-level="${s.level}" data-missed="${s.missed ?? ''}">${s.level === 'red' ? '⛔' : '⚠️'} 預測資料已 ${n} 天沒更新，先別照做${asof ? `（下面還是 ${closeMD(asof)} 早上的建議）` : ''}。</p>`;
}

/** v102: the earliest-review sentence, corrected for days the ledger actually missed (missed days are never back-filled). */
export function gapText(V, need) {
  const G = V?.gap_adjusted;
  if (!G || !(G.missing_n > 0)) return `照每天記錄、不缺日，最早要等第 ${need} 天（${esc(V.last_needed_asof)}）的預測在 ${esc(V.scored_by)} 收盤（台北 ${closeMD(V.scored_by)} 08:00）到期之後的週檢討。`;
  const md = s => { const d = new Date(s + 'T00:00:00Z'); return `${d.getUTCMonth() + 1}/${d.getUTCDate()}`; };
  return `因為中間缺了 ${G.missing_n} 天（沒跑的日子事後不能補記），第 ${need} 天的預測要到 ${esc(G.last_needed_asof)} 才會有（假設 ${esc(G.assumes_no_more_gaps_after)} 之後不再缺日），${esc(G.scored_by)} 收盤（台北 ${closeMD(G.scored_by)} 08:00）到期；所以最早是 <strong>${md(G.earliest_review)}（週一）09:00 的檢討</strong>才可能換冠軍——${G.delay_weeks > 0 ? `比不缺日時（${md(G.earliest_review_no_gap)}）晚了 ${G.delay_weeks} 週` : `跟不缺日時同一天，還沒被延後`}；之後${G.slack_days > 0 ? `再缺 ${G.slack_days + 1} 天以上` : '只要再缺 1 天'}就會再晚一週。`;
}

/** v103: 每天幾點更新好 — R = trust.json forecasts.runs (ledger created_at, Taipei). '' when missing. */
export function runLine(R) {
  if (!R || !(R.n_mornings > 0) || !Array.isArray(R.rows)) return '';
  const md = s => { const d = new Date(s + 'T00:00:00Z'); return `${d.getUTCMonth() + 1}/${d.getUTCDate()}`; };
  const ok = R.n_written - (R.n_late || 0);
  const times = R.earliest ? (R.earliest === R.latest ? `都在 ${R.earliest}` : `在 ${R.earliest}～${R.latest} 之間（中間 ${R.median}）`) : '';
  const late = R.n_late > 0 ? `；${R.n_late} 次晚到 09:00 以後才寫好` : '';
  const miss = R.n_missed > 0 ? `；<strong>${R.n_missed} 個早上沒有更新</strong>（${R.missed_mornings.map(md).join('、')}，${R.n_missed > 1 ? '那幾天' : '那天'}的每日預測沒跑成，事後不能補記）` : '，沒有漏掉';
  const tip = R.latest && R.latest < '09:00' ? `所以早上 ${R.latest.slice(0, 2) === '08' && R.latest < '08:40' ? '8:40' : '9:00'} 以後打開，看到的應該就是當天的建議（網站要等 GitHub 更新，可能再晚幾分鐘）；` : '';
  return `<p id="trust-runs"><strong>每天幾點更新好：</strong>最近 ${R.n_mornings} 個早上（${md(R.rows[0]?.morning || R.from_asof)}～${md(R.rows[R.rows.length - 1]?.morning || R.to_asof)}），${ok} 次${times}寫進帳本${late}${miss}。${tip}到 9:00 還是前一天的，首頁會出現黃色提醒「先別照做」。<span class="muted small">（時間是帳本每筆自己記的寫入時間，台北時間。）</span></p>`;
}

async function sha256hex(str) {
  const b = await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(str));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
}
/** Re-check a hash-chained JSONL file exactly like forecast/common.py verify_chain: hash = sha256(prev_hash + canon(row without hash)).
 *  Rows are canonical JSON with sorted keys, so canon(row without hash) is the raw line with the "hash" member cut out
 *  (no float re-serialisation needed). */
export async function verifyChainText(text) {
  let prev = '0'.repeat(64), n = 0;
  const lines = text.split('\n').filter(l => l.trim());
  for (const line of lines) {
    n++;
    let r; try { r = JSON.parse(line); } catch { return { ok: false, rows: n, bad_line: n, why: 'JSON' }; }
    const h = r.hash, cut = `"hash":"${h}"`;
    let body = line.includes(cut + ',') ? line.replace(cut + ',', '') : line.replace(',' + cut, '');
    if (typeof h !== 'string' || body === line || r.prev_hash !== prev || await sha256hex(prev + body) !== h) return { ok: false, rows: n, bad_line: n, why: 'hash' };
    prev = h;
  }
  return { ok: true, rows: lines.length, last_hash: lines.length ? prev : null };
}
/** Fetch the published ledger (same origin, ./ledger/*.jsonl) and verify every chain on this phone. */
export async function verifyOnDevice(fetchFn = fetch, base = 'ledger/') {
  const out = {};
  for (const f of LEDGER_FILES) {
    try {
      const r = await fetchFn(base + f, { cache: 'no-cache' });
      if (!r.ok) return { ok: null, why: `${f} HTTP ${r.status}` };
      out[f] = await verifyChainText(await r.text());
    } catch (e) { return { ok: null, why: `${f} ${e.message || e}` }; }
  }
  return { ok: Object.values(out).every(x => x.ok), files: out };
}

/** v73: 「已評分 N 筆」是所有方法合計；第一次對答案（11/18）起和成績單的「冠軍 n 筆」會不一樣，說清楚兩個數字的關係。 */
export function scoredSplit(T, F) {
  const n = T?.scores?.n || 0, nc = T?.scores?.n_champion;
  if (!n || nc == null) return '';
  const m = Object.keys(F?.by_model || {}).length, c = (F?.coins || []).length;
  return `（${m ? `${m} 個方法` : '所有方法'}${c ? `、${c} 個幣` : ''}合計；其中現在用的方法 ${nc} 筆，就是「預測成績單」的那 ${nc} 筆）`;
}
const ROLE_ZH = { champion: '照建議（冠軍）', reference: '一直抱著（基準）', challenger: '挑戰者', retired: '已退休' };
/** 進階 card. T = trust.json, live = live.json, dev = verifyOnDevice() result (or undefined while running). */
export function trustCard(T, live, now, dev) {
  if (!T) return `<section class="card" id="trust"><h2>預測新鮮度與紀錄可信度</h2><p class="small muted">紀錄檢查資料（data/trust.json）暫時讀不到。</p></section>`;
  const F = T.forecasts, V = T.verification, files = T.files;
  const asof = live?.coins?.BTC?.asof || live?.coins?.ETH?.asof, s = staleness(asof, now);
  const fresh = !asof ? '讀不到預測資料' : s.level ? `<span class="warn-inline">晚了 ${s.missed} 天</span>（最新是 ${esc(asof)} 收盤＝台北 ${closeMD(asof)} 08:00；現在應該要有 ${esc(s.expected)} 的預測）` : `正常（最新是 ${esc(asof)} 收盤＝台北 ${closeMD(asof)} 08:00 的預測；下一次約在 ${closeMD(ymd(dnum(s.expected) + 1))} 08:20 產生）`;
  const ok = b => b ? '✅ 通過' : '❌ 沒通過';
  const fileRows = Object.entries(files).map(([n, x]) => `<tr><th>${esc(n)}</th><td>${x.rows}</td><td>${ok(x.ok)}${x.error ? `<div class="muted small">${esc(x.error)}</div>` : ''}</td><td>${dev?.files?.[n] ? `${ok(dev.files[n].ok)}${dev.files[n].ok && dev.files[n].last_hash !== x.last_hash ? '<div class="muted small">最後雜湊和建置時不同（帳本已更新）</div>' : ''}` : '—'}</td><td><code>${x.last_hash ? esc(x.last_hash.slice(0, 12)) + '…' : '—'}</code></td></tr>`).join('');
  const devLine = dev === undefined ? '這支手機正在自己重算一次雜湊鏈…' : dev.ok === true ? '✅ 這支手機剛剛自己重算了公開帳本的雜湊鏈，全部相符。' : dev.ok === false ? '❌ 這支手機重算公開帳本時發現不相符，先別照做。' : `這支手機這次沒辦法自己重算（${esc(dev.why || '讀不到帳本檔')}），只能看建置時的結果。`;
  const dayN = F.first_asof ? Math.max(0, Math.round(Math.max(dnum(s.expected), asof ? dnum(asof) : -Infinity) - dnum(F.first_asof)) + 1) : 0;   // v64: 08:20–09:00 新預測已出來時，跟成績單同一天數
  const need = V.min_live_days;
  const verif = F.first_asof
    ? `從 ${esc(F.first_asof)} 收盤開始記錄，今天是第 <strong>${Math.min(dayN, 9999)}</strong> 天／需要 ${need} 天（${V.min_weeks} 週）。帳本實際有 ${F.n_days} 天的預測${F.missing_days.length ? `，中間缺 ${F.missing_days.length} 天（${F.missing_days.map(esc).join('、')}）` : '，中間沒有缺日'}。每個預測 7 天後才能對答案：第一批 ${esc(V.first_score_due)} 收盤到期，目前已評分 ${T.scores.n} 筆${scoredSplit(T, F)}。換冠軍的規則要每個幣都有 ≥ ${need} 天「已評分」的預測，${gapText(V, need)}`
    : '尚無實盤紀錄。';
  const P = T.paper, role = Object.fromEntries((T.models_frozen?.models || []).map(m => [m.key, ROLE_ZH[m.status] || m.status]));
  const paper = P && Object.keys(P.models).length ? `<div class="scroll"><table class="bt"><thead><tr><th>虛擬投資（NT$${(P.start_twd / 1e4).toFixed(0)} 萬起）</th><th>目前</th><th>報酬</th><th>累計成本</th><th>期間</th></tr></thead><tbody>${Object.entries(P.models).map(([k, x]) => `<tr${k === T.champion ? ' class="hl"' : ''}><th>${esc(role[k] || '模型')}<div class="muted small">${esc(k)}</div></th><td>${ntd(x.equity)}</td><td>${spct(x.ret)}</td><td>${ntd(x.cum_cost)}</td><td>${esc(x.start)}～${esc(x.end)}（${x.rows} 天）</td></tr>`).join('')}</tbody></table></div>
    <p class="small muted">第一天的虧損就是買進的手續費和台幣溢價（還沒有價格變動）。</p>` : '<p>虛擬投資：尚無實盤紀錄。</p>';
  return `<section class="card" id="trust"><h2>預測新鮮度與紀錄可信度</h2>
    <p><strong>新鮮度：</strong>${fresh}。晚 1 天首頁會出現黃色提醒、晚 2 天以上變紅色，都寫「先別照做」。</p>
    ${runLine(F.runs)}
    <p><strong>雜湊鏈：</strong>${T.chain_ok ? '✅ 建置時驗證通過' : '❌ 建置時驗證沒通過'}（用每日預測同一套檢查 <code>forecast/common.py</code> 的 <code>verify_chain</code>＋<code>verify_forecast_frames</code>）；${T.frames.ok ? '每筆預測的計算框架雜湊都符合' : `框架雜湊不符：${esc(T.frames.error || '')}`}；${T.models_frozen.ok ? `${T.models_frozen.n} 個模型的程式碼都和登記時的 sha256 相同（凍結，沒被改過）` : '❌ 有模型程式碼和登記時不同'}。</p>
    <p id="trust-dev">${devLine}</p>
    <div class="scroll"><table class="bt"><thead><tr><th>帳本檔</th><th>筆數</th><th>建置時</th><th>這支手機</th><th>最後雜湊</th></tr></thead><tbody>${fileRows}</tbody></table></div>
    <p><strong>已記錄的實盤預測：</strong>${F.n} 筆（${Object.keys(F.by_model).length} 個模型 × ${F.coins.length} 個幣 × ${F.n_days} 天），其中冠軍 ${esc(T.champion)} ${F.n_champion} 筆。第一筆寫入於 ${F.first_created_at ? tpe(Date.parse(F.first_created_at)) : '—'}，最新一筆 ${F.last_created_at ? tpe(Date.parse(F.last_created_at)) : '—'}。</p>
    <p><strong>8 週驗證：</strong>${verif}</p>
    ${paper}
    <p class="small muted">資料：<code>forecast/trust_export.py</code> → <code>data/trust.json</code>，產生於 ${tpe(Date.parse(T.generated_at))}；每天 <code>daily.sh</code>、每週 <code>weekly.sh</code> 會重產並一起發布。手機上的重算只讀公開的 <code>ledger/*.jsonl</code>，用的是同一個公式（sha256(上一筆雜湊＋這一筆內容)）；它只能證明「發布後沒被改」，不能證明寫入當時的數字正確。</p>
  </section>`;
}
