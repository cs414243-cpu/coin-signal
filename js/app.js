import { buildRows, completedOnly, rulePositions, analog, STATE, FEATURES, DAY } from './signals.js';
import { fetchCandles, fetchCheck, fetchFunding, fetchFng, fetchSpot, fetchPrices, fetchTicker, CANDLE_ORDER, PAIR } from './data.js';
import * as RL from './reliability.js';
import * as DX from './decision.js';
import { weekCard, eventsCard, weekLine } from './events.js';
import * as FL from './flips.js';
import * as OC from './outcomes.js';
import * as WR from './weekrisk.js';
import * as TR from './trust.js';
import * as FR from './fresh.js';
import * as PU from './pup.js';
import * as JR from './journal.js';
import * as ID from './intraday.js';
import * as EE from './earlyentry.js';   // v77
import * as TS from './tested.js';
import * as TB from './tradeband.js';
import * as BN from './binance.js';   // v121: 在幣安怎麼做
import * as PX from './price.js';   // v122: 即時價格（公開行情、不需金鑰）
import * as RB from './robust.js';
import * as CH from './closehour.js';
import * as OF from './overfit.js';
import * as GD from './guard.js';
import * as XS from './xsrc.js';
import * as SP from './spells.js';
import * as NM from './nextmove.js';
import * as SN from './scorenoise.js';
import * as PL from './paperlog.js';
import * as PC from './preclose.js';
import * as FD from './flipdrift.js';
import * as TP from './trips.js';
import * as UW from './underwater.js';
import * as CSN from './costsens.js';
import * as LD from './ladder.js';
import * as OFL from './offline.js';   // v41
import * as AN from './answers.js';   // v42
import * as MW from './moveweeks.js';   // v45
import * as DB from './dipbuy.js';   // v46
import * as FPM from './fullpath.js';   // v47
import * as CYM from './cashyield.js';   // v48
import * as SAM from './startany.js';   // v49
import * as AG from './advgroups.js';   // v50
import * as PCM from './pupcal.js';   // v51
import * as UPM from './usdtpark.js';   // v52
import * as TWC from './twcost.js';   // v74
import * as RVM from './review.js';   // v53
import * as YRM from './years.js';   // v54
import * as BLM from './blend.js';   // v55
import * as SEM from './splitexit.js';   // v56
import * as CSM from './coinsplit.js';   // v58
import * as SAV from './sameavg.js';   // v59
import * as QC from './quitcost.js';   // v60
import * as LE from './lateentry.js';   // v61
import * as DS from './dipstop.js';   // v62
import * as TPF from './takeprofit.js';   // v71
import * as BEV from './breakeven.js';   // v94
import * as RLG from './rellag.js';   // v72
import * as QX from './quickexit.js';   // v63
import * as ST from './scoretalk.js';   // v64
import * as BC from './bigclues.js';   // v65
import * as PRE from './precursors.js';   // v81 (PC is taken)
import * as TBR from './trackbrief.js';   // v82: 成績單一眼看懂
import * as HL from './health.js';   // v83: 預測方法還正常嗎
import * as XL from './execlag.js';   // v66
import * as TXD from './taxdrag.js';   // v86
import * as CUS from './custody.js';   // v88
import * as ETR from './etfroute.js';   // v89
import * as FT from './fundtiming.js';   // v90
import * as PA from './prepalert.js';   // v97
import * as EW from './eventwait.js';   // v98
import * as RN from './relnight.js';   // v114: 數據公布那一晚（本週要注意跟著手機時間＋進階卡）
import * as SWK from './stockweek.js';   // v99
import * as DDP from './deepdrop.js';   // v91
import * as RBD from './rebound.js';   // v100
import * as BPM from './buyprice.js';   // v101
import * as BSZ from './buysize.js';   // v106
import * as LF from './longflat.js';   // v108
import * as WKC from './weeklycheck.js';   // v92
import * as IPL from './idlepool.js';   // v93
import * as SZU from './sizeup.js';   // v95
import * as DGS from './digest.js';   // v96
import * as LOM from './limitorder.js';   // v87
import * as TWV from './twdview.js';   // v70
import * as PPW from './promopower.js';   // v78
import * as FW from './firstweek.js';   // v79
import * as CAL from './calendar.js';   // v67
import * as BRG from './bandregime.js';   // v68
import * as PEER from './peers.js';   // v75
import * as BK from './backup.js';   // v84
import * as TXS from './textsize.js';   // v85

const $ = s => document.querySelector(s);
const TZ = 'Asia/Taipei';
const fmtTime = t => new Intl.DateTimeFormat('zh-TW', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(t)) + '（台北時間）';
const fmtDate = t => new Intl.DateTimeFormat('zh-TW', { timeZone: TZ, month: 'numeric', day: 'numeric' }).format(new Date(t));
const pct = (x, d = 1) => x === null || x === undefined || Number.isNaN(x) ? '—' : `${x > 0 ? '+' : ''}${(x * 100).toFixed(d)}%`;
const pct0 = (x, d = 0) => x === null || x === undefined || Number.isNaN(x) ? '—' : `${(x * 100).toFixed(d)}%`;
const usd = x => x === null || x === undefined || Number.isNaN(x) ? '—' : '$' + x.toLocaleString('en-US', { maximumFractionDigits: x > 1000 ? 0 : 2 });
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pv = p => p === null || p === undefined || Number.isNaN(p) ? '—' : p < 0.001 ? '< 0.001' : p.toFixed(3);

const VERDICT = { edge: ['有優勢', 'v-edge'], risk: ['只降風險', 'v-risk'], weak: ['不顯著', 'v-weak'], none: ['無優勢', 'v-none'] };
const ORDER = ['ma50', 'ma200', 'mom30', 'fund7', 'fng', 'vol', 'rsi'];

let BT = null, coin = localStorage.getItem('coin') || 'BTC';

function currentValue(key, r) {
  switch (key) {
    case 'ma200': return `價格 ${usd(r.c)}｜200 日均線 ${usd(r.ma200)}（${pct(r.d200)}）`;
    case 'ma50': return `價格 ${usd(r.c)}｜50 日均線 ${usd(r.ma50)}（${pct(r.d50)}）`;
    case 'mom30': return `過去 30 天 ${pct(r.mom30)}`;
    case 'fund7': return Number.isNaN(r.fund7) ? '資金費率暫時抓不到' : `年化 ${pct(r.fund7)}（每 8 小時約 ${(r.fund7 / 1095 * 100).toFixed(4)}%）`;
    case 'fng': return Number.isNaN(r.fng) ? '指數暫時抓不到' : `${r.fng} 分（0 = 極度恐懼，100 = 極度貪婪）`;
    case 'vol': return `30 日年化波動 ${pct0(r.vol30)}，高於過去一年 ${pct0(r.volpct)} 的日子`;
    case 'rsi': return `RSI ${Number.isNaN(r.rsi14) ? '—' : r.rsi14.toFixed(1)}`;
  }
}

function stateRow(st, label, base, name) {
  if (!st || !st.n || st.n < 20) return `<tr><td>${esc(name)}</td><td colspan="4">樣本太少</td></tr>`;
  const sig = st.up_p < 0.05;
  return `<tr><td>${esc(name)}</td><td>${pct0(st.up)}<span class="muted">（基準 ${pct0(base)}）</span></td><td>${pct(st.median)}</td><td>${st.n}<span class="muted">／約 ${st.n_eff} 週</span></td><td class="${sig ? 'sig' : 'nsig'}">${pv(st.up_p)}</td></tr>`;
}

function btTable(b) {
  const row = (lab, x) => !x ? '' : `<tr><th>${lab}<div class="muted small nowrap">${x.start.slice(0, 7)}～${x.end.slice(0, 7)}</div></th>
    <td>${pct(x.strat.cagr)}<div class="muted small">持有 ${pct(x.bh.cagr)}</div></td>
    <td>${x.strat.sharpe.toFixed(2)}<div class="muted small">持有 ${x.bh.sharpe.toFixed(2)}</div></td>
    <td>${pct(x.strat.maxdd, 0)}<div class="muted small">持有 ${pct(x.bh.maxdd, 0)}</div></td>
    <td>${x.hit_long_up === null ? '—' : pct0(x.hit_long_up)}<div class="muted small">基準 ${pct0(x.base_up)}</div></td>
    <td class="${x.sharpe_boot_p < 0.05 ? 'sig' : 'nsig'}">${pv(x.sharpe_boot_p)}</td></tr>`;
  return `<div class="scroll"><table class="bt"><thead><tr><th>期間</th><th>年化報酬</th><th>夏普值</th><th>最大跌幅</th><th>持有週上漲率</th><th>p 值</th></tr></thead>
    <tbody>${row('樣本外', b.oos)}${row('樣本內', b.is)}${row('全期', b.full)}</tbody></table></div>
    <p class="small muted">樣本外週數 ${b.oos?.n_weeks ?? '—'}，持有部位 ${pct0(b.oos?.strat.exposure)} 的時間，每年進出約 ${b.oos?.strat.trades_per_yr ?? '—'} 次。報酬已扣每次進出 0.15%（手續費加滑價）。p 值是「夏普值其實沒贏過持有」的機率（區塊自助法），小於 0.05 才算顯著。</p>`;
}

function signalCard(key, sig, r, pos) {
  const state = STATE[key](r);
  const [vtxt, vcls] = VERDICT[sig.verdict.level];
  const st = sig.states;
  const cur = state ? `<tr class="cur"><td colspan="5">現在：<strong>${esc(sig.labels[state])}</strong></td></tr>` : '';
  const curRows = state ? [['全期', st.full], ['樣本內', st.is], ['樣本外', st.oos]].map(([n, t]) => stateRow(t.states[state], sig.labels[state], t.base_up, n)).join('') : '';
  const allStates = Object.keys(sig.labels).map(s => stateRow(st.full.states[s], sig.labels[s], st.full.base_up, sig.labels[s])).join('');
  const posTxt = pos === null ? '—' : pos ? '規則：持有' : '規則：空手';
  const oosSame = state && st.is.states[state]?.up_diff !== undefined && st.oos.states[state]?.up_diff !== undefined
    ? Math.sign(st.is.states[state].up_diff) === Math.sign(st.oos.states[state].up_diff) : null;
  const warn = sig.verdict.level !== 'edge' ? `<p class="warn">⚠️ ${esc(sig.verdict.text)}</p>` : `<p class="ok">${esc(sig.verdict.text)}</p>`;
  return `<article class="card signal">
    <div class="sig-head"><h3>${esc(sig.name)}</h3><span class="badge ${vcls}">${vtxt}</span></div>
    <p class="value">${currentValue(key, r)}</p>
    <p class="state">${state ? esc(sig.labels[state]) : '資料不足'} <span class="pos ${pos ? 'on' : 'off'}">${posTxt}</span></p>
    ${warn}
    <h4>過去處於「${state ? esc(sig.labels[state]) : '—'}」時，一週後</h4>
    <div class="scroll"><table class="states"><thead><tr><th></th><th>上漲機率</th><th>中位報酬</th><th>樣本</th><th>p 值</th></tr></thead><tbody>${cur}${curRows}</tbody></table></div>
    ${oosSame === false ? '<p class="small warn-inline">樣本內和樣本外的方向相反：這個狀態的「偏多／偏空」不穩定。</p>' : ''}
    <details><summary>規則回測（扣成本，對比單純持有）</summary>
      <p class="small">規則：${esc(sig.rule)}。規則是事先固定的常見用法，沒有拿資料調參數。</p>
      ${btTable(sig.backtest)}
    </details>
    <details><summary>所有狀態（全期）</summary>
      <div class="scroll"><table class="states"><thead><tr><th>狀態</th><th>上漲機率</th><th>中位報酬</th><th>樣本</th><th>p 值</th></tr></thead><tbody>${allStates}</tbody></table></div>
      <p class="small muted">7 天報酬每天滾動計算會彼此重疊，所以「約 N 週」才是比較接近真實的獨立樣本數；p 值已用 Newey-West 方法校正重疊。</p>
    </details>
  </article>`;
}

function outlookCard(c, r, a, live) {
  const ev = c.analog.eval;
  const skill = ev.brier_skill > 0 && ev.ic_p < 0.05;
  const trendKeys = ['ma50', 'ma200', 'mom30'];
  const pos = rulePositions(live.rows);
  const nUp = trendKeys.filter(k => pos[k] === 1).length;
  return `<section class="card outlook">
    <h2>未來一週展望</h2>
    <div class="big">
      <div><div class="label">相似日子一週後上漲</div><div class="num">${pct0(a.up)}</div><div class="muted small">基準（所有日子）${pct0(a.baseUp)}</div></div>
      <div><div class="label">中位報酬</div><div class="num">${pct(a.median)}</div><div class="muted small">8 成落在 ${pct(a.p10, 0)} ～ ${pct(a.p90, 0)}</div></div>
    </div>
    <p class="small">做法：用 ${a.usedFeatures.length} 個指標（均線距離、30 天動能、波動分位、RSI、恐懼貪婪、資金費率）找出 2020 年以來最像今天的 ${a.k} 個日子，看它們一週後怎麼走。最像的幾天：${a.dates.join('、')}。</p>
    ${skill ? '' : `<p class="warn">⚠️ <strong>這個綜合預測在樣本外沒有預測力。</strong>2022 年起逐日只用當時已知資料重做（walk-forward），預測準確度比「永遠猜基準率」還差（Brier 技能分數 ${ev.brier_skill.toFixed(3)}，0 以下代表更差；AUC ${ev.auc.toFixed(2)}，0.5 等於亂猜）。照它「上漲機率 > 50% 才持有」操作，年化 ${pct(ev.strat.cagr)}，單純持有 ${pct(ev.bh.cagr)}。最誠實的一週上漲機率估計就是基準率 <strong>${pct0(a.baseUp)}</strong>，而且每週漲跌幅度可能很大。</p>`}
    <p class="trend">趨勢類規則（研究中唯一較站得住的一類，主要價值是減少大跌）：3 條中 <strong>${nUp}</strong> 條目前是「持有」。</p>
    <details><summary>綜合預測的樣本外檢驗</summary>
      <table class="bt"><tbody>
        <tr><th>期間</th><td>${ev.start}～${ev.end}（${ev.n_weeks} 個獨立週）</td></tr>
        <tr><th>Brier 技能分數</th><td>${ev.brier_skill.toFixed(4)}（模型 ${ev.brier}／基準 ${ev.brier_base}）</td></tr>
        <tr><th>AUC</th><td>${ev.auc}</td></tr>
        <tr><th>預測中位數與實際報酬的等級相關</th><td>${ev.rank_ic}（p = ${pv(ev.ic_p)}）</td></tr>
        <tr><th>預測上漲 > 50% 時實際上漲率</th><td>${pct0(ev.hit_long_up)}（基準 ${pct0(ev.base_up)}）</td></tr>
        <tr><th>照預測操作 vs 持有</th><td>年化 ${pct(ev.strat.cagr)} vs ${pct(ev.bh.cagr)}；夏普 ${ev.strat.sharpe} vs ${ev.bh.sharpe}；最大跌幅 ${pct(ev.strat.maxdd, 0)} vs ${pct(ev.bh.maxdd, 0)}；p = ${pv(ev.sharpe_boot_p)}</td></tr>
      </tbody></table>
      <h4>校準：預測機率 vs 實際上漲率</h4>
      <table class="bt"><thead><tr><th>預測區間</th><th>天數</th><th>平均預測</th><th>實際</th></tr></thead><tbody>
        ${ev.calibration.map(b => `<tr><td>${b.bin}</td><td>${b.n}</td><td>${pct0(b.pred)}</td><td>${pct0(b.actual)}</td></tr>`).join('')}
      </tbody></table>
    </details>
  </section>`;
}

function chart(rows) {
  const d = rows.slice(-365), W = 340, Hh = 150, P = 4;
  const vals = d.flatMap(r => [r.c, r.ma50, r.ma200]).filter(v => !Number.isNaN(v));
  const lo = Math.min(...vals), hi = Math.max(...vals);
  const x = i => P + i * (W - 2 * P) / (d.length - 1), y = v => Hh - P - (v - lo) / (hi - lo) * (Hh - 2 * P);
  const path = k => d.map((r, i) => Number.isNaN(r[k]) ? '' : `${i && !Number.isNaN(d[i - 1][k]) ? 'L' : 'M'}${x(i).toFixed(1)},${y(r[k]).toFixed(1)}`).join('');
  return `<svg viewBox="0 0 ${W} ${Hh}" class="chart" role="img" aria-label="近一年價格與均線">
    <path d="${path('ma200')}" fill="none" stroke="#f5a524" stroke-width="1.4"/>
    <path d="${path('ma50')}" fill="none" stroke="#7aa2ff" stroke-width="1.4"/>
    <path d="${path('c')}" fill="none" stroke="#e8ecf3" stroke-width="1.6"/></svg>
    <div class="legend small"><span class="lg c">價格</span><span class="lg m50">50 日均線</span><span class="lg m200">200 日均線</span><span class="muted">近 365 天（${fmtDate(d[0].t)}～${fmtDate(d[d.length - 1].t)}）</span></div>`;
}

async function loadLive(sym, force) {
  const key = `live-${sym}`;
  const cached = JSON.parse(localStorage.getItem(key) || 'null');
  if (!force && cached && 'check' in cached && Date.now() - cached.at < 10 * 60 * 1000) return { ...cached, fromCache: true };
  // v6: primary candles, then a second source for the cross-check (in parallel with funding / F&G / spot)
  const pc = fetchCandles(sym).then(async cd => [cd, cd.data ? await fetchCheck(sym, cd.source) : null]);
  const [[cd, ck], fd, gd, spot] = await Promise.all([pc, fetchFunding(sym), fetchFng(), fetchSpot(sym)]);
  if (!cd.data) {
    if (cached) return { ...cached, fromCache: true, stale: true, errors: cd.errors };
    throw new Error('所有行情來源都連不上：' + cd.errors.join('；'));
  }
  const live = { at: Date.now(), candles: cd.data, candleSrc: cd.source, candleAt: cd.fetchedAt,
    check: ck && ck.data ? { source: ck.source, bars: ck.data, at: ck.fetchedAt } : null, checkErrors: ck ? ck.errors : [], funding: fd.data, fundingSrc: fd.source, fng: gd.data, fngSrc: gd.source, spot,
    errors: [...cd.errors, ...fd.errors, ...gd.errors] };
  try { localStorage.setItem(key, JSON.stringify(live)); } catch {}
  return live;
}

// ======================= v2: decision layer =======================
const VERSION = 'v159';   // v159: 進階「試過但沒通過的訊號」的資料檔改成緊湊格式（內容完全相同，250,595 → 228,935 位元組）；一個寫死日期的測試改成依資料計算；建議、數字、畫面不變
// was: const VERSION = 'v158';   // v158: 首頁不再等 backtest／decision／dca（只給進階用）；這三個檔任何一個讀不到時，首頁照常顯示，只有進階顯示讀不到
// was: const VERSION = 'v156';   // v156: Duet 第 1 項：升版增量更新（只下載有變的檔，其餘沿用手機上的快取；任何意外退回整包下載）。 v155: Duet 兩個小 patch：Android 主畫面圖示（maskable）放進離線快取；第一次打開時「什麼時候會變」先留好兩行位置（隱藏填充字），不再把下面往下推約 100 px；建議、數字不變
// was: const VERSION = 'v154';   // v154: 首頁價格列讀取中先留好兩行位置、開啟時頁尾不再跳動（版面不跳）；建議、數字不變
// was: const VERSION = 'v153';   // v153: 首頁「什麼時候會變」先留位置（正在用最新收盤計算…），每天第一次打開不再把整頁往下推；建議、數字不變
// was: const VERSION = 'v151';   // v151: 進階「試過但沒通過的訊號」補 P-up-volume（山寨幣上漲日成交額占比）和 P-leverage-effect（槓桿效應）兩列的白話說明（原本是「說明整理中」或根本沒出現）；首頁、建議不變
// was: const VERSION = 'v149';   // v149: 進階「幾點動手」用同一套事先登記的做法重算到 12/13 早上 8 點收盤（含 12/3、12/4 大跌），結論沒變（同一天內差別沒有證明、拖到隔天明顯較差）；首頁、建議不變
// was: const VERSION = 'v148';   // v148: 進階「換個收盤時間還靈嗎」用同一套事先登記的做法重算到 12/12 早上 8 點收盤（含 12/3、12/4 大跌），排名和結論都沒變；首頁、建議不變
// was: const VERSION = 'v147';   // v147: 進階「換個設定、換個幣還靈嗎」用同一套事先登記的做法重算到 12/12 早上 8 點收盤（含 12/3、12/4 大跌）；登記的判定沒變，8 個別的幣比抱著好從 4 個變 6 個，但還不夠證明；首頁、建議不變
// was: const VERSION = 'v146';   // v146: 首次開啟最上面（今天：不用動）先畫、不用等 90 個程式檔；SW 不再每次重驗程式檔；首頁、建議不變
// was: const VERSION = 'v145';   // v145: 進階「盤中急跌要不要先賣」用同一套事先登記的做法重算到 12/12 早上 8 點收盤（含 12/3、12/4 大跌），結論沒變；首頁、建議不變
// was: const VERSION = 'v144';   // v144: 進階「數據公布那一晚」改成每週一自動重算（之前是一次快照，12/10 CPI 那晚一直「還沒算進來」）；首頁、建議不變
// was: const VERSION = 'v142';   // v142: 進階最後幾處日期（翻轉價來源、現在…收盤、四張一次檢查的卡）改成「M/D 早上 8 點收盤」，一次檢查的卡標明之後沒有重算；首頁、建議不變
// was: const VERSION = 'v141';   // v141: 進階「試過但沒通過的訊號」補 P-tail-risk（山寨幣大跌尾巴有多肥，Kelly–Jiang 尾端風險）一列；首頁、建議不變
// was: const VERSION = 'v140';   // v140: 每個幣「為什麼這樣建議？」那句「過去出現『空手』後的一週：上漲 51%」改成「一週後比較高的占 51%（所有日子 52%）」＋最糟的 20 次有 1 次 vs 所有日子；空手不是在猜會跌（outcomes.js homeLine）；首頁最上面、建議不變
// was: const VERSION = 'v138';   // v138: 進階「數據公布那一晚」快照更新到 12/10 早上 8 點收盤（含 12/10 凌晨聯準會那晚）；「下一次／剛公布／已過但還沒算進來」跟著手機時間；FOMC 的 before_latest 截斷日修正
// was: const VERSION = 'v137';   // v137: 每張卡「資料到」改成跟首頁同一種說法「2026/12/7 早上 8 點收盤」（原本同一天寫成 2026/12/06、12/6、12/7 收盤）；「約 不到 1%」→「不到 1%」；建議、規則、數字不變
// was: const VERSION = 'v135';   // v135: 每個幣「看細節」裡用兩個幣合起來算的三句（真正轉買的價格、真的會放多少、USDT 換回台幣）標明「BTC、ETH 合計」並附這個幣自己的數字；建議、規則不變
// was: const VERSION = 'v134';   // v134: 「一週後約」那句的 % 改成翻轉價本身移多少（跟「看細節」同一個數字）＋到時離上次收盤多少；首頁、建議不變
// was: const VERSION = 'v133';   // v133: 進階最上面多一個「找問題」框（打 稅、停損、USDT、FOMC… 只留相關的卡，按 Enter 直接跳過去）；首頁、建議不變
// was: const VERSION = 'v132';   // v132: 進階「試過但沒通過的訊號」補 P-auction（美國長天期公債標售冷清）一列；首頁、建議不變
// was: const VERSION = 'v131';   // v131: 進階「回測是不是運氣」重算第三次（把 12/3 之後又試的 8 個提案算進去：795 種、把握約 76%、仍沒證實、沒有錯殺）；首頁、建議不變
// was: const VERSION = 'v130';   // v130: 進階「試過但沒通過的訊號」補 P-impcorr（美股隱含相關 COR3M）一列；首頁、建議不變
// was: const VERSION = 'v129';   // v129: 進階「數據公布那一晚」快照更新到 12/7 收盤（含 12/4 非農那晚）＋最近一次、一晚改變多少、下一次公布；首頁、建議不變
// was: const VERSION = 'v128';   // v128: 進階「試過但沒通過的訊號」補 P-jgb（日本公債殖利率急升）一列；首頁、建議不變
// was: const VERSION = 'v126';   // v126: 進階「試過但沒通過的訊號」補 P-stock-bond（美國股債同漲同跌程度）白話列；首頁、建議不變
// was: const VERSION = 'v125';   // v125: 進階「試過但沒通過的訊號」補 P-vvix（美股恐慌指數的波動 VVIX）白話列；首頁、建議不變
// was: const VERSION = 'v124';   // v124: 首頁每個幣的方塊多一行「什麼時候會變」（翻轉價＋過去 7 天內真的變的比例），原本只在收起來的「為什麼這樣建議？」裡
// was: const VERSION = 'v122';   // v122: 打開更快（先用手機存的資料畫、背景更新）＋首頁「現在價格」（BTC、ETH 即時 USDT 價、和早上 8 點收盤比、每 20 秒更新）
// was: const VERSION = 'v121';   // v121: 首頁「未來一週預測建議」正下方加「在幣安怎麼做」（每個幣一個動詞：不用動／買進／賣出／全部賣成 USDT；可填打算投入的 USDT 與持有數量算金額，只存這支手機；幣安 App 現貨點法；建議和計算不變）
// was: const VERSION = 'v120';   // v120: 進階「試過但沒通過的訊號」補 P-nvt（鏈上本益比 NVT：總市值 ÷ 鏈上轉帳金額）白話列；首頁、建議不變
// was: const VERSION = 'v119';   // v119: 系統優化：首頁資料約 70 個檔案改成同時下載（原本一個接一個，慢網路要等很久）；首頁、建議、卡片內容都不變
// was: const VERSION = 'v118';   // v118: 進階「大動前兆」卡多一段：大漲大跌之前一天，前兆有沒有先亮（2024 年起每一次＋最近 10 次）、照建議那天放多少（data/movewarn.json，每週一重算）；首頁、建議不變
// was: const VERSION = 'v117';   // v117: 進階「試過但沒通過的訊號」補 P-downside-vol（只看下跌的波動／下行半變異數）白話列；首頁、建議不變
// was: const VERSION = 'v116';   // v116: 進階「預測模型」卡「今天每個方法怎麼說」照今天幾個挑戰者想放回答（data/peervote.json，每週一重算）＋進階總表多一列；首頁、建議不變
// was: const VERSION = 'v115';   // v115: 進階「試過但沒通過的訊號」補 P-fomc-cycle（聯準會開會週期的偶數週）白話列；首頁、建議不變
// was: const VERSION = 'v114';   // v114: 首頁「本週要注意」跟著手機時間（哪天早上 8 點的建議才會反映、已公布、過了就拿掉）＋進階「我的錢」組「數據公布那一晚：要半夜看盤嗎？」（data/releasenight.json，一次快照）
// was: const VERSION = 'v113';   // v113: 進階「試過但沒通過的訊號」補 P-risk-appetite（美股小型股、晶片股跑輸大盤）白話列；首頁、建議不變
// prev:   // v110: 提案 P-mfg-survey（美國製造業景氣調查 ISM 替身）沒通過 → 進階「試過但沒通過的訊號」補一列白話（tested_signals 112 列）；不改建議、不改首頁
// was: const VERSION = 'v108';   // v108: 進階「空手要等多久」卡最後多一段（收合）「空手很久之後第一次轉加碼」（data/longflat.json，一次快照）
// was: const VERSION = 'v107';   // v107: 進階「試過但沒通過的訊號」補 P-absorption（吸收比率：山寨幣綁在一起動的程度）白話列；不改建議、不改首頁
// was: const VERSION = 'v106';   // v106: 首頁「轉為加碼（放約 X%）」差很多時多一句「真的轉成要放那天一般放約 Y%」＋進階「翻轉價還差很多」卡多一段（data/buysize.json）；不改建議
// was: const VERSION = 'v105';   // v105: 進階「試過但沒通過的訊號」補 P-hl-spread（用高低價估的買賣價差／流動性變差）白話列；不改建議、不改首頁
// was: const VERSION = 'v104';   // v104: 進階「試過但沒通過的訊號」卡加「看到新聞說 X，要理嗎？」搜尋框＋主題按鈕（只篩選，不改數字）；v102／v103 沒有改這裡
// was: const VERSION = 'v101';   // v101: 進階「這週要不要動手？」組「翻轉價還差很多：等到建議真的轉成要放那天，價格會比今天貴多少？」（data/buyprice.json）; v100: 進階「現在空手」組「空手時價格已經從最低點反彈一段了，建議還是 0：要自己先買嗎？」（data/rebound.json）
// was: const VERSION = 'v99';   // v99: 進階「我的錢」組「我也有台股（0050）：台股大跌那週，幣也一起跌嗎？照建議能少賠嗎？」（data/stockweek.json）
// was: const VERSION = 'v98';   // v98: 進階「我的錢」組「建議剛好在美國重要數據公布前變了：要等公布完再動手嗎？」＋首頁「本週要注意」有公布時一句（data/eventwait.json）
// was: const VERSION = 'v97';   // v97: 進階「我的錢」組「建議快要轉成買進：要不要先把台幣轉進 MAX？」＋首頁「差不到 3%」時一句（data/prepalert.json）
// was: const VERSION = 'v96';   // v96: 進階最上面「想自己改一下做法？過去試過的答案，一張看完」（只抄各卡自己的判定，不算新回測）
// was: const VERSION = 'v93';   // v93: 進階「我的錢」組「一個幣空手時，它那份錢要不要拿去買另一個幣？」   // v92: 進階「我的錢」組「一週只能看一次 App，照做會差多少？」   // v91: 進階「現在空手」組「已經從最高點跌了一半，是不是便宜了？現在買，還是等建議？」   // v90: 進階「我的錢」組「建議轉成買進那天，台幣還在銀行來得及嗎？」   // v89: 進階「我的錢」組「可以改用美股比特幣 ETF（券商複委託）照建議做嗎？」   // v88: 進階「我的錢」組「買了之後，幣放哪裡？交易所倒了怎麼辦？」   // v87: 台幣買幣成本卡「建議變了那天：掛單還是直接買賣？」   // v86: 進階「照建議做，在台灣要繳多少稅？稅後還划算嗎？」
// was: const VERSION = 'v84';   // v84: 進階「我的資料備份」（換手機、主畫面 App 與 Safari 資料不相通；備份碼複製／存檔、貼上還原；請手機不要自動清掉）
// was: const VERSION = 'v83';   // v83: 進階「預測方法還正常嗎？」（實盤 vs 過去同樣長度的時期；只有異常才在首頁提醒）
// was: const VERSION = 'v82';   // v82: 預測成績單一眼看懂
// was: const VERSION = 'v79';   // v79: 預測成績單「已經對答案：5 個方法誰說得比較準？」（公開對答案紀錄＋回測：幾天的分數看不出好壞）
// was: const VERSION = 'v78';   // v78: 每週檢討卡「8 週的實際對答案，分得出哪個方法比較好嗎？」（事先登記，歷史重演換方法規則）
// was: const VERSION = 'v77';   // v77: 盤中已經漲過翻轉價，要不要先買？（事先登記 3 種盤中先買 vs 等 8 點收盤）
// was: const VERSION = 'v75';   // v75: 進階「今天每個方法怎麼說」（帳本各模型今天的建議＋跟著挑戰者過去試過比較差）
const ntd = x => x === null || x === undefined || !Number.isFinite(x) ? '—' : `${x < 0 ? '−' : ''}NT$${Math.abs(Math.round(x)).toLocaleString('en-US')}`;
const pctS = (x, d = 1) => x === null || x === undefined || !Number.isFinite(x) ? '—' : `${x < 0 ? '−' : ''}${Math.abs(x * 100).toFixed(d)}%`;
const SKEY = 'cs-v2-settings';
const DEFAULTS = { budget: 2, total: '', btc: '', eth: '', rest: '6040', lev: 3, levDays: 7, levSide: 'long', amt: 100000, route: 'usdt', vip: 0, maker: false, quote: '', dcaM: 10000, dcaW: 5, dcaBand: 25, dcaMode: 'rel', dcaBtc: 100 };
let S = { ...DEFAULTS, ...(() => { try { return JSON.parse(localStorage.getItem(SKEY) || '{}'); } catch { return {}; } })() };
const saveS = () => { try { localStorage.setItem(SKEY, JSON.stringify(S)); } catch {} };
const num = v => { const x = parseFloat(String(v).replace(/,/g, '')); return Number.isFinite(x) ? x : null; };
let DEC = null, PRICES = null, DCA = null;
const CTX = {};
const GECKO = { BTC: 'bitcoin', ETH: 'ethereum' };

function usdTwd() {
  if (PRICES?.bitcoin?.usd && PRICES?.bitcoin?.twd) return { v: PRICES.bitcoin.twd / PRICES.bitcoin.usd, src: 'CoinGecko' };
  const b = DEC.max.books.usdttwd; const mid = (b.asks[0][0] + b.bids[0][0]) / 2;
  return { v: mid / (1 + (DEC.premium.last ?? 0)), src: 'MAX 快照估算' };
}
function twdPrice(coin) {
  const p = PRICES?.[GECKO[coin]]?.twd;
  if (p) return p;
  const c = CTX[coin]; return c ? c.priceUsd * usdTwd().v : null;
}
const sideTxt = { long: '做多', short: '做空' };
const fmtDay = s => s ? s.replace(/^(\d{4})-0?(\d+)-0?(\d+)$/, '$1/$2/$3') : '—';

// ---------- 今天怎麼做 ----------
function decisionCard(coin) {
  const ctx = CTX[coin], r = ctx.r, c = DEC.coins[coin];
  const tr = DX.trendState(r);
  if (tr === null) return `<section class="card" id="today"><p class="warn">資料不足，算不出趨勢狀態。</p></section>`;
  const [lab, cls] = DX.TREND_LABEL[tr];
  const side = (d, n) => `${n} 日均線${d > 0 ? '之上' : '之下'}（${pct(d)}）`;
  const f = c.backtest.full, o = c.backtest.oos;
  const row = (name, k, cur) => `<tr${cur ? ' class="hl"' : ''}><th>${name}</th><td>${pct(f[k].maxdd, 0)}</td><td>${pct(o[k].maxdd, 0)}</td><td>${pct(f[k].cagr, 0)}</td><td>${pct(o[k].cagr, 0)}</td><td>${pct(f[k].worst_week, 0)}</td></tr>`;
  return `<section class="card decide" id="today">
    <div class="row"><div><div class="label">今天怎麼做｜${coin}</div><div class="state-big ${cls}">${lab}</div></div>
      <div class="right"><div class="num sm">${usd(ctx.priceUsd)}</div><div class="muted small">${twdPrice(coin) ? '約 ' + ntd(twdPrice(coin)) : ''}</div><div class="muted small">依據 ${fmtTime(r.t + DAY)} 收盤</div></div></div>
    <p class="why">價格在${side(r.d50, 50)}、${side(r.d200, 200)}。<span class="muted">規則：兩條都在上＝持有；只在一條之上＝部位減半；兩條都跌破＝空手。每天收盤（台北早上 8 點）檢查一次。</span></p>
    <label class="inline">我的風險預算：很糟的一週，總資產最多虧 <input type="number" inputmode="decimal" data-k="budget" value="${esc(S.budget)}" min="0.5" max="20" step="0.5"> %</label>
    <div id="dec-out"></div>
    ${chart(ctx.rows)}
    <details><summary>這條規則過去的表現（扣成本）</summary>
      <div class="scroll"><table class="bt"><thead><tr><th></th><th>最大跌幅<div class="muted small">2018 起</div></th><th>最大跌幅<div class="muted small">2023 起</div></th><th>年化<div class="muted small">2018 起</div></th><th>年化<div class="muted small">2023 起</div></th><th>最差一週</th></tr></thead>
      <tbody>${row('一直持有', 'bh')}${row('趨勢規則（本卡）', 'trend3', true)}${row('趨勢＋波動調整', 'trend3_vt')}${row('只看 50 日線', 'ma50')}</tbody></table></div>
      <p class="small">重點是<strong>少跌</strong>，不是多賺：2023 年起趨勢規則年化 ${pct(o.trend3.cagr)}，一直持有 ${pct(o.bh.cagr)}；夏普值差異的 p 值 ${pv(o.trend3.sharpe_boot_p)}（大於 0.05＝統計上不顯著）。每年大約進出 ${o.trend3.trades_per_yr} 次，已扣每次 0.15% 成本。「趨勢＋波動調整」是把部位再乘上 min(1, 30% ÷ 30 日波動)，和本卡的建議部位同一個邏輯。</p>
      <p class="small muted">${f.bh.start}～${f.bh.end}，Binance 現貨日 K；2023 年以前是樣本內、之後是樣本外。規則是事先固定的常見用法，沒有拿資料調參數（C#9、C#10）。</p>
    </details>
  </section>`;
}
function decOut(coin) {
  const ctx = CTX[coin], r = ctx.r, c = DEC.coins[coin], bwm = c.bad_week;
  const tr = DX.trendState(r); if (tr === null) return '';
  const budget = (num(S.budget) ?? 2) / 100;
  const bw = DX.badWeek(r.vol30, bwm.z5), mw = DX.maxWeight(budget, r.vol30, bwm.z5), sw = mw * tr;
  const total = num(S.total), px = twdPrice(coin);
  const holdQty = num(S[coin.toLowerCase()]) ?? 0;
  let money = '';
  if (total && px) {
    const target = sw * total, have = holdQty * px, diff = target - have;
    const act = Math.abs(diff) < total * 0.005 ? '和建議差不多，不用動' : diff > 0 ? `最多可再加 ${ntd(diff)}` : `建議減少 ${ntd(-diff)}`;
    money = `<p class="money">以總資產 ${ntd(total)} 計：建議上限 <strong>${ntd(target)}</strong>（約 ${(target / px).toFixed(coin === 'BTC' ? 4 : 3)} ${coin}）。你目前 ${ntd(have)}（${pctS(have / total)}），<strong>${act}</strong>。</p>`;
  } else money = `<p class="small muted">到下方「我的部位」輸入總資產和持有數量，這裡會直接換算成金額。</p>`;
  return `<div class="kpis">
      <div><div class="label">建議上限（占總資產）</div><div class="num">${pctS(sw, sw < 0.1 ? 1 : 0)}</div></div>
      <div><div class="label">30 日波動（年化）</div><div class="num sm">${pct0(r.vol30)}</div><div class="muted small">2023 起中位 ${pct0(bwm.vol30_oos_median)}</div></div>
      <div><div class="label">很糟的一週</div><div class="num sm dn">${pctS(bw, 0)}</div><div class="muted small">依目前波動</div></div>
    </div>
    ${money}
    <p class="small">怎麼算：很糟的一週（歷史最差 5%）大約是「${Math.abs(bwm.z5).toFixed(2)} × 週波動」。${coin} 現在大約 ${pctS(bw, 1)}，要讓這一週只虧總資產 ${pctS(budget, 1)}，${coin} 最多放 ${pctS(mw, 1)}；再乘上趨勢狀態 ${tr * 100}% → <strong>${pctS(sw, 1)}</strong>。${tr === 0 ? '趨勢規則現在是空手，所以建議是 0。' : ''}這是只持有 ${coin} 時的上限；同時持有 BTC 和 ETH，請看下面「我的部位」的合計。</p>
    <p class="small muted">檢驗：用 2022 年以前的資料估這個倍數，拿 2023 年起的 ${bwm.n_oos_weeks} 週來實測，真的跌得比估計還深的週占 ${pctS(bwm.oos_hit5, 1)}（目標 5%）。最差一週紀錄 ${pctS(bwm.r7_min, 0)}（${fmtDay(bwm.r7_min_date)} 起）。</p>`;
}

// ---------- 我的部位與風險 ----------
function riskCard() {
  const opts = Object.entries(DX.REST).map(([k, v]) => `<option value="${k}"${S.rest === k ? ' selected' : ''}>${v.name}</option>`).join('');
  return `<section class="card" id="risk"><h2>我的部位與風險</h2>
    <p class="small muted">只存在這支手機（localStorage），不會傳到任何地方。</p>
    <div class="form">
      <label>總資產（新台幣，含股票、存款、加密幣）<input type="text" inputmode="decimal" data-k="total" value="${esc(S.total)}" placeholder="例如 3000000"></label>
      <label>持有 BTC 數量<input type="text" inputmode="decimal" data-k="btc" value="${esc(S.btc)}" placeholder="例如 0.05"></label>
      <label>持有 ETH 數量<input type="text" inputmode="decimal" data-k="eth" value="${esc(S.eth)}" placeholder="例如 1"></label>
      <label>其他資產主要是<select data-k="rest">${opts}</select></label>
    </div>
    <div id="risk-out"></div></section>`;
}
function riskOut() {
  const total = num(S.total), qb = num(S.btc) ?? 0, qe = num(S.eth) ?? 0;
  const pb = twdPrice('BTC'), pe = twdPrice('ETH');
  const ref = DX.portfolio({ total: 100, btcTwd: 5, ethTwd: 0, rest: '6040' }, DEC.weekly);
  const refTxt = `<p class="small muted">參考：股債 60/40 裡放 5% BTC，占整體風險 ${pctS(ref.riskCrypto, 0)}（本 App 用 ${DEC.weekly.start.slice(0, 4)} 年起新台幣週報酬計算；C#21 用 2015 年起美元日報酬算出 14%）。比例小，風險不小。</p>`;
  if (!total || !pb || !pe) return `<p class="small">輸入總資產和持有數量後，這裡會顯示：加密幣占你整體風險多少、很糟的一週大約虧多少錢。</p>${refTxt}`;
  const bt = qb * pb, et = qe * pe;
  if (bt + et > total) return `<p class="warn">加密幣市值 ${ntd(bt + et)} 已超過你填的總資產，請檢查數字。</p>`;
  const P = DX.portfolio({ total, btcTwd: bt, ethTwd: et, rest: S.rest }, DEC.weekly);
  const P3 = DX.portfolio({ total, btcTwd: bt, ethTwd: et, rest: S.rest }, DEC.weekly, DEC.conventions.oos_start);
  const z5 = (DEC.coins.BTC.bad_week.z5 + DEC.coins.ETH.bad_week.z5) / 2;
  const now = DX.badWeekNow(P.w, P.C, CTX.BTC?.r.vol30 ?? NaN, CTX.ETH?.r.vol30 ?? NaN, z5);
  const budget = (num(S.budget) ?? 2) / 100;
  const over = Math.abs(now) > budget;
  return `<div class="kpis">
      <div><div class="label">加密幣占總資產</div><div class="num sm">${pctS(P.w[0] + P.w[1])}</div><div class="muted small">${ntd(bt + et)}</div></div>
      <div><div class="label">占整體風險</div><div class="num sm ${P.riskCrypto > 0.5 ? 'dn' : ''}">${pctS(P.riskCrypto, 0)}</div><div class="muted small">2023 起 ${pctS(P3.riskCrypto, 0)}</div></div>
      <div><div class="label">很糟的一週（依今天波動）</div><div class="num sm dn">${ntd(now * total)}</div><div class="muted small">${pctS(now)}</div></div>
    </div>
    <p class="${over ? 'warn' : 'ok'}">${over ? `⚠️ 超出你的風險預算（${pctS(budget)}）約 ${(Math.abs(now) / budget).toFixed(1)} 倍。如果真的遇到很糟的一週，你能接受虧 ${ntd(Math.abs(now) * total)} 嗎？不能的話就該降低部位。` : `在你的風險預算（${pctS(budget)}，約 ${ntd(budget * total)}）之內。`}</p>
    <table class="bt"><tbody>
      <tr><th>用你現在的比例回放 ${P.start.slice(0, 4)} 年起 ${P.n} 週</th><td></td></tr>
      <tr><th>很糟的一週（最差 5%）</th><td>${pctS(P.p5)}｜${ntd(P.p5 * total)}</td></tr>
      <tr><th>最差的一週</th><td>${pctS(P.worst)}｜${ntd(P.worst * total)}<div class="muted small">截至 ${fmtDay(P.worstDate)} 那週</div></td></tr>
      <tr><th>整體年化波動</th><td>${pctS(P.volAnn, 0)}</td></tr>
      <tr><th>風險來源</th><td>BTC ${pctS(P.riskBtc, 0)}、ETH ${pctS(P.riskEth, 0)}、其他 ${pctS(1 - P.riskCrypto, 0)}</td></tr>
    </tbody></table>
    ${refTxt}
    <p class="small muted">「占整體風險」是各資產對總波動的貢獻（共變異數拆解）。很糟的一週「依今天波動」用目前的 30 日波動加上歷史相關係數；「回放」直接拿過去每一週的真實漲跌套用你現在的比例。${esc(DEC.weekly.note)}。其他資產若選台股，匯率影響已含在內。</p>`;
}

// ---------- v3: 定期定額與再平衡計畫 ----------
const RULE_NAME = { none: '不再平衡', A: '每年', Q: '每季', M: '每月', bandM: '±25% 區間（每月檢查）', bandD: '±25% 區間（每天檢查）' };
const CONTRIB_NAME = {
  fixed_none: '照比例買，永遠不賣', steer_none: '新錢補不足的那邊，永遠不賣', plan_band: '<strong>本卡計畫</strong>：區間內照比例買，超出才調回',
  fixed_Q: '照比例買＋每季調回', trend_buys: '本卡計畫＋趨勢濾網（只減少新買）', trend_target: '目標比例 × 趨勢狀態（趨勢轉弱就賣）',
};
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
function costParams() {
  const v = DEC.max.vip.find(x => String(x.level) === String(S.vip)) ?? DEC.max.vip[0];
  const fee = S.maker ? v.maker : v.taker;
  const fx = usdTwd();
  const live = num(S.quote) ? DX.premiumFromQuote(num(S.quote), PRICES?.bitcoin?.twd && fx.src === 'CoinGecko' ? fx.v : null, PRICES?.tether?.usd) : null;
  return { fee, premium: live ?? DEC.premium.by_year['2026'].mean, route: S.route === 'twd' ? 'twd' : 'usdt', maker: !!S.maker, live: live !== null };
}
function planCard() {
  const sel = (k, arr) => `<select data-k="${k}">${arr.map(([v, t]) => `<option value="${v}"${String(S[k]) === String(v) ? ' selected' : ''}>${t}</option>`).join('')}</select>`;
  return `<section class="card" id="plan"><h2>定期定額與再平衡計畫</h2>
    <p class="small muted">用上面「我的部位」的總資產與持有數量，加上你每月要投入的錢，算出這個月該買多少、是否超出區間要調回。存在這支手機。</p>
    <div class="form">
      <label>每月投入（新台幣，全部資產合計）<input type="text" inputmode="decimal" data-k="dcaM" value="${esc(S.dcaM)}" placeholder="例如 10000"></label>
      <label>加密幣目標占總資產（%）<input type="text" inputmode="decimal" data-k="dcaW" value="${esc(S.dcaW)}" placeholder="例如 5"></label>
      <label>再平衡區間 ±<input type="text" inputmode="decimal" data-k="dcaBand" value="${esc(S.dcaBand)}"></label>
      <label>區間單位${sel('dcaMode', [['rel', '% 相對（25＝目標的 ±25%）'], ['abs', '百分點（2＝目標 ±2pp）']])}</label>
      <label>BTC 占加密幣（%，其餘 ETH）<input type="text" inputmode="decimal" data-k="dcaBtc" value="${esc(S.dcaBtc)}"></label>
    </div>
    <div id="plan-out"></div></section>`;
}
function tradeTable(p, cp) {
  const rows = [['BTC', p.btc], ['ETH', p.eth]].filter(([, x]) => Math.abs(x) >= 1);
  if (!rows.length) return { html: '<p class="small">這個月不用買賣加密幣。</p>', cost: 0 };
  let tot = 0, unfilled = false;
  const tr = rows.map(([c, x]) => {
    const k = x > 0 ? DX.buyCost({ twd: x, coin: c, route: cp.route, fee: cp.fee, premium: cp.premium, maker: cp.maker }, DEC.max.books)
      : DX.sellCost({ twd: -x, coin: c, route: cp.route, fee: cp.fee, maker: cp.maker }, DEC.max.books);
    tot += Math.abs(x) * k.total; unfilled ||= !k.filled;
    return `<tr><th>${x > 0 ? '買' : '賣'} ${c}</th><td>${ntd(Math.abs(x))}</td><td>${pctS(k.total, 2)}</td><td>${ntd(Math.abs(x) * k.total)}</td></tr>`;
  }).join('');
  return { cost: tot, html: `<div class="scroll"><table class="bt cost"><thead><tr><th></th><th>金額</th><th>成本率</th><th>成本</th></tr></thead><tbody>${tr}
    <tr class="hl"><th>合計</th><td></td><td></td><td>${ntd(tot)}</td></tr></tbody></table></div>
    ${unfilled ? '<p class="warn">金額超過快照裡的掛單深度，實際滑價會更大，建議分批或改用掛單。</p>' : ''}` };
}
function planOut() {
  const total = num(S.total), qb = num(S.btc) ?? 0, qe = num(S.eth) ?? 0, pb = twdPrice('BTC'), pe = twdPrice('ETH');
  const monthly = Math.max(0, num(S.dcaM) ?? 0), target = clamp((num(S.dcaW) ?? 5) / 100, 0, 1);
  const band = Math.max(0, (num(S.dcaBand) ?? 25) / 100), mode = S.dcaMode === 'abs' ? 'abs' : 'rel', share = clamp((num(S.dcaBtc) ?? 100) / 100, 0, 1);
  const bt = planBacktest(target);
  if (!total || !pb || !pe) return `<p class="small">到「我的部位」輸入總資產和持有數量，這裡會算出這個月的買賣金額和成本。</p>${bt}`;
  const bT = qb * pb, eT = qe * pe;
  if (bT + eT > total) return `<p class="warn">加密幣市值 ${ntd(bT + eT)} 已超過你填的總資產，請檢查數字。</p>${bt}`;
  const p = DX.plan({ total, btc: bT, eth: eT, monthly, target, band, mode, btcShare: share });
  const cp = costParams();
  const tA = tradeTable(p, cp);
  const stTxt = { inside: ['ok', '在區間內'], below: ['warn', '低於區間'], above: ['warn', '高於區間'] }[p.status];
  const say = p.status === 'inside' ? `在區間內，不用調整。這個月照目標比例買：加密幣 ${ntd(p.crypto)}，其餘 <strong>${ntd(p.rest)}</strong> 放其他資產。`
    : p.status === 'below' ? `低於區間下緣，調回目標 ${pctS(target, 1)} 要買進加密幣 <strong>${ntd(p.crypto)}</strong>${p.crypto > monthly ? `（比每月投入多 ${ntd(p.crypto - monthly)}，差額要從其他資產撥）` : `，其餘 ${ntd(p.rest)} 放其他資產`}。`
    : `高於區間上緣，調回目標 ${pctS(target, 1)} 要賣出加密幣 <strong>${ntd(-p.crypto)}</strong>（換成其他資產），這個月的新錢也全部放其他資產。在台灣境內平台賣出可能產生財產交易所得（C#3）。`;
  // risk budget check (v2 logic): bad week of the target crypto weight at today's vol, no diversification credit
  const budget = (num(S.budget) ?? 2) / 100;
  const bwB = CTX.BTC ? Math.abs(DX.badWeek(CTX.BTC.r.vol30, DEC.coins.BTC.bad_week.z5)) : NaN;
  const bwE = CTX.ETH ? Math.abs(DX.badWeek(CTX.ETH.r.vol30, DEC.coins.ETH.bad_week.z5)) : NaN;
  const lossT = target * (share * bwB + (1 - share) * bwE);
  const riskTxt = Number.isFinite(lossT) ? `<p class="${lossT > budget ? 'warn' : 'small'}">${lossT > budget ? '⚠️ ' : ''}照目標 ${pctS(target, 1)}，依今天波動，加密幣在很糟的一週大約讓總資產少 ${pctS(lossT, 1)}（${ntd(lossT * (total + monthly))}，沒扣分散效果）${lossT > budget ? `，<strong>超過你的風險預算 ${pctS(budget, 1)}</strong>。目標比例可能太高。` : `，在風險預算 ${pctS(budget, 1)} 之內。`}</p>` : '';
  // trend interaction: show both options, no single answer
  const tb = DX.trendState(CTX.BTC?.r), te = DX.trendState(CTX.ETH?.r);
  const weak = (share > 0 && tb !== null && tb < 1) || (share < 1 && te !== null && te < 1);
  const lab = t => t === null ? '—' : DX.TREND_LABEL[t][0];
  let trend = '';
  if (weak) {
    const pb2 = DX.trendFiltered(p, tb, te);
    const tB = tradeTable(pb2, cp);
    trend = `<div class="warn"><p>⚠️ 趨勢規則現在是 BTC <strong>${lab(tb)}</strong>、ETH <strong>${lab(te)}</strong>。定期定額和趨勢濾網會給出不同答案，兩個都列出來，<strong>沒有哪個被證明比較好</strong>：</p>
      <p><strong>選項 A｜照計畫</strong>（定期定額不看趨勢）：如上表，成本 ${ntd(tA.cost)}。</p>
      <p><strong>選項 B｜加趨勢濾網</strong>：${p.status === 'inside' ? `這個月的定期買進 × 趨勢狀態（持有 100%／減碼 50%／空手 0%），少買的 ${ntd(pb2.rest - p.rest)} 改放其他資產。` : '區間調回不受濾網影響（和回測一致），所以這個月和選項 A 相同。'}</p>
      ${p.status === 'inside' ? tB.html : ''}
      <p class="small">回測比較見下方「每月投入方式」表：兩者差距很小、在不同組合與期間互有勝負。濾網比較像「暫停加碼」，不是預測。</p></div>`;
  } else trend = `<p class="small muted">趨勢規則目前 BTC ${lab(tb)}、ETH ${lab(te)}：趨勢濾網不會改變這個月的計畫。</p>`;
  return `<div class="kpis">
      <div><div class="label">加密幣目前占比</div><div class="num sm">${pctS(p.w, 1)}</div><div class="muted small">${ntd(bT + eT)}</div></div>
      <div><div class="label">區間</div><div class="num sm">${pctS(p.lo, 1)}～${pctS(p.hi, 1)}</div><div class="muted small">目標 ${pctS(target, 1)}</div></div>
      <div><div class="label">狀態</div><div class="num sm ${p.status === 'inside' ? '' : 'dn'}">${stTxt[1]}</div><div class="muted small">調整後 ${pctS(p.w_after, 1)}</div></div>
    </div>
    <p class="money">${say}</p>
    ${tA.html}
    <p class="small muted">成本用上面「台幣買幣成本」的設定（${cp.route === 'usdt' ? '經 USDT' : '直接台幣'}、${cp.maker ? '掛單' : '吃單'}、USDT 溢價 ${pctS(cp.premium, 2)}${cp.live ? '，你輸入的報價' : '，2026 年平均'}），依 MAX 掛單簿快照計算。賣出時溢價不算成本（若還在大致拿得回來）。BTC／ETH 依 ${Math.round(share * 100)}／${Math.round((1 - share) * 100)} 分配。</p>
    ${riskTxt}
    ${trend}
    ${bt}`;
}
function planBacktest(target) {
  if (!DCA) return '';
  const wk = target <= 0.075 ? 5 : 10, rest = ['6040', 'tw50', 'cash'].includes(S.rest) ? S.rest : '6040', key = `${wk}_${rest}`;
  const cv = DCA.conventions, F = DCA.rebal.full[key], O = DCA.rebal.oos[key], I = DCA.rebal.is[key], R = DCA.roll[key];
  const base = DCA.rebal.full[`0_${rest}`].M, baseO = DCA.rebal.oos[`0_${rest}`].M;
  const bp = x => x === null || x === undefined ? '—' : Math.abs(x) < 0.00005 ? '≈0' : `${(x * 1e4).toFixed(0)} bp`;
  const rr = (n, f, o) => `<tr><th>${n}</th><td>${pct(f.cagr)}</td><td>${pct(o.cagr)}</td><td>${pct(f.maxdd, 0)}</td><td>${pct(o.maxdd, 0)}</td><td>${pct(f.p5_week, 1)}</td><td>${pctS(f.w_max, 0)}</td><td>${bp(f.cost_drag)}</td></tr>`;
  const rules = ['none', 'A', 'Q', 'M', 'bandM', 'bandD'];
  const best = (P) => rules.reduce((a, r) => P[r].cagr > P[a].cagr ? r : a, 'none');
  const t1 = `<div class="scroll"><table class="bt"><thead><tr><th>${wk}% 加密＋${esc(DCA.rest_name[rest])}</th><th>年化<div class="muted small">全期</div></th><th>年化<div class="muted small">2023 起</div></th><th>最大跌幅<div class="muted small">全期</div></th><th>最大跌幅<div class="muted small">2023 起</div></th><th>很糟一週<div class="muted small">最差 5%</div></th><th>加密最高占比</th><th>成本拖累<div class="muted small">每年</div></th></tr></thead><tbody>
    ${rules.map(r => rr(RULE_NAME[r], F[r], O[r])).join('')}
    <tr class="muted"><th>不放加密幣（對照）</th><td>${pct(base.cagr)}</td><td>${pct(baseO.cagr)}</td><td>${pct(base.maxdd, 0)}</td><td>${pct(baseO.maxdd, 0)}</td><td>${pct(base.p5_week, 1)}</td><td>0%</td><td>—</td></tr></tbody></table></div>
    <p class="small">樣本內（${I.Q.start.slice(0, 7)}～2022）報酬最高的是「${RULE_NAME[best(I)]}」，2023 年起變成「${RULE_NAME[best(O)]}」：<strong>各種再平衡規則之間的報酬差距不穩健，排名會換</strong>。3 年滾動視窗（${R ? `${R.n} 個，起點 ${R.first.slice(0, 7)}～${R.last.slice(0, 7)}` : '—'}）：不再平衡的最大跌幅比每季再平衡淺的只占 ${R ? pctS(R.rules.none.shallower_dd_than_q, 0) : '—'}；±25% 區間（每月檢查）年化贏過每季的占 ${R ? pctS(R.rules.bandM.beat_q_cagr, 0) : '—'}。比較站得住的只有一點：<strong>不再平衡，加密幣占比會一路漂到 ${pctS(F.none.w_max, 0)}</strong>，風險已經不是你原本設定的 ${wk}%。成本（含溢價、價差、手續費、證交稅）每年只拖累幾 bp，不是重點（與 C#21 一致）。</p>`;
  const C = DCA.contrib.full[key], CO = DCA.contrib.oos[key];
  const cr = n => `<tr${n === 'plan_band' ? ' class="hl"' : ''}><th>${CONTRIB_NAME[n]}</th><td>${pct(C[n].xirr)}</td><td>${pct(CO[n].xirr)}</td><td>${pct(C[n].maxdd, 0)}</td><td>${pct(C[n].p5_week, 1)}</td><td>${C[n].sells}</td><td>${pctS(C[n].w_end, 1)}</td></tr>`;
  const t2 = `<div class="scroll"><table class="bt"><thead><tr><th>每月 NT$1 萬、目標 ${wk}%</th><th>資金加權年化<div class="muted small">全期</div></th><th>同左<div class="muted small">2023 起</div></th><th>最大跌幅</th><th>很糟一週</th><th>賣出次數</th><th>期末加密占比</th></tr></thead><tbody>
    ${Object.keys(CONTRIB_NAME).map(cr).join('')}</tbody></table></div>
    <p class="small">本卡計畫 vs 加趨勢濾網：資金加權年化 全期 ${pct(C.plan_band.xirr)} vs ${pct(C.trend_buys.xirr)}、2023 年起 ${pct(CO.plan_band.xirr)} vs ${pct(CO.trend_buys.xirr)}；最大跌幅 ${pct(C.plan_band.maxdd, 1)} vs ${pct(C.trend_buys.maxdd, 1)}。差距很小，換成其他比例或資產組合時方向也會變，這裡也沒做顯著性檢定，<strong>不能說加濾網比較好</strong>。「目標 × 趨勢」很糟一週 ${pct(C.trend_target.p5_week, 1)}（本卡 ${pct(C.plan_band.p5_week, 1)}），但賣出 ${C.trend_target.sells} 次（本卡 ${C.plan_band.sells} 次，每次賣出都可能要報稅）、年化 ${pct(C.trend_target.xirr)}：等於用 v2 的趨勢規則管整個部位，主要是少跌、不是多賺（C#10）。</p>`;
  const cn = coin.toLowerCase(), L = k => DCA.dca_lump[`${cn}_${k}`];
  const lr = (n, x) => `<tr><th>${n}</th><td>${pctS(x.full.ls_win, 0)}</td><td>${pctS(x.oos.ls_win, 0)}</td><td>${pct(x.full.ls_mean, 0)}／${pct(x.full.dca_mean, 0)}</td><td>${pct(x.full.ls_p5, 0)}／${pct(x.full.dca_p5, 0)}</td><td>${pctS(x.full.ls_loss, 0)}／${pctS(x.full.dca_loss, 0)}</td></tr>`;
  const a = L('12_12');
  const t3 = `<div class="scroll"><table class="bt"><thead><tr><th>${coin}，手上有一筆錢</th><th>一次買勝率<div class="muted small">全期</div></th><th>同左<div class="muted small">2023 起</div></th><th>平均報酬<div class="muted small">一次／分批</div></th><th>最差 5%<div class="muted small">一次／分批</div></th><th>虧損機率<div class="muted small">一次／分批</div></th></tr></thead><tbody>
    ${lr('分 6 個月買，1 年後', L('6_12'))}${lr('分 12 個月買，1 年後', a)}${lr('分 12 個月買，2 年後', L('12_24'))}</tbody></table></div>
    <p class="small">一次買進在 ${pctS(a.full.ls_win, 0)} 的起點贏（2023 年起 ${pctS(a.oos.ls_win, 0)}），因為加密幣這段期間大致上漲、分批的錢有一段時間沒在場上；分批的好處是結果比較集中（終值標準差 ${a.full.dca_sd.toFixed(2)} vs ${a.full.ls_sd.toFixed(2)}、最差 5% ${pct(a.full.dca_p5, 0)} vs ${pct(a.full.ls_p5, 0)}）。哪種起點會贏事前無法知道（C#12）。起點每天一個、彼此重疊，獨立樣本只有約 ${a.full.n_indep} 個年度（2023 年起約 ${a.oos.n_indep} 個），勝率數字的誤差很大。</p>`;
  return `<details><summary>回測：再平衡規則、每月投入方式、分批 vs 一次（扣成本）</summary>
    <h4>再平衡規則（${cv.start.slice(0, 7)} 一次投入，全期～${cv.end}）</h4>${t1}
    <h4>每月投入方式（從 0 開始，每月 1 日投入）</h4>${t2}
    <h4>定期定額 vs 一次投入（只看 ${coin}）</h4>${t3}
    <p class="small muted">算法（<code>backtest/dca_rebalance.py</code> → <code>data/dca.json</code>）：每日新台幣價格（Binance 日收盤 × Yahoo TWD=X；0050、SPY、AGG 用 Yahoo 還原收盤價）。加密買進成本＝當天 MAX USDT 溢價（只算正的，C#23）＋手續費與價差 ${pctS(cv.c_buy, 2)}（MAX 快照、NT$${cv.ref_twd.toLocaleString('en-US')}、經 USDT、VIP 0 吃單）；賣出 ${pctS(cv.c_sell, 2)}；股票／ETF 手續費 ${pctS(cv.stock_fee, 4)}＋賣出證交稅 ${pctS(cv.etf_tax, 1)}（SPY／AGG 複委託假設相同費率，實際依券商、換匯成本未計）；現金利率 0%。區間檢查用前一天收盤、隔天執行，趨勢狀態也用前一天收盤（不偷看）。2023 年起是樣本外（與 v2 同一切點），各規則是事先固定的常見做法（C#12、C#21），沒有用資料調參數。沒有計入稅、交易所倒閉風險（C#4）、提領費用。</p>
  </details>`;
}

// ---------- 槓桿檢查 ----------
const CASCADE = [
  ['2020-03-12', '6.0 倍', '前 24 小時進場只剩 1.99 倍'],
  ['2021-05-19', '4.2 倍', 'ETH 2.8 倍；ETH 永續成交價一度比指數低 28%'],
  ['2022-06-18（Celsius／3AC）', '26.9 倍', '跌勢較慢，最後 1 小時跌得不深'],
  ['2024-08-05', '12.2 倍', 'ETH 4.8 倍'],
  ['2025-10-10／11', '7.7 倍', '山寨幣只能 1.2–1.8 倍（SUI 5 分鐘 −75%）'],
];
function levCard(coin) {
  const L = DEC.coins[coin].liquidation;
  const sel = (k, arr, lab) => `<select data-k="${k}">${arr.map(([v, t]) => `<option value="${v}"${String(S[k]) === String(v) ? ' selected' : ''}>${t}</option>`).join('')}</select>`;
  return `<section class="card" id="lev"><h2>槓桿／強平檢查｜${coin}</h2>
    <div class="form three">
      <label>方向${sel('levSide', [['long', '做多'], ['short', '做空']])}</label>
      <label>槓桿${sel('lev', L.levs.map(x => [x, x + ' 倍']))}</label>
      <label>持有${sel('levDays', [[1, '1 天'], [7, '1 週'], [30, '30 天'], [90, '90 天']])}</label>
    </div>
    <div id="lev-out"></div>
    <details><summary>五次清算連鎖：最低點前 1 小時進場，BTC 最多撐得住幾倍</summary>
      <div class="scroll"><table class="bt"><thead><tr><th>事件</th><th>BTC 上限</th><th>備註</th></tr></thead><tbody>
      ${CASCADE.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td><td class="small">${r[2]}</td></tr>`).join('')}</tbody></table></div>
      <p class="small muted">逐倉多單、維持保證金 0.4%、以標記價最低點計算，Binance USDⓈ-M 1 分鐘資料（C#19）。進場時機稍早一點，上限就掉很多。</p>
    </details></section>`;
}
function levOut(coin) {
  const L = DEC.coins[coin].liquidation, ctx = CTX[coin];
  const lev = String(S.lev), H = String(S.levDays), side = S.levSide === 'short' ? 'short' : 'long';
  const d = DX.liqDistance(+lev, L.mmr, side), lp = DX.liqPrice(ctx.priceUsd, +lev, L.mmr, side);
  const p = L[side][lev]?.[H]; const wd = L.worst_drop[H];
  if (!p) return '';
  const lvl = p.full >= 0.2 ? ['warn', '⚠️ 歷史上很常被強平，這接近賭博。'] : p.full >= 0.05 ? ['warn', '⚠️ 風險很高：每 20 次就可能有 1 次以上被強平。'] : p.full > 0 ? ['warn', '發生過，只是不常見。被強平時虧掉的是整筆保證金。'] : ['ok', '這個組合在 BTC／ETH 歷史上沒被強平過，但 2025-10 山寨幣開 2 倍就會爆，未來也可能更糟。'];
  const hTxt = { 1: '1 天', 7: '1 週', 30: '30 天', 90: '90 天' }[H];
  return `<div class="kpis">
      <div><div class="label">價格${side === 'long' ? '跌' : '漲'}多少就強平</div><div class="num sm dn">${pctS(d)}</div><div class="muted small">強平價約 ${usd(lp)}</div></div>
      <div><div class="label">歷史上 ${hTxt}內被強平</div><div class="num sm ${p.full > 0.05 ? 'dn' : ''}">${pctS(p.full, p.full < 0.01 ? 1 : 0)}</div><div class="muted small">2023 起 ${pctS(p.oos, p.oos < 0.01 ? 1 : 0)}</div></div>
    </div>
    <p class="${lvl[0]}">${lvl[1]}</p>
    <p class="small">${coin} 從任一天收盤算起，${hTxt}內盤中最深跌幅：最差 1% 的情況 ${pctS(wd.p1, 0)}，史上最深 ${pctS(wd.min, 0)}（${fmtDay(wd.min_date)} 進場）。固定 2 倍每天再平衡、一直放著，BTC 2018–2026 被波動磨到只剩本金 0.27 倍；3 倍在 2020-03-12 一天歸零（C#9）。</p>
    <p class="small muted">算法：${sideTxt[side]}、逐倉、維持保證金 ${pctS(L.mmr, 1)}；${L.start.slice(0, 4)} 年起每天收盤進場，看之後 ${hTxt}的 Binance 現貨日 K 最高／最低價是否碰到強平價。成交價插針比標記價更深（偏保守）；沒算資金費和手續費（偏樂觀）。</p>`;
}

// ---------- 台幣買幣成本 ----------
function costCard(coin) {
  const f3 = x => (x * 100).toFixed(3).replace(/\.?0+$/, '');
  const vip = DEC.max.vip.map(v => [v.level, `VIP ${v.level}（${f3(v.taker)}%）`]);
  return `<section class="card" id="cost"><h2>台幣買 ${coin} 的真實成本（MAX）</h2>
    <div class="form">
      <label>金額（新台幣）<input type="text" inputmode="decimal" data-k="amt" value="${esc(S.amt)}"></label>
      <label>路徑（台幣→USDT→幣，或直接台幣市場）<select data-k="route"><option value="usdt"${S.route === 'usdt' ? ' selected' : ''}>經 USDT</option><option value="twd"${S.route === 'twd' ? ' selected' : ''}>直接台幣</option></select></label>
      <label>手續費等級（吃單費率）<select data-k="vip">${vip.map(([v, t]) => `<option value="${v}"${String(S.vip) === String(v) ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
      <label>MAX 現在的 USDT 賣價（選填）<input type="text" inputmode="decimal" data-k="quote" value="${esc(S.quote)}" placeholder="例如 32.95"></label>
      <label class="check"><input type="checkbox" data-k="maker"${S.maker ? ' checked' : ''}> 用掛單（省價差，但不一定成交；<a href="#limitorder">掛在哪個價格？</a>）</label>
    </div>
    <div id="cost-out"></div>
    ${(() => { try { return LOM.limitBlock(LORD); } catch (e) { return `<div id="limitorder"><p class="warn">計算失敗：${esc(e.message || e)}</p></div>`; } })()}</section>`;
}
function costOut(coin) {
  const amt = num(S.amt);
  if (!amt || amt <= 0) return '<p class="small">請輸入金額。</p>';
  const v = DEC.max.vip.find(x => String(x.level) === String(S.vip)) ?? DEC.max.vip[0];
  const fee = S.maker ? v.maker : v.taker;
  const fx = usdTwd();
  const live = num(S.quote) ? DX.premiumFromQuote(num(S.quote), PRICES?.bitcoin?.twd && fx.src === 'CoinGecko' ? fx.v : null, PRICES?.tether?.usd) : null;
  const y26 = DEC.premium.by_year['2026'];
  const prem = live ?? y26.mean;
  const premSrc = live !== null ? `用你輸入的 ${S.quote} 和即時匯率 ${fx.v.toFixed(3)}、USDT ${PRICES.tether.usd} 美元算出` : `2026 年平均（${fmtDay(DEC.premium.last_date)} 是 ${pctS(DEC.premium.last, 2)}，近 30 天平均 ${pctS(DEC.premium.last30_mean, 2)}）`;
  const calc = route => DX.buyCost({ twd: amt, coin, route, fee, premium: prem, maker: !!S.maker }, DEC.max.books);
  const c = calc(S.route === 'twd' ? 'twd' : 'usdt'), alt = calc(S.route === 'twd' ? 'usdt' : 'twd');
  const fair = twdPrice(coin);
  const got = fair ? amt * (1 - c.total) / fair : null;
  const snap = fmtTime(Date.parse(DEC.max.fetched_at_utc));
  const lose = 2 * (c.fees + c.slip);
  let csLine = '';
  try { const sc = DX.sellCost({ twd: amt, coin, route: S.route === 'twd' ? 'twd' : 'usdt', fee, maker: !!S.maker }, DEC.max.books); csLine = CSN.userLine(coin, CSN.perSide(c, sc), CSENS); } catch { csLine = ''; }   // v38
  return `<table class="bt cost"><tbody>
      <tr><th>USDT 溢價<div class="muted small">${premSrc}</div></th><td>${pctS(c.premium, 2)}</td><td>${ntd(amt * c.premium / (1 + c.premium))}</td></tr>
      <tr><th>價差＋滑價<div class="muted small">${S.maker ? '掛單不吃價差' : `MAX 掛單簿快照 ${snap}`}</div></th><td>${pctS(c.slip, 2)}</td><td>${ntd(amt * c.slip)}</td></tr>
      <tr><th>手續費<div class="muted small">${c.legs.length} 筆 × ${(fee * 100).toFixed(3).replace(/0+$/, '')}%</div></th><td>${pctS(c.fees, 2)}</td><td>${ntd(amt * c.fees)}</td></tr>
      <tr class="hl"><th>合計</th><td>${pctS(c.total, 2)}</td><td>${ntd(amt * c.total)}</td></tr>
    </tbody></table>
    ${got ? `<p>實拿約 <strong>${got.toFixed(coin === 'BTC' ? 6 : 4)} ${coin}</strong>（以國際均價 ${ntd(fair)} 計，等於 ${coin} 要先漲 ${pctS(c.total / (1 - c.total), 2)} 才打平，還沒算賣出）。</p>` : ''}
    ${c.filled ? '' : '<p class="warn">金額超過快照裡的掛單深度，實際滑價會更大，建議分批或改用掛單。</p>'}
    <p class="small">另一條路徑（${S.route === 'twd' ? '經 USDT' : '直接台幣'}）合計 ${pctS(alt.total, 2)}${alt.total < c.total ? '，<strong>比較便宜</strong>' : ''}。賣回台幣時，如果溢價還在，溢價那部分大致拿得回來；一定拿不回來的是手續費和價差，買進加賣出約 ${pctS(lose, 2)}。</p>
    ${TWC.costFreshLine(TWC.costFresh(DEC, Date.now()))}
    ${(() => { try { return TWC.premWaitLine(PWAIT); } catch { return ''; } })()}
    ${csLine ? `<p class="small" id="cost-cs">${esc(csLine)} <a href="#costsens">看成本表</a></p>` : ''}
    <p class="small muted">溢價＝MAX 的 USDT/TWD 價比「央行匯率 × USDT 美元價」貴多少（C#23；2026 年 5%–95% 落在 ${pctS(y26.p5, 2)}～${pctS(y26.p95, 2)}）。直接用台幣買的市場，價格同樣含這個溢價。手續費來自 MAX 公開 API（${esc(DEC.max.vip_src === 'live' ? '與掛單簿同時抓取' : DEC.max.vip_src)}）。未含提領到自己錢包的手續費和銀行入金費用。MAX API 不允許手機直接讀取，所以價差用每週一更新的快照，不是即時。</p>`;
}

// ---------- 研究重點 ----------
function researchCard() {
  return `<section class="card" id="notes"><h2>24 篇研究的決策重點</h2><ul class="facts">
    ${DEC.research.map(x => `<li><strong>${esc(x.t)}</strong><br><span class="small">${esc(x.d)}</span> <span class="src">${esc(x.src)}</span></li>`).join('')}
  </ul></section>`;
}

function updateOuts() {
  const set = (id, f) => { const el = document.getElementById(id); if (el) { try { el.innerHTML = f(); } catch (e) { el.innerHTML = `<p class="warn">計算失敗：${esc(e.message || e)}</p>`; } } };
  set('dec-out', () => decOut(coin));
  set('risk-out', riskOut);
  set('plan-out', planOut);
  set('lev-out', () => levOut(coin));
  set('cost-out', () => costOut(coin));
  set('fc-money-BTC', () => moneyLine('BTC'));
  set('fc-spell', spellHome);
  set('fc-next', nmHome);
  set('fc-trig-BTC', () => trigHome('BTC'));
  set('fc-trig-ETH', () => trigHome('ETH'));
  set('fc-fd-BTC', () => fdDetail('BTC'));
  set('fc-fd-ETH', () => fdDetail('ETH'));
  set('fc-ld-BTC', () => ldDetail('BTC'));
  set('fc-ld-ETH', () => ldDetail('ETH'));
  set('fc-fp-BTC', () => fpDetail('BTC'));
  set('fc-fp-ETH', () => fpDetail('ETH'));
  set('fp-wrap', () => FR.withAsof(fpHtml(), FPATH?.as_of ?? null, Date.now()));
  set('fc-bp-BTC', () => bpDetail('BTC'));   // v101
  set('fc-bp-ETH', () => bpDetail('ETH'));
  set('bp-wrap', () => FR.withAsof(bpHtml(), BPRICE?.as_of ?? null, Date.now()));
  set('fc-cy-BTC', () => cyDetail('BTC'));
  set('fc-cy-ETH', () => cyDetail('ETH'));
  set('cy-wrap', () => FR.withAsof(cyHtml(), CYIELD?.as_of ?? null, Date.now()));
  set('fc-up-BTC', () => upDetail('BTC'));   // v52
  set('fc-up-ETH', () => upDetail('ETH'));
  set('up-wrap', () => FR.withAsof(upHtml(), USDTP?.as_of ?? null, Date.now()));
  set('fc-yr-BTC', () => yrDetail('BTC'));   // v54
  set('fc-yr-ETH', () => yrDetail('ETH'));
  set('yr-wrap', () => FR.withAsof(yrHtml(), YEARS?.as_of ?? null, Date.now()));
  set('fc-bl-BTC', () => blDetail('BTC'));   // v55
  set('fc-bl-ETH', () => blDetail('ETH'));
  set('bl-wrap', () => FR.withAsof(blHtml(), BLEND?.as_of ?? null, Date.now()));
  set('se-wrap', () => FR.withAsof(seHtml(), SPLITX?.as_of ?? null, Date.now()));   // v56
  set('cs-wrap', () => FR.withAsof(csplitHtml(), CSPLIT?.as_of ?? null, Date.now()));   // v58
  set('sv-wrap', () => FR.withAsof(savgHtml(), SAVG?.as_of ?? null, Date.now()));   // v59
  set('qc-wrap', () => FR.withAsof(qcHtml(), QCOST?.as_of ?? null, Date.now()));   // v60
  set('le-wrap', () => FR.withAsof(leHtml(), LENTRY?.as_of ?? null, Date.now()));   // v61
  set('ds-wrap', () => FR.withAsof(dsHtml(), DSTOP?.as_of ?? null, Date.now()));   // v62
  set('tp-wrap', () => FR.withAsof(tpHtml(), TPROF?.as_of ?? null, Date.now()));   // v71
  set('bev-wrap', () => FR.withAsof(bevHtml(), BEVEN?.as_of ?? null, Date.now()));   // v94
  set('rl-wrap', () => FR.withAsof(rlHtml(), RLAG?.as_of ?? null, Date.now()));   // v72
  set('qx-wrap', () => FR.withAsof(qxHtml(), QEXIT?.as_of ?? null, Date.now()));   // v63
  set('xl-wrap', () => FR.withAsof(xlHtml(), XLAG?.as_of ?? null, Date.now()));   // v66
  set('ew-wrap', () => FR.withAsof(ewHtml(), EWAIT?.as_of ?? null, Date.now()));   // v98
  set('tw-wrap', () => FR.withAsof(twHtml(), TWDV?.as_of ?? null, Date.now()));   // v70
  set('swk-wrap', () => FR.withAsof(stockWeekHtml(), STWK?.as_of ?? null, Date.now()));   // v99
  set('fc-br-BTC', () => brDetail('BTC'));   // v68
  set('fc-br-ETH', () => brDetail('ETH'));
  set('fc-sa-BTC', () => saDetail('BTC'));
  set('fc-sa-ETH', () => saDetail('ETH'));
  set('fc-pc-BTC', () => pcDetail('BTC'));   // v51
  set('fc-pc-ETH', () => pcDetail('ETH'));
  set('pc-wrap', () => FR.withAsof(pcHtml(), PUPC?.as_of ?? null, Date.now()));
  set('sa-wrap', () => FR.withAsof(saHtml(), STARTA?.as_of ?? null, Date.now()));
  set('nm-wrap', () => FR.withAsof(nextMoveHtml(), NMOVE?.as_of ?? null, Date.now()));
  set('fc-money-ETH', () => moneyLine('ETH'));
  set('fc-rel-BTC', () => relLine('BTC'));
  set('fc-pre-wrap', preHome);
  set('fc-rel-ETH', () => relLine('ETH'));
  set('rel-out', relOut);
  set('fc-live-BTC', () => liveLine('BTC'));
  set('fc-live-ETH', () => liveLine('ETH'));
  set('intra-out', intraOut);
}

function ctxFrom(live) {
  const rows = buildRows(completedOnly(live.candles), live.funding, live.fng);
  live.rows = rows;
  const last = live.candles[live.candles.length - 1];
  return { live, rows, r: rows[rows.length - 1], priceUsd: live.spot?.usd ?? last.c };
}

// ======================= v6: 資料可靠度＋接近翻轉價 =======================
let ADV = 'loading';
const usd0 = x => Number.isFinite(x) ? x.toLocaleString('en-US', { maximumFractionDigits: x > 1000 ? 0 : 2 }) : '—';
const ymd = t => new Date(t).toISOString().slice(0, 10);
const TL = t => t === null || t === undefined ? '—' : DX.TREND_LABEL[t]?.[0] ?? '—';
/** Everything shown about data quality for one coin, computed from the closed daily bars actually used. */
function relInfo(c) {
  const ctx = CTX[c]; if (!ctx) return null;
  const live = ctx.live, now = Date.now();
  const bars = RL.closedBars(live.candles, now), last = bars[bars.length - 1];
  const chk = live.check ? RL.closedBars(live.check.bars, now) : null;
  let cross = null, at = null, tA = null, tB = null, a = null, b = null;
  if (chk && chk.length) {
    const m = new Map(chk.map(k => [k.t, k]));
    for (let i = bars.length - 1; i >= Math.max(0, bars.length - 5); i--) if (m.has(bars[i].t)) { at = i; break; }
    if (at !== null) {
      a = bars[at]; b = m.get(a.t);
      const j = chk.indexOf(b);
      tA = RL.trend3(bars.slice(0, at + 1).map(k => k.c)); tB = RL.trend3(chk.slice(0, j + 1).map(k => k.c));
      cross = RL.crossCheck(a, b, tA, tB);
    }
  }
  const usdt = PRICES?.tether?.usd ?? null;
  const rel = RL.reliability({ lastOpen: last?.t ?? null, now, cross, usdt });
  const closes = bars.map(k => k.c);
  return { live, bars, last, chk, a, b, tA, tB, cross, usdt, rel, flips: RL.flipLevels(closes), near: RL.nearFlip(closes) };
}
// v31: the near-flip box also says how much the suggestion becomes (v40: same exact rule number as the trigger line and the v39 ladder)
function flipShare(c, near) {
  try { const s = nmCur()[c]; if (!s?.near || s.near.ma !== near.ma || s.near.next !== near.next) return ''; const t = NM.shareAfter(s); return t ? `${t}；` : ''; } catch { return ''; }
}
function relLine(c) {
  const I = relInfo(c);
  if (!I) return `<p class="rel-line small muted">${ADV === 'error' ? '資料狀態：暫時無法檢查（行情連不上）' : '資料狀態：檢查中…'}</p>`;
  const { rel, near, last } = I;
  const why = rel.level === 'green' ? '' : ` <span class="small">${esc(rel.reasons.filter(r => !r.includes('更新中'))[0] || '')}</span>`;
  let flip = '';
  if (near) {
    const nextClose = closeMD(addDays(ymd(last.t), 1));
    flip = `<p class="flip">接近翻轉：${c} 若 ${nextClose} 早上 8 點收盤${near.above ? '低於' : '高於'} <strong>${usd0(near.price)} 美元</strong>${XS.homeAddon(near.price, XS.maxRate(XSRC, PRICES))}，建議就會轉為<strong>${RL.flipAction(near.trend, near.next)}</strong>（${flipShare(c, near)}現在 ${usd0(near.close)}，差 ${pctS(Math.abs(near.dist), 2)}）。${near.tight ? '差距很小，各交易所可能給不同答案。' : ''}${esc(paHome(c).trim())}</p>`;
  }
  const f = LIVE?.coins?.[c];
  const edge = f && RL.nearActionEdge(f.exposure) ? `<p class="small">建議比例 ${Math.round(f.exposure * 100)}% 剛好在「持有／減碼」的分界附近，小小的波動就可能改變動作。</p>` : '';
  return `<p class="rel-line"><span class="rel-badge rel-${rel.level === 'pending' ? 'green' : rel.level}">● ${esc(rel.label)}${OFL.badgeTag(I.live)}</span>${why}</p>${flip}${edge}`;
}
// v24: 台幣翻轉價＋別家交易所比對
function xsrcHtml() {
  try {
    const F = {}; for (const c of ['BTC', 'ETH']) { const I = CTX[c] ? relInfo(c) : null; if (I?.flips) F[c] = I.flips; }
    return XS.xsrcCard(XSRC, F, XS.maxRate(XSRC, PRICES));
  } catch (e) { return `<section class="card" id="xsrc"><h2>台幣翻轉價＋別家交易所比對</h2><p class="warn">計算失敗：${esc(e.message || e)}</p></section>`; }
}
function relCard() {
  return `<section class="card" id="data"><h2>資料可靠度（各交易所比對）</h2><div id="rel-out">${relOut()}</div></section>`;
}
function relOut() {
  const coins = ['BTC', 'ETH'].filter(c => CTX[c]);
  if (!coins.length) return '<p class="small">行情還沒載入。</p>';
  const lv = { green: '綠（正常）', pending: '綠（今早收盤更新中）', yellow: '黃（注意）', red: '紅（先不要依此動作）' };
  const block = c => {
    const I = relInfo(c), L = I.live, F = I.flips;
    const src = n => `${esc(n)}（${PAIR[n] || ''}）`;
    const fl = F ? F.levels.map(l => `<tr><th>${l.ma} 日線翻轉價<div class="muted small">下次收盤${l.above ? '低於' : '高於'}此價，趨勢狀態${l.above ? '降' : '升'}一級</div></th><td>${usd(l.price)}（${pct(l.dist, 2)}）</td></tr>`).join('') : '';
    return `<h3 class="sub">${c}：${lv[I.rel.level]}</h3>
      <div class="scroll"><table class="bt"><tbody>
        <tr><th>判斷原因</th><td>${I.rel.reasons.length ? I.rel.reasons.map(esc).join('；') : '收盤時間正確、兩個來源一致'}</td></tr>
        <tr><th>採用來源</th><td>${src(L.candleSrc)}，抓取 ${fmtTime(L.candleAt || L.at)}</td></tr>
        <tr><th>最新已收完日K</th><td>${ymd(I.last.t)}（收盤 ${fmtTime(I.last.t + DAY)}）：${usd(I.last.c)}<div class="muted small">只用已收完的日K；正在進行中的當日K不列入判斷</div></td></tr>
        <tr><th>比對來源</th><td>${L.check ? `${src(L.check.source)}，抓取 ${fmtTime(L.check.at)}` : `抓不到${L.checkErrors?.length ? '（' + esc(L.checkErrors.join('；')) + '）' : ''}`}</td></tr>
        ${I.cross ? `<tr><th>同一根K收盤（${ymd(I.a.t)}）</th><td>${usd(I.a.c)} vs ${usd(I.b.c)}，差 <strong>${I.cross.bps.toFixed(1)} bps</strong>（${pctS(I.cross.diff, 3)}）</td></tr>
        <tr><th>趨勢狀態</th><td>${TL(I.tA)} vs ${TL(I.tB)}${I.cross.sameTrend === false ? ' ⚠️ 不一致' : '（一致）'}</td></tr>` : ''}
        ${fl}
        <tr><th>USDT</th><td>${I.usdt ?? '—'} 美元${I.usdt !== null && Math.abs(I.usdt - 1) > RL.USDT_DEPEG ? ' ⚠️ 偏離超過 0.5%' : ''}<div class="muted small">CoinGecko，只用於台幣換算</div></td></tr>
      </tbody></table></div>`;
  };
  return `${coins.map(block).join('')}
    <p class="small">門檻：台北 09:00 仍拿不到昨天的日K → 黃色「尚未更新」，12:00 → 紅色「過期」；兩個來源同一根K收盤差 ≤ 0.5% 綠色、0.5–2% 黃色、> 2% 或算出的趨勢狀態不同 → 紅色；離翻轉價 < 1% 顯示「接近翻轉」，< 0.25% 註明各交易所可能給不同答案；建議比例在 67% ± 2% 標示「持有／減碼分界」（不改預測規則）；USDT 偏離 1 美元超過 0.5% 黃色。</p>
    <p class="small muted">後備順序：${CANDLE_ORDER.map(n => `${esc(n)} ${PAIR[n]}`).join(' → ')}（與每日預測相同）。最近 200 根若有缺日、重複或不是 00:00 UTC 開盤，就改用下一個來源。翻轉價＝讓下次收盤剛好等於「含它自己的均線」的價格（50 日線＝最近 49 根收盤平均、200 日線＝最近 199 根平均）。依據：2023 年起換交易所只讓趨勢狀態不同 0–1 天／1,410 天，但把還沒收完的K當收盤、或晚一天沒更新，會讓 6–8% 的日子判斷錯（研究 CRYPTO-20261111-1403）。</p>`;
}

// ======================= v13: 盤中離翻轉價多遠 =======================
let BCLUE = null;   // v65
let PRECU = null;   // v81
let MWARN = null;   // v118: data/movewarn.json
let HEALTH = null;   // v83
let TICK = {}, INTRA = null, TESTED = null, XSRC = null, SNOISE = null, PLOG = null, ANS = null, BNOISE = null;
function liveInfo(c) {
  const ctx = CTX[c], t = TICK[c]; if (!ctx || !t || t.status !== 'ok') return null;
  const bars = RL.closedBars(ctx.live.candles, t.at), last = bars[bars.length - 1]; if (!last) return null;
  return ID.liveCheck({ closes: bars.map(k => k.c), lastOpen: last.t, price: t.price, now: t.at });
}
function liveLine(c) {
  const t = TICK[c];
  if (t?.status === 'ok' && !CTX[c]) return ID.homeLine(c, ADV === 'error' ? { status: 'ok', price: t.price, at: t.at } : { status: 'loading' }, null, INTRA);
  const L = liveInfo(c);
  return ID.homeLine(c, t, L, INTRA) + (() => { try { return EE.homeHint(EARLY, L); } catch { return ''; } })();   // v77
}
async function loadTickers() { await pxTick(); }   // v122: one shared live-price loop (price.js) feeds TICK
// ======================= v122: 現在價格（BTC、ETH 即時 USDT 價；只供參考，建議看早上 8 點收盤） =======================
let PXLAST = PX.load(localStorage), PXTRY = null, PXSTOP = null;
const pxCloses = () => ({ BTC: LIVE?.coins?.BTC?.price_usd ?? null, ETH: LIVE?.coins?.ETH?.price_usd ?? null });
function pxCross() {
  // v77 finding kept: crossing a flip price intraday is not a signal; say so next to the price
  const lines = ['BTC', 'ETH'].map(c => { const L = liveInfo(c); return L && !L.stale && L.changed ? c : null; }).filter(Boolean);
  if (!lines.length) return '';
  const early = ['BTC', 'ETH'].map(c => { try { return EE.homeHint(EARLY, liveInfo(c)); } catch { return ''; } }).find(Boolean) || '';
  return `<p class="px-cross small" data-crossed="1">${lines.join('、')} 盤中已穿過翻轉價，但規則只看早上 8 點收盤，盤中穿過不算訊號，先別動手。</p>${early}`;
}
function pxHtml() {
  const any = LIVE?.coins?.BTC || LIVE?.coins?.ETH;
  try { return PX.stripHtml({ last: PXLAST, lastTry: PXTRY, closes: pxCloses(), closeLabel: closeLabel(any), now: Date.now() }) + pxCross(); }
  catch (e) { return `<p class="warn small">即時價格顯示失敗：${esc(e.message || e)}</p>`; }
}
function pxUpdate() {
  const w = document.getElementById('px-wrap'); if (w) w.innerHTML = pxHtml();
  try { heroTrigUpdate(); } catch { /* v124: tile line is optional */ }
  for (const c of ['BTC', 'ETH']) { const el = document.getElementById(`fc-live-${c}`); if (el) { try { el.innerHTML = liveLine(c); } catch {} } }
  const io = document.getElementById('intra-out'); if (io) { try { io.innerHTML = intraOut(); } catch {} }
}
async function pxTick() {
  const q = await PX.fetchLive({ ref: LIVE ? pxCloses() : null });
  PXTRY = q;
  if (q.status === 'ok') {
    PXLAST = q; PX.save(localStorage, q);
    for (const c of ['BTC', 'ETH']) TICK[c] = { status: 'ok', source: q.ticker || q.source, price: q.prices[c], at: q.at, errors: q.errors };
  } else {
    for (const c of ['BTC', 'ETH']) if (TICK[c]?.status !== 'ok') TICK[c] = { status: 'error', errors: q.errors, at: q.at };
  }
  pxUpdate();
}
function pxStart() { if (!PXSTOP) PXSTOP = PX.startLoop({ tick: pxTick }); }
function intraCard() {
  return `<section class="card" id="intraday"><h2>盤中離翻轉價多遠</h2><div id="intra-out">${intraOut()}</div></section>`;
}
function intraOut() {
  const rows = ['BTC', 'ETH'].map(c => {
    const t = TICK[c];
    const src = t?.status === 'ok' ? `${esc(t.source)}（${PAIR[t.source] || ''}）即時價 ${usd(t.price)}，抓取 ${fmtTime(t.at)}` : t?.status === 'loading' || !t ? '讀取中…' : `抓不到即時價${t.errors?.length ? '（' + esc(t.errors.join('；')) + '）' : ''}`;
    return `<tr><th>${c} 即時價</th><td>${src}</td></tr>${ID.advRows(c, t, liveInfo(c))}`;
  }).join('');
  const kNow = ['BTC', 'ETH'].map(liveInfo).find(L => L && !L.stale)?.k ?? null;
  const I = INTRA;
  const hist = I ? `<h3 class="sub">過去紀錄：盤中穿過，收盤還在那一邊嗎？</h3>${ID.histTable(I, kNow)}
    <p class="small">「已穿過→收盤仍穿過」：在那個整點，價格已經在翻轉價的另一邊（如果當下收盤，規則會變），當天早上 8 點收盤時仍在另一邊的比例。「差不到 ${Math.round(I.near * 100)}%→收盤穿過」：那個整點還沒穿過、但離翻轉價不到 ${Math.round(I.near * 100)}%，收盤時穿過的比例。越接近隔天早上 8 點越準；早上剛開盤時穿過，大約一半會在收盤前回來。</p>
    <p class="small muted">算法：<code>backtest/intraday_cross.py</code> → <code>data/intraday.json</code>（${esc(I.source)}，${esc(I.periods.full.start)}～${esc(I.periods.full.end)}，產生於 ${fmtTime(Date.parse(I.generated_at))}）。翻轉價只用前一天以前的收盤（和首頁同一算法），整點價格＝那一小時K的收盤價，不偷看之後的價格。次數是 BTC＋ETH、50 日線＋200 日線合計，每個（幣、均線、日）在每個整點算一次；同一段行情會連續好幾天出現，所以次數不是獨立樣本，比例只當參考。少於 ${ID.MIN_N} 次不顯示比例。這是過去紀錄，不是預測，也不改變規則。</p>` : '<p class="small">過去紀錄暫時讀不到。</p>';
  return `<div class="scroll"><table class="bt"><tbody>${rows}</tbody></table></div>
    <p class="small">規則每天只在早上 8 點收盤時判斷一次；盤中價格穿過翻轉價<strong>不是訊號</strong>，要等收盤才算。首頁那一行就是用這裡的即時價和前一天收盤算出的翻轉價比較。</p>
    ${GD.guardLine()}
    ${(() => { try { return EE.earlyLine(EARLY); } catch { return ''; } })()}
    ${hist}`;
}

// ======================= v7: 建議變更提醒＋最近建議變化 =======================
let MOVEW = null;   // v45
let DIPB = null;   // v46
let FPATH = null;   // v47
let CYIELD = null;   // v48
let STARTA = null;   // v49
let PUPC = null;   // v51
let USDTP = null;   // v52
let REVIEW = null;   // v53
let YEARS = null;   // v54
let BLEND = null;   // v55
let SPLITX = null;   // v56
let CSPLIT = null;   // v58
let SAVG = null;   // v59
let QCOST = null;   // v60
let LENTRY = null;   // v61
let DSTOP = null;   // v62
let TPROF = null;   // v71
let BEVEN = null;   // v94
let RLAG = null;   // v72
let QEXIT = null;   // v63
let XLAG = null;   // v66
let EWAIT = null;   // v98
let STWK = null;   // v99
let TAXD = null;   // v86
let ETFR = null;   // v89
let FTIM = null;   // v90
let PREPA = null;   // v97
let DDROP = null;   // v91
let RBND = null;   // v100
let BPRICE = null;   // v101
let BSIZE = null;   // v106
let LFLAT = null;   // v108
let RNIGHT = null;   // v114
let WCHK = null;   // v92
let IPOOL = null;   // v93
let SIZEUP = null;   // v95
let LORD = null;   // v87
let TWDV = null;   // v70
let PPOW = null;   // v78
let SROWS = null, BRN = null;   // v79
let FLIPS = null, PENDING = {}, OUTC = null, WRISK = null, TBAND = null, SPELLS = null, NMOVE = null, FDRIFT = null, TRIPS = null, UWATER = null, CSENS = null, LADDER = null;
// v26: 現在空手要等多久 — current spell from the phone's closed daily bars (same rule as flips.js), else the weekly file
function spellCur() {
  const o = {};
  for (const c of ['BTC', 'ETH']) {
    let rows = null;
    try { if (CTX[c]?.live?.candles) rows = FL.recoRows(RL.closedBars(CTX[c].live.candles)); } catch { rows = null; }
    o[c] = SP.pickSpell(SPELLS, c, rows, LIVE?.coins?.[c]?.asof);
  }
  return o;
}
const spellHome = () => esc(SP.homeSentence(SPELLS, spellCur(), LIVE));
// v27: 這週可能要動手嗎 — distance to the nearest flip (phone's closed daily bars) → historical 1/7-day change rates + plan
function nmCur() {
  const o = {};
  for (const c of ['BTC', 'ETH']) {
    let closes = null, date = null;
    try { if (CTX[c]?.live?.candles) { const b = RL.closedBars(CTX[c].live.candles); closes = b.map(k => k.c); date = b.length ? ymd(b[b.length - 1].t) : null; } } catch { closes = null; }
    o[c] = NM.pickState(NMOVE, c, closes, date, LIVE?.coins?.[c]?.asof);
  }
  return o;
}
/** What to do if the nearest flip happens: TB.act on the new suggested share (+ MAX cost from the 買幣成本 model). */
function nmPlan(c, s) {
  if (!s || !holdingsSet()) return null;
  const px = twdPrice(c), B = coinBudget(c);
  if (!px || !(B > 0)) return null;
  const have = (num(S[c.toLowerCase()]) ?? 0) * px;
  const a = TB.act({ have, B, e: s.near.nextExpo, T: TBAND }); if (!a) return null;
  let cost = null;
  try {
    if (DEC && (a.kind === 'buy' || a.kind === 'sell' || a.kind === 'sellall')) {
      const cp = costParams();
      cost = a.kind === 'buy' ? DX.buyCost({ twd: a.amt, coin: c, route: cp.route, fee: cp.fee, premium: cp.premium, maker: cp.maker }, DEC.max.books)
        : DX.sellCost({ twd: a.amt, coin: c, route: cp.route, fee: cp.fee, maker: cp.maker }, DEC.max.books);
    }
  } catch { cost = null; }
  return { a, B, have, tgt: s.near.nextExpo * B, cost };
}
function nmPlanHtml(c, s) {
  const p = nmPlan(c, s); if (!p) return '';
  const ct = p.cost ? `，在 MAX 的成本約 ${ntd(p.a.amt * p.cost.total)}（${pctS(p.cost.total, 2)}，${p.a.kind === 'buy' ? '含 USDT 溢價、' : ''}價差與手續費，用「買幣成本」的設定）` : '';
  return `如果真的變了：你打算放在 ${c} 的錢 ${ntd(p.B)}，建議會變成放約 <strong>${ntd(p.tgt)}</strong>；你現在有 ${ntd(p.have)}，${TB.actHtml(p.a)}${ct}。`;
}
function nmHome() {
  const st = nmCur(), plan = {};
  for (const c of ['BTC', 'ETH']) { const p = nmPlan(c, st[c]); plan[c] = p ? NM.planShort(p.a) : ''; }
  return esc(NM.homeSentence(NMOVE, st, plan));
}
function nextMoveHtml() {
  try {
    const st = nmCur(), plans = {}, rate = XS.maxRate(XSRC, PRICES);
    for (const c of ['BTC', 'ETH']) plans[c] = nmPlanHtml(c, st[c]);
    const html = NM.nextMoveCard(NMOVE, st, plans, rate ? p => XS.twdOf(p, rate) : null), fd = FD.advPara(FDRIFT);   // v35
    const h = html.trimEnd(); return fd && h.endsWith('</section>') ? h.slice(0, -'</section>'.length) + fd + '</section>' : html;
  } catch (e) { return `<section class="card" id="nextmove"><h2>這週可能要動手嗎</h2><p class="warn">計算失敗：${esc(e.message || e)}</p></section>`; }
}
function spellsHtml() {
  try {
    const h = SP.spellsCard(SPELLS, spellCur(), LIVE).trimEnd();
    let x = ''; try { x = LF.section(LFLAT, spellCur()); } catch { x = ''; }   // v108
    return x && h.endsWith('</section>') ? h.slice(0, -'</section>'.length) + x + '</section>' : h;
  }
  catch (e) { return `<section class="card" id="spells"><h2>空手要等多久</h2><p class="warn">計算失敗：${esc(e.message || e)}</p></section>`; }
}
const ZH = FL.ACTION_ZH;
const p0 = e => `${Math.round((e ?? 0) * 100)}%`;
function changeBanner() {
  const cs = Object.entries(PENDING); if (!cs.length) return '';
  const lines = cs.map(([c, x]) => {
    const st = FL.revStat(FLIPS, c, x.kind);
    const hist = st ? `<span class="chg-sub">歷史上（${st.start.slice(0, 4)} 年起）${c} 這類變化有 ${pct0(st.full)} 在 14 天內又變回去${st.oos !== null ? `（2023 年起 ${pct0(st.oos)}）` : ''}。這是過去紀錄，不是預測。</span>` : '';
    return `<p class="chg-line" data-coin="${c}">${c} 建議從『${ZH[x.from]} ${p0(x.e0)}』改為『${ZH[x.to]} ${p0(x.e1)}』（依 ${closeMD(x.asof1)} 收盤）。上次看到是 ${closeMD(x.asof0)}。${hist}</p>`;
  }).join('');
  return `<div class="chg" role="status"><button type="button" class="chg-x" aria-label="知道了，關閉提醒">✕</button><div class="chg-head">建議變了</div>${lines}</div>`;
}
function dismissChange() {
  if (LIVE) FL.acknowledge(localStorage, Object.fromEntries(Object.keys(PENDING).map(c => [c, LIVE.coins[c]])));
  PENDING = {}; FL.setBadge(0);
  const el = document.getElementById('fc-change'); if (el) el.innerHTML = '';
}
function coinEvents(c) {
  const ctx = CTX[c];
  if (ctx) {
    const bars = RL.closedBars(ctx.live.candles);
    return { ev: FL.recoEvents(FL.recoRows(bars)), src: `手機抓到的已收完日K（${esc(ctx.live.candleSrc || '—')}，最新 ${FR.closeMDText(ymd(bars[bars.length - 1].t))}）` };
  }
  const F = FLIPS?.coins?.[c]; if (!F) return { ev: [], src: '—' };
  const ev = F.events.map(e => ({ date: e[0], kind: e[1], from: e[2], to: e[3], e0: e[4], e1: e[5], close: e[8], rev: e[9], revDays: e[10] }));
  return { ev, src: `預先算好的歷史（最新 ${FR.closeMDText(F.last_bar)}）` };
}
function recentCard() {
  if (!FLIPS) return '';
  const block = c => {
    const { ev, src } = coinEvents(c);
    const last = ev.slice(-10).reverse();
    const rv = e => e.rev === true ? `是（${e.revDays} 天後）` : e.rev === false ? '否' : '還不到 14 天';
    const rows = last.map(e => `<tr><td class="nowrap">${closeMD(e.date)}<div class="muted small">${e.date.slice(0, 4)}</div></td><td>${ZH[e.from]} → <strong>${ZH[e.to]}</strong><div class="muted small">${p0(e.e0)} → ${p0(e.e1)}｜${e.kind === 'trend' ? '趨勢翻轉' : '波動變化'}</div></td><td>${usd(e.close)}</td><td>${rv(e)}</td></tr>`).join('');
    const S = FLIPS.coins[c].stats;
    const sr = (lab, k) => `<tr><th>${lab}</th>${['full', 'is', 'oos'].map(p => { const x = S[p][k]; return `<td>${x.rev14 === null ? '—' : pct0(x.rev14)}<div class="muted small">${x.n_rev}／${x.n_done} 次，每年 ${x.per_yr}</div></td>`; }).join('')}</tr>`;
    return `<h3 class="sub">${c}</h3>
      <div class="scroll"><table class="bt"><thead><tr><th>收盤日</th><th>變化</th><th>收盤價</th><th>14 天內翻回</th></tr></thead><tbody>${rows || '<tr><td colspan="4">沒有資料</td></tr>'}</tbody></table></div>
      <p class="small muted">來源：${src}。</p>
      <div class="scroll"><table class="bt"><thead><tr><th>14 天內翻回的比例</th><th>全期<div class="muted small">${S.full.start.slice(0, 7)}～</div></th><th>樣本內<div class="muted small">～2022</div></th><th>樣本外<div class="muted small">2023～</div></th></tr></thead>
      <tbody>${sr('趨勢翻轉', 'trend')}${sr('波動變化', 'vol')}${sr('合計', 'all')}</tbody></table></div>`;
  };
  return `<section class="card" id="recent"><h2>最近建議變化</h2>
    ${block('BTC')}${block('ETH')}
    <p class="small">「趨勢翻轉」＝收盤價穿過 50 日或 200 日均線，建議在空手／減碼／持有之間移動；「波動變化」＝趨勢沒變，但 30 日波動讓建議比例跨過 67%（持有／減碼分界）。「翻回」＝之後 14 根日K內又回到原來的狀態。只用已收完的日K，每天收盤（台北早上 8 點）判斷一次，不偷看之後的價格；還沒滿 14 天的變化標「還不到 14 天」，不列入比例。</p>
    <p class="small muted">算法：<code>backtest/flip_stats.py</code> → <code>data/flips.json</code>（${esc(FLIPS.source)}，產生於 ${fmtTime(Date.parse(FLIPS.generated_at))}），規則與首頁冠軍模型相同（trend_vt@1，${esc(FLIPS.model)}）。2023 年以前是樣本內、之後是樣本外。首頁的「加碼」只出現在變化當天，隔天會依比例顯示持有或減碼，所以這裡不把「加碼 → 持有／減碼」（比例沒變）算成新的變化；照每天顯示的字算，BTC 全期每年變 ${FLIPS.coins.BTC.stats.full.label_changes_per_yr} 次、ETH ${FLIPS.coins.ETH.stats.full.label_changes_per_yr} 次。這只是翻回頻率，不是報酬，所以不涉及成本。翻回很常見是趨勢規則降低大跌的代價：研究顯示加確認天數或緩衝帶雖然少響一半，樣本外跌幅反而更深，所以規則不改（研究 CRYPTO-20261111-1245）。</p>
  </section>`;
}

// ======================= v4: 未來一週預測建議（來自每日預測帳本 data/live.json） =======================
let PVOTE = null;   // v116: data/peervote.json
let LIVE = null, EV = null, TRUST = null, DEV, FROWS = null, PEERS = null, PWAIT = null, EARLY = null;   // v75: FROWS, PEERS; v76: PWAIT; v77: EARLY
const ACT_CLS = { add: 'st-hold', hold: 'st-hold', reduce: 'st-reduce', out: 'st-out' };
const ACT_HINT = { add: '比前一天建議多放一些', hold: '維持建議的比例', reduce: '比全部放進去少', out: '先不要放' };
const STATUS_ZH = { champion: '冠軍（目前採用）', challenger: '挑戰者', reference: '基準（一直抱著）', retired: '退休' };
// candle date D closes at D+1 08:00 Taipei
const closeMD = s => { const d = new Date(s + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + 1); return `${d.getUTCMonth() + 1}/${d.getUTCDate()}`; };
const addDays = (s, n) => { const d = new Date(s + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
function coinBudget(c) {
  const total = num(S.total); if (!total) return null;
  const w = clamp((num(S.dcaW) ?? 5) / 100, 0, 1), sh = clamp((num(S.dcaBtc) ?? 100) / 100, 0, 1);
  return total * w * (c === 'BTC' ? sh : 1 - sh);
}
const holdingsSet = () => !!num(S.total) && (num(S.btc) !== null || num(S.eth) !== null);
function moneyLine(c) {
  const f = LIVE?.coins?.[c]; if (!f || !holdingsSet()) return '';
  const px = twdPrice(c) ?? (DEC ? f.price_usd * usdTwd().v : null), B = coinBudget(c);
  if (!px || B === null) return '';
  if (B <= 0) return `<p class="money small">你的計畫沒有配置 ${c}（到「進階 → 定期定額」可以調 BTC／ETH 比例）。</p>`;
  const have = (num(S[c.toLowerCase()]) ?? 0) * px, tgt = f.exposure * B;
  const act = TB.actHtml(TB.act({ have, B, e: f.exposure, T: TBAND }));   // v19: gap threshold from data/tradeband.json
  return `<p class="money">你打算放在 ${c} 的錢 ${ntd(B)}（總資產 × ${esc(S.dcaW)}%${c === 'BTC' ? ` × ${esc(S.dcaBtc)}%` : ` × ${100 - (num(S.dcaBtc) ?? 100)}%`}），建議放 <strong>${ntd(tgt)}</strong>。你現在有 ${ntd(have)}，${act}。</p>${WR.moneyText(f, B) ? `<p class="small badweek-ntd">${esc(WR.moneyText(f, B))}</p>` : ''}`;
}
// v28: the forecast price is the last daily close (Taipei 08:00 the day after f.asof), not "now"
function closeLabel(f) {
  const t = f?.asof ? Date.parse(f.asof + 'T00:00:00Z') + 86400000 : NaN;
  if (!Number.isFinite(t)) return '上次收盤';
  const x = new Date(t); return `${x.getUTCMonth() + 1}/${x.getUTCDate()} 早上 8 點收盤`;
}
// v29: 首頁一眼版 — visible: 建議、原因、什麼時候會變 (+ 運氣差的一週 only when money is in, + 金額 when holdings are set);
// everything else from v5–v28 is unchanged but folded into 「看 X 的細節」/「更多說明」 (progressive disclosure, same IDs).
// v30: when the yellow 「接近翻轉」 box (relLine, < 1% from the flip price) is showing, it already says the same price and
// action — so the plain trigger line is left empty instead of repeating it.
function trigHome(c) { try { if (relInfo(c)?.near) return ''; const t = NM.triggerLine(c, nmCur()[c]); return t ? esc(t + bsHome(c) + FD.homeClause(fdCur(c)) + paHome(c)) : ''; } catch { return ''; } }
// v106: 「放約 X%」是明天一口氣漲到的情況；差很多時真的轉成要放那天一般放多少（data/buysize.json ← backtest/buy_size.py）
function bsNow(c) { try { return BSZ.estimate(BSIZE, nmCur()[c]); } catch { return null; } }
function bsHome(c) { try { return BSZ.homeClause(bsNow(c)); } catch { return ''; } }
// v35: 翻轉價會自己移動 — projection from the phone's closed daily bars only (the same closes that produced the card's price)
function fdCur(c) {
  try {
    const s = nmCur()[c]; if (!s || s.src !== 'phone' || !CTX[c]?.live?.candles) return null;
    return FD.drift(s, RL.closedBars(CTX[c].live.candles).map(k => k.c));
  } catch { return null; }
}
const fdDetail = c => esc(FD.detailLine(c, fdCur(c), FDRIFT));
// v39: 明天收盤如果是…，建議會變成多少 — phone's closed bars + frozen rule (must reproduce the card's exposure); not when data is red
function ldDetail(c) {
  try {
    if (!LIVE?.coins?.[c] || !CTX[c]?.live?.candles) return '';
    const I = relInfo(c); if (!I || I.rel.level === 'red') return '';
    return LD.detailBlock(c, LD.ladder(LIVE.coins[c], I.bars), LADDER);
  } catch { return ''; }
}
// v36: 照建議進場的每一趟（data/trips.json，2023 年起）— past record, one plain line in the details
const tpDetail = c => { try { return esc(TP.detailLine(c, TRIPS)); } catch { return ''; } };
// v37: 照建議的錢跌下來要多久回到新高（data/underwater.json）— past record, one plain line in the details
const uwDetail = c => { try { return esc(UW.detailLine(c, UWATER)); } catch { return ''; } };
// v38: 手續費高一點，照建議還划算嗎（data/costsens.json）— past record, advanced card + one line under 買幣成本
function txHtml() { try { return TXD.taxDragCard(TAXD); } catch (e) { return `<section class="card" id="taxdrag"><h2>照建議做，在台灣要繳多少稅？稅後還划算嗎？</h2><p class="warn">計算失敗：${esc(e.message || e)}</p></section>`; } }   // v86
function cusHtml() { try { return CUS.custodyCard(TRIPS, LIVE); } catch (e) { return `<section class="card" id="custody"><h2>買了之後，幣放哪裡？交易所倒了怎麼辦？</h2><p class="warn">計算失敗：${esc(e.message || e)}</p></section>`; } }   // v88 (numbers from data/trips.json)
function etrHtml() { try { return ETR.etfRouteCard(ETFR, LIVE); } catch (e) { return `<section class="card" id="etfroute"><h2>可以改用美股比特幣 ETF（券商複委託）照建議做嗎？</h2><p class="warn">計算失敗：${esc(e.message || e)}</p></section>`; } }   // v89 (numbers from data/etfroute.json)
function csHtml() { try { return CSN.costSensCard(CSENS, DEC?.max?.vip?.[0]); } catch (e) { return `<section class="card" id="costsens"><h2>手續費高一點還划算嗎</h2><p class="warn">計算失敗：${esc(e.message || e)}</p></section>`; } }
function uwHtml() { try { return UW.underwaterCard(UWATER); } catch (e) { return `<section class="card" id="underwater"><h2>跌下來要多久回來</h2><p class="warn">計算失敗：${esc(e.message || e)}</p></section>`; } }
/** v45: latest 7 days per coin from the phone's closed bars (same frozen rule as flips.recoRows); null → file's own week. */
function moveRecaps() {
  const out = {};
  for (const c of ['BTC', 'ETH']) { try { out[c] = CTX[c]?.live?.candles ? MW.weekRecap(FL.recoRows(RL.closedBars(CTX[c].live.candles))) : null; } catch { out[c] = null; } }
  return out;
}
function moveHtml() { try { return MW.moveCard(MOVEW, moveRecaps()); } catch (e) { return `<section class="card" id="moveweeks"><h2>大跌／大漲的那一週：照建議 vs 一直抱著</h2><p class="warn">計算失敗：${esc(e.message || e)}</p></section>`; } }
/** v46: 大跌一週之後 — the latest closed bar's 7-day change + recommendation from the phone's closed bars (same rule). */
function dipNow() {
  const out = {};
  for (const c of ['BTC', 'ETH']) { try { out[c] = CTX[c]?.live?.candles ? DB.nowState(FL.recoRows(RL.closedBars(CTX[c].live.candles))) : null; } catch { out[c] = null; } }
  return out;
}
function dipHtml() { try { return DB.dipCard(DIPB, dipNow()); } catch (e) { return `<section class="card" id="dipbuy"><h2>大跌一週之後：現在買進 vs 照建議</h2><p class="warn">計算失敗：${esc(e.message || e)}</p></section>`; } }
// v47: 要放回最多，要漲到哪裡 — both flip prices from the phone's closed daily bars (else the weekly file for the same day)
function fpCur() {
  const o = {};
  for (const c of ['BTC', 'ETH']) {
    let closes = null, date = null;
    try { if (CTX[c]?.live?.candles) { const b = RL.closedBars(CTX[c].live.candles); closes = b.map(k => k.c); date = b.length ? ymd(b[b.length - 1].t) : null; } } catch { closes = null; }
    o[c] = FPM.pickPath(FPATH, c, closes, date, LIVE?.coins?.[c]?.asof);
  }
  return o;
}
function fpDetail(c) {
  try { const I = relInfo(c); if (I && I.rel.level === 'red') return ''; return esc(FPM.detailLine(c, fpCur()[c], FPATH)); } catch { return ''; }
}
// v101: 翻轉價還差很多：真正轉買那天的價格（data/buyprice.json ← backtest/buy_price.py）; today's gap = v47 fpCur (phone closed bars)
function bpNows() { const P = fpCur(), o = {}; for (const c of ['BTC', 'ETH']) { try { o[c] = BPM.nowGap(BPRICE, c, P[c]); } catch { o[c] = null; } } return o; }
function bpDetail(c) {
  try { const I = relInfo(c); if (I && I.rel.level === 'red') return ''; return esc(BPM.detailLine(c, BPRICE, bpNows()[c])); } catch { return ''; }
}
function bpHtml() { try { let x = ''; try { x = BSZ.advPara(BSIZE, { BTC: bsNow('BTC'), ETH: bsNow('ETH') }); } catch { x = ''; } return BPM.buyPriceCard(BPRICE, bpNows(), x); } catch (e) { return `<section class="card" id="buyprice"><h2>翻轉價還差很多（例：+19%）：等到建議真的轉成要放那天，價格會比今天貴多少？要等多久？</h2><p class="warn">計算失敗：${esc(e.message || e)}</p></section>`; } }
// v48: 空手的錢放銀行活儲（data/cashyield.json）
const cyDetail = c => { try { return esc(CYM.detailLine(c, CYIELD, LIVE)); } catch { return ''; } };
// v49: 如果今天才開始照做（data/startany.json）
const saDetail = c => { try { return esc(SAM.detailLine(c, STARTA, LIVE)); } catch { return ''; } };
// v51: 說「X% 會漲」，實際準不準（data/pupcal.json＋公開帳本已對答案的列）
const pcDetail = c => { try { return esc(PCM.detailLine(c, PUPC)); } catch { return ''; } };
function pcHtml() { try { return PCM.pupCalCard(PUPC, ANS ? PCM.liveBuckets(ANS) : null, LIVE); } catch (e) { return `<section class="card" id="pupcal"><h2>說「X% 會漲」，實際準不準？</h2><p class="warn">計算失敗：${esc(e.message || e)}</p></section>`; } }
function saHtml() { try { return SAM.startAnyCard(STARTA, LIVE); } catch (e) { return `<section class="card" id="startany"><h2>如果今天才開始照做，3 個月／1 年後會怎樣</h2><p class="warn">計算失敗：${esc(e.message || e)}</p></section>`; } }
// v52: 空手的錢留 USDT 還是換回台幣（data/usdtpark.json）
const upDetail = c => { try { return esc(UPM.detailLine(c, USDTP, LIVE)); } catch { return ''; } };
// v78: 8 週的實際對答案分得出好壞嗎？（data/promopower.json ← backtest/promo_power.py），放在每週檢討卡最後
function ppInto(html) { let b = ''; try { b = PPW.block(PPOW); } catch { b = ''; } return b ? html.replace(/<\/section>\s*$/, `${b}</section>`) : html; }
// v53: 每週檢討：這週有沒有換預測方法？（data/review.json ← forecast/review_export.py ← reports/review-*.md）
// v54: 每一年：照建議 vs 一直抱著（data/years.json ← backtest/year_by_year.py）
const yrDetail = c => { try { return esc(YRM.detailLine(c, YEARS)); } catch { return ''; } };
// v55: 留一部分一直抱著？（data/blend.json ← backtest/core_blend.py）
const blDetail = c => { try { return esc(BLM.detailLine(c, BLEND)); } catch { return ''; } };
// v56: 建議變成 0 時：一次賣完還是分幾天？（data/splitexit.json ← backtest/split_exit.py）
// v58: 要放加密幣的錢，BTC 和 ETH 怎麼分？（data/coinsplit.json ← backtest/coin_split.py）
// v59: 照建議贏一直抱著，是時機還是只是放得少？（data/sameavg.json ← backtest/same_avg.py）
function savgHtml() { try { return SAV.sameAvgCard(SAVG); } catch (e) { return `<section class="card" id="sameavg"><h2>照建議贏一直抱著，是時機抓得好，還是只是放得比較少？</h2><p class="warn">計算失敗：${esc(e.message || e)}</p></section>`; } }
// v63: 剛轉成加碼，會不會很快又變回空手？（data/quickexit.json ← backtest/quick_exit.py）
// v65: 有沒有辦法事先知道下週會大漲或大跌？（data/bigclues.json ← backtest/bigmove_clues.py）
// v83: 預測方法還正常嗎？（data/health.json weekly tables × LIVE.track daily）
function hlHtml() { try { return HL.healthCard(HEALTH, LIVE?.track); } catch (e) { return `<section class="card" id="health"><h2>預測方法還正常嗎？</h2><p class="warn">計算失敗：${esc(e.message || e)}</p></section>`; } }
const hlHome = () => { try { return HL.homeLine(HEALTH, LIVE?.track); } catch { return ''; } };
// v81: 「大動前兆」現在有沒有出現？2024 年後還準嗎？（data/precursors.json weekly + data/events.json precursors_now daily）
function pcuHtml() { try { return PRE.precursorsCard(PRECU, EV?.precursors_now, MWARN); } catch (e) { return `<section class="card" id="precursors"><h2>「大動前兆」現在有沒有出現？</h2><p class="warn">計算失敗：${esc(e.message || e)}</p></section>`; } }
const pcuWeek = () => { try { return PRE.weekExtra(PRECU, EV?.precursors_now); } catch { return ''; } };
const pcuNote = c => { try { return PRE.findingNote(PRECU, c); } catch { return ''; } };
function bcHtml() { try { return BC.bigCluesCard(BCLUE); } catch (e) { return `<section class="card" id="bigclues"><h2>有沒有辦法事先知道下週會大漲或大跌？</h2><p class="warn">計算失敗：${esc(e.message || e)}</p></section>`; } }
function qxHtml() { try { return QX.quickExitCard(QEXIT); } catch (e) { return `<section class="card" id="quickexit"><h2>剛轉成加碼，會不會很快又變回空手？</h2><p class="warn">計算失敗：${esc(e.message || e)}</p></section>`; } }
// v70: 用新台幣算，成績還一樣嗎？（data/twdview.json ← backtest/twd_view.py）
function twHtml() { try { return TWV.twdViewCard(TWDV); } catch (e) { return `<section class="card" id="twdview"><h2>用新台幣算，成績還一樣嗎？</h2><p class="warn">計算失敗：${esc(e.message || e)}</p></section>`; } }
// v66: 建議變了，我晚幾天才照做，會差多少？（data/execlag.json ← backtest/exec_lag.py）
// v90: 建議轉成買進那天，台幣還在銀行來得及嗎？（data/fundtiming.json ← backtest/fund_timing.py）
// v91: 已經從最高點跌了一半，是不是便宜了？（data/deepdrop.json ← backtest/deep_drop.py）
// v100: 空手時已經從最低點反彈一段了，要自己先買嗎？（data/rebound.json ← backtest/rebound_chase.py）
function rbHtml() { try { return RBD.reboundCard(RBND); } catch (e) { return `<section class="card" id="rebound"><h2>空手時價格已經從最低點反彈一段了，建議還是 0：要自己先買嗎？</h2><p class="warn">計算失敗：${esc(e.message || e)}</p></section>`; } }
function ddHtml() { try { return DDP.deepDropCard(DDROP); } catch (e) { return `<section class="card" id="deepdrop"><h2>已經從最高點跌了一半，是不是便宜了？現在買，還是等建議？</h2><p class="warn">計算失敗：${esc(e.message || e)}</p></section>`; } }
// v92: 一週只能看一次 App，照做會差多少？（data/weeklycheck.json ← backtest/weekly_check.py）
function wkHtml() { try { return WKC.weeklyCheckCard(WCHK); } catch (e) { return `<section class="card" id="weeklycheck"><h2>一週只能看一次 App，照做會差多少？</h2><p class="warn">計算失敗：${esc(e.message || e)}</p></section>`; } }
// v93: 一個幣空手時，它那份錢要不要拿去買另一個幣？（data/idlepool.json ← backtest/idle_pool.py）
function idlePoolHtml() { try { return IPL.idlePoolCard(IPOOL); } catch (e) { return `<section class="card" id="idlepool"><h2>一個幣空手時，它那份錢要不要拿去買另一個幣？</h2><p class="warn">計算失敗：${esc(e.message || e)}</p></section>`; } }
// v95: 建議只放一點點，我可以放多一點嗎？（data/sizeup.json ← backtest/size_up.py）
// v96: 想自己改一下做法？過去試過的答案，一張看完（只讀各卡資料檔自己的 verdict；不算新回測、不改建議）
function digHtml() {
  try { return DGS.digestCard({ execlag: XLAG, eventwait: EWAIT, weeklycheck: WCHK, fundtiming: FTIM, splitexit: SPLITX, earlyentry: EARLY, tradeband: TBAND, lateentry: LENTRY, dipstop: DSTOP,
    takeprofit: TPROF, breakeven: BEVEN, sizeup: SIZEUP, idlepool: IPOOL, coinsplit: CSPLIT, etfroute: ETFR, deepdrop: DDROP, rebound: RBND, quitcost: QCOST, rellag: RLAG, sameavg: SAVG, peervote: PVOTE }); }
  catch (e) { return `<section class="card" id="digest"><h2>想自己改一下做法？過去試過的答案，一張看完</h2><p class="warn">計算失敗：${esc(e.message || e)}</p></section>`; }
}
function sizeUpHtml() { try { return SZU.sizeUpCard(SIZEUP); } catch (e) { return `<section class="card" id="sizeup"><h2>建議只放一點點，我可以放多一點嗎？</h2><p class="warn">計算失敗：${esc(e.message || e)}</p></section>`; } }
// v97: 建議快要轉成買進：要不要先把台幣轉進 MAX？（data/prepalert.json ← backtest/prep_alert.py）
function paStates() { try { const s = nmCur(); return { BTC: s?.BTC || null, ETH: s?.ETH || null }; } catch { return null; } }
function paHtml() { try { return PA.prepAlertCard(PREPA, paStates()); } catch (e) { return `<section class="card" id="prepalert"><h2>建議快要轉成買進：要不要先把台幣轉進 MAX？</h2><p class="warn">計算失敗：${esc(e.message || e)}</p></section>`; } }
const paHome = c => { try { const t = PA.homeClause(nmCur()[c], PREPA); return t ? ' ' + t : ''; } catch { return ''; } };
function ftHtml() { try { return FT.fundTimingCard(FTIM); } catch (e) { return `<section class="card" id="fundtiming"><h2>建議轉成買進那天，台幣還在銀行來得及嗎？</h2><p class="warn">計算失敗：${esc(e.message || e)}</p></section>`; } }
// v98: 建議剛好在美國重要數據公布前變了：要等公布完再動手嗎？（data/eventwait.json ← backtest/event_wait.py）
function ewHtml() { try { return EW.eventWaitCard(EWAIT, EV, weekLine); } catch (e) { return `<section class="card" id="eventwait"><h2>建議剛好在美國重要數據公布前變了：要等公布完再動手嗎？</h2><p class="warn">計算失敗：${esc(e.message || e)}</p></section>`; } }
// v99: 我也有台股（0050）：台股大跌那週，幣也一起跌嗎？（data/stockweek.json ← backtest/stock_week.py）
function stockWeekHtml() { try { return SWK.stockWeekCard(STWK); } catch (e) { return `<section class="card" id="stockweek"><h2>我也有台股（0050）：台股大跌那週，幣也一起跌嗎？照建議能少賠嗎？</h2><p class="warn">計算失敗：${esc(e.message || e)}</p></section>`; } }
const ewWeek = () => { try { return EW.weekExtra(EWAIT, RN.timedEV(EV, Date.now())); } catch { return ''; } };   // v114: timed
const evNow = () => { try { return RN.timedEV(EV, Date.now()); } catch { return EV; } };   // v114
function rnHtml() { try { return RN.card(RNIGHT, { now: Date.now(), ev: EV }); }   /* v138: 下一次／剛公布 follow the phone clock */ catch (e) { return `<section class="card" id="relnight"><h2>數據公布那一晚：要半夜看盤嗎？</h2><p class="warn">計算失敗：${esc(e.message || e)}</p></section>`; } }   // v114
function xlHtml() { try { return XL.execLagCard(XLAG); } catch (e) { return `<section class="card" id="execlag"><h2>建議變了，我晚幾天才照做，會差多少？</h2><p class="warn">計算失敗：${esc(e.message || e)}</p></section>`; } }
// v62: 加碼之後價格跌破買進價，要不要自己先全賣？（data/dipstop.json ← backtest/dip_stop.py）
// v72: 照建議比一直抱著少賺很多，要不要改成一直抱著？（data/rellag.json ← backtest/rel_lag.py）
function rlHtml() { try { return RLG.relLagCard(RLAG); } catch (e) { return `<section class="card" id="rellag"><h2>照建議比一直抱著少賺很多，要不要改成一直抱著？</h2><p class="warn">計算失敗：${esc(e.message || e)}</p></section>`; } }
// v71: 加碼之後已經賺了，要不要自己先賣掉落袋？（data/takeprofit.json ← backtest/take_profit.py）
// v94: 建議變成 0 了，但我現在是賠的——要不要等回本再賣？（data/breakeven.json ← backtest/breakeven_wait.py）
function bevHtml() { try { return BEV.breakevenCard(BEVEN); } catch (e) { return `<section class="card" id="breakeven"><h2>建議變成 0 了，但我現在是賠的——要不要等回本再賣？</h2><p class="warn">計算失敗：${esc(e.message || e)}</p></section>`; } }
function tpHtml() { try { return TPF.takeProfitCard(TPROF); } catch (e) { return `<section class="card" id="takeprofit"><h2>加碼之後已經賺了，要不要自己先賣掉落袋？</h2><p class="warn">計算失敗：${esc(e.message || e)}</p></section>`; } }
function dsHtml() { try { return DS.dipStopCard(DSTOP); } catch (e) { return `<section class="card" id="dipstop"><h2>加碼之後價格跌破買進價，要不要自己先全賣？</h2><p class="warn">計算失敗：${esc(e.message || e)}</p></section>`; } }
// v61: 轉成加碼時已經漲很多了，還要跟嗎？（data/lateentry.json ← backtest/late_entry.py）
function leHtml() { try { return LE.lateEntryCard(LENTRY); } catch (e) { return `<section class="card" id="lateentry"><h2>轉成加碼時已經漲很多了，還要跟嗎？</h2><p class="warn">計算失敗：${esc(e.message || e)}</p></section>`; } }
// v60: 連賠好幾次，想放棄不照做了？過去放棄的代價（data/quitcost.json ← backtest/quit_cost.py）
function qcHtml() { try { return QC.quitCostCard(QCOST); } catch (e) { return `<section class="card" id="quitcost"><h2>連賠好幾次，想放棄不照做了？過去放棄的代價</h2><p class="warn">計算失敗：${esc(e.message || e)}</p></section>`; } }
function csplitHtml() { try { return CSM.coinSplitCard(CSPLIT); } catch (e) { return `<section class="card" id="coinsplit"><h2>要放加密幣的錢，BTC 和 ETH 怎麼分？</h2><p class="warn">計算失敗：${esc(e.message || e)}</p></section>`; } }
function seHtml() { try { return SEM.splitCard(SPLITX); } catch (e) { return `<section class="card" id="splitexit"><h2>建議變成 0 時：一次賣完還是分幾天？</h2><p class="warn">計算失敗：${esc(e.message || e)}</p></section>`; } }
function blHtml() { try { return BLM.blendCard(BLEND); } catch (e) { return `<section class="card" id="blend"><h2>留一部分一直抱著？照建議和抱著怎麼分</h2><p class="warn">計算失敗：${esc(e.message || e)}</p></section>`; } }
function yrHtml() { try { return YRM.yearsCard(YEARS); } catch (e) { return `<section class="card" id="years"><h2>每一年：照建議 vs 一直抱著</h2><p class="warn">計算失敗：${esc(e.message || e)}</p></section>`; } }
function rvHtml() { try { return ppInto(RVM.reviewCard(REVIEW, Date.now(), LIVE?.track?.champion?.scores?.n ?? 0, TRUST?.verification?.gap_adjusted)); } catch (e) { return `<section class="card" id="review"><h2>每週檢討：這週有沒有換預測方法？</h2><p class="warn">計算失敗：${esc(e.message || e)}</p></section>`; } }
function upHtml() { try { return UPM.usdtParkCard(USDTP, LIVE); } catch (e) { return `<section class="card" id="usdtpark"><h2>空手的錢：留在 USDT，還是換回台幣？</h2><p class="warn">計算失敗：${esc(e.message || e)}</p></section>`; } }
function cyHtml() { try { return CYM.cashYieldCard(CYIELD, LIVE); } catch (e) { return `<section class="card" id="cashyield"><h2>空手的錢放銀行活儲，會多多少</h2><p class="warn">計算失敗：${esc(e.message || e)}</p></section>`; } }
function fpHtml() { try { return FPM.fullPathCard(FPATH, fpCur()); } catch (e) { return `<section class="card" id="fullpath"><h2>要放回最多，要漲到哪裡</h2><p class="warn">計算失敗：${esc(e.message || e)}</p></section>`; } }
function tripsHtml() { try { return TP.tripsCard(TRIPS); } catch (e) { return `<section class="card" id="trips"><h2>每一次進場的結果</h2><p class="warn">計算失敗：${esc(e.message || e)}</p></section>`; } }
function coinBlock(c) {
  const f = LIVE.coins[c]; if (!f) return '';
  const e = f.exposure, sharePct = Math.round(e * 100), inMkt = e >= 0.005;
  const share = !inMkt ? '建議：<strong>先不要放</strong>（0%）' : `建議：放你打算投入 ${c} 的錢的 <strong>${sharePct}%</strong>${e >= 0.95 ? '（差不多全部）' : (e >= 0.4 && e <= 0.6) ? '（大約一半）' : ''}`;
  const bad = `<p class="badweek small">${esc(WR.homeLine(f, c, WRISK))}</p>`;
  return `<div class="fc" data-coin="${c}">
      <div class="fc-head"><span class="coin">${c}</span><span class="state-big ${ACT_CLS[f.action]}">${esc(f.action_zh)}</span><span class="muted small">${ACT_HINT[f.action]}</span></div>
      <div id="fc-rel-${c}" class="rel">${relLine(c)}</div>
      <p class="share">${share}</p>
      <p class="why">原因：${esc(f.reason)}</p>
      ${inMkt ? bad : ''}
      <p id="fc-trig-${c}" class="trig small">${trigHome(c)}</p>
      <div id="fc-money-${c}"></div>
      <details class="fc-more" data-coin="${c}"><summary>看 ${c} 的細節（盤中價、一週價格範圍、過去紀錄）</summary>
      <div id="fc-live-${c}" class="live">${liveLine(c)}</div>
      <div id="fc-ld-${c}">${ldDetail(c)}</div>
      <p id="fc-fp-${c}" class="small fp">${fpDetail(c)}</p>
      <p id="fc-bp-${c}" class="small bp">${bpDetail(c)}</p>
      <p id="fc-fd-${c}" class="small fd">${fdDetail(c)}</p>
      <p id="fc-tp-${c}" class="small tp">${tpDetail(c)}</p>
      <p id="fc-uw-${c}" class="small uw">${uwDetail(c)}</p>
      <p id="fc-yr-${c}" class="small yr">${yrDetail(c)}</p>
      <p id="fc-bl-${c}" class="small bl">${blDetail(c)}</p>
      <p id="fc-cy-${c}" class="small cy">${cyDetail(c)}</p>
      <p id="fc-up-${c}" class="small up-park">${upDetail(c)}</p>
      <p id="fc-sa-${c}" class="small sa">${saDetail(c)}</p>
      <p class="up">${esc(PU.DIR_TEXT)}</p>
      <p id="fc-pc-${c}" class="small pc">${pcDetail(c)}</p>
      <p class="small">一週後價格大概在 ${usd(f.price_usd * (1 + f.q10))}～${usd(f.price_usd * (1 + f.q90))} 之間（10 次有 8 次落在這裡；${closeLabel(f)} ${usd(f.price_usd)}）</p>
      <p id="fc-br-${c}" class="small br">${brDetail(c)}</p>
      ${inMkt ? '' : bad}
      ${OUTC ? `<p class="past small muted" data-coin="${c}">${esc(OC.homeLine(OUTC, c, f.action))}</p>` : ''}
      </details>
    </div>`;
}
// v68: 剛大漲／大跌一週之後，一週價格範圍還準嗎（phone's closed daily bars for the forecast's own candle date）
function brDetail(c) {
  const f = LIVE?.coins?.[c]; if (!f || !BNOISE) return '';
  let r = null;
  try { if (CTX[c]?.live?.candles) r = BRG.r7(RL.closedBars(CTX[c].live.candles), f.asof); } catch { r = null; }
  return BRG.line(BNOISE, c, r);
}
// v34: 8 點收盤後、正式建議更新前（約 08:00–08:30，或每日預測晚了），手機先照同一套規則算剛收完的那根日K
function preHome() {
  if (!LIVE) return '';
  const P = {};
  for (const c of ['BTC', 'ETH']) {
    const f = LIVE.coins[c], I = f && CTX[c] ? relInfo(c) : null; if (!I) continue;
    let p = PC.preview(f, I.bars);
    if (p && I.rel.level === 'red') p = { ok: false, why: 'unreliable' };
    P[c] = p;
  }
  const asof = LIVE.coins.BTC?.asof || LIVE.coins.ETH?.asof;
  return PC.homeLine(P, asof, !!TR.staleness(asof, Date.now()).level);
}
// v41: 手機沒連上網路（或網路太慢、App 用存下的資料）時，最上面說清楚是哪一天的資料、是不是已經舊了。這行取代 v9 的
// 「預測資料已 N 天沒更新」（原因多半在手機這邊）；預測紀錄檢查沒通過（⛔）照樣顯示。連上網路後自動重新整理。
let OFFINFO = { saved: false, at: null };
function staleTop() {
  const t = TR.topLine(LIVE, TRUST, Date.now(), DEV);
  const o = OFL.homeLine({ info: OFFINFO, online: navigator.onLine, asof: LIVE?.coins?.BTC?.asof || LIVE?.coins?.ETH?.asof, now: Date.now() });
  if (!o) return t;
  return t.includes('預測紀錄檢查沒通過') ? t + o : o;
}
// v67: iPhone 行事曆訂閱（data/signal.ics ← forecast/calendar_export.py，每天 08:20）
function calHome() { try { return CAL.homeLine(location); } catch { return ''; } }
// v121: 在幣安怎麼做 (js/binance.js; inputs only in localStorage 'cs-v121-binance'; no Binance API, no account, no orders)
let BNIN = null;
function bnPlans() {
  const tol = TB.tolOf(TBAND).tol; let minUsdt = 30; try { if (DEC) minUsdt = 1000 / usdTwd().v; } catch { /* keep 30 */ }
  return ['BTC', 'ETH'].filter(c => LIVE?.coins?.[c]).map(c => BN.plan({ coin: c, f: LIVE.coins[c], budget: BNIN.budget[c], holdQty: BNIN.qty[c], tol, minUsdt }));
}
function bnStale() { try { return !!TR.staleness(LIVE?.coins?.BTC?.asof || LIVE?.coins?.ETH?.asof, Date.now()).level; } catch { return false; } }
function bnRecs() {
  const o = {}; for (const c of ['BTC', 'ETH']) { const f = LIVE?.coins?.[c]; if (f) o[c] = `${f.action_zh} ${Math.round(f.exposure * 100)}%`; } return o;
}
// v124: 首頁「現在價格」下面的「什麼時候會變」— same state as trigHome (phone's closed daily bars → frozen rule's flip prices; the weekly
// file only when it is for the forecast's own date). The bars arrive with 進階 (~1.5 s), so the last line per forecast date is
// kept on this phone ('cs-v124-trig') and shown at once on the next open of the same forecast.
const TRIG_KEY = 'cs-v124-trig';
function heroTrigs() {
  const asof = LIVE?.coins?.BTC?.asof || LIVE?.coins?.ETH?.asof || '';
  let st = {}; try { st = nmCur(); } catch { st = {}; }
  const o = {}; for (const c of ['BTC', 'ETH']) { try { o[c] = NM.heroLine(NMOVE, c, st[c]); } catch { o[c] = ''; } }
  let saved = null; try { saved = JSON.parse(localStorage.getItem(TRIG_KEY) || 'null'); } catch { saved = null; }
  if (o.BTC || o.ETH) { try { localStorage.setItem(TRIG_KEY, JSON.stringify({ asof, lines: o })); } catch { /* storage blocked */ } }
  else if (saved?.asof && saved.asof === asof && saved.lines) { for (const c of ['BTC', 'ETH']) o[c] = typeof saved.lines[c] === 'string' ? saved.lines[c] : ''; }
  return o;
}
// v153: while 進階 is still loading the daily bars and no line is known for this forecast date yet, keep the box's place
// (NM.heroWait, min-height = its last real height on this phone) instead of inserting ~170 px later; after the bars arrive
// (or fail) pxUpdate → heroTrigUpdate replaces it with the line or with nothing.
function trigH() { try { return Number(localStorage.getItem(NM.TRIG_H_KEY)) || NaN; } catch { return NaN; } }
function heroTrigHtml() {
  if (bnStale()) return '';   // stale forecast: no trigger (same as the tiles)
  try { const h = NM.heroBlock(heroTrigs()); return h || (ADV === 'loading' ? NM.heroWait(trigH()) : ''); } catch { return ''; }
}
function heroTrigUpdate() {
  const w = document.getElementById('hero-trig'); if (!w) return;
  const h = heroTrigHtml(); if (w.innerHTML !== h) { w.innerHTML = h; NM.applyWait(w); }
  const b = w.querySelector('#hero-trig-box:not([data-wait])');
  if (b) { const px = Math.round(b.getBoundingClientRect().height); if (px >= 40 && px <= 600) { try { localStorage.setItem(NM.TRIG_H_KEY, String(px)); } catch { /* storage blocked */ } } }
}
// v123: the top of the page. One big line, one coloured tile per coin (the Binance verbs), then the live price.
function heroCard() {
  const any = LIVE?.coins?.BTC || LIVE?.coins?.ETH; if (!any) return '';
  try {
    BNIN = BN.loadInputs(localStorage);
    return `<section class="card hero" id="today">
      <div id="fc-change">${changeBanner()}</div>
      <div id="fc-stale-wrap">${staleTop()}</div>
      <div id="fc-pre-wrap">${preHome()}</div>
      ${BN.heroHtml({ plans: bnPlans(), stale: bnStale(), recs: bnRecs(), label: closeLabel(any) })}
      <div id="px-wrap">${pxHtml()}</div>
      <div id="hero-trig">${heroTrigHtml()}</div>
    </section>`;
  } catch (e) { return `<section class="card hero" id="today"><p class="warn">首頁計算失敗：${esc(e.message || e)}</p></section>`; }
}
function binanceCard() {
  const any = LIVE?.coins?.BTC || LIVE?.coins?.ETH; if (!any) return '';
  try {
    BNIN = BN.loadInputs(localStorage);
    return BN.cardHtml({ plans: bnPlans(), stale: bnStale(), inputs: BNIN, label: closeLabel(any), prices: { BTC: LIVE.coins.BTC?.price_usd, ETH: LIVE.coins.ETH?.price_usd } });
  } catch (e) { return `<section class="card bn" id="binance"><h2>在幣安怎麼做</h2><p class="warn">計算失敗：${esc(e.message || e)}</p></section>`; }
}
function bnWire() {
  const root = $('#binance'); if (!root || !BNIN) return;
  root.addEventListener('input', e => {
    const t = e.target; if (!t?.dataset?.bn) return;
    BNIN[t.dataset.bn][t.dataset.coin] = t.value; BN.saveInputs(localStorage, BNIN);
    $('#bn-out').innerHTML = BN.resultHtml(bnPlans(), bnStale(), bnRecs());
  });
  $('#bn-clear')?.addEventListener('click', () => {
    BNIN = { budget: { BTC: '', ETH: '' }, qty: { BTC: '', ETH: '' } }; BN.saveInputs(localStorage, BNIN);
    root.querySelectorAll('input[data-bn]').forEach(i => { i.value = ''; });
    $('#bn-out').innerHTML = BN.resultHtml(bnPlans(), bnStale(), bnRecs());
  });
}
// v123: homepage order = 一行大字＋每幣方塊＋現在價格 → 幣安下單 → 小成績單 → (收起來) 為什麼這樣建議、本週大事
function homeTop() {
  return heroCard() + binanceCard() + trackCard()
    + `<details class="home-more" id="home-more"><summary>為什麼這樣建議？（原因、一週價格範圍、過去紀錄、本週大事）</summary>${forecastCard()}${weekCard(evNow(), pcuWeek() + ewWeek())}</details>`;
}
function forecastCard() {
  const any = LIVE.coins.BTC || LIVE.coins.ETH; if (!any) return '';
  return `<section class="card forecast" id="forecast">
    <h2>未來一週預測建議</h2>
    <p class="small muted">${closeMD(any.asof)} → ${closeMD(any.target_date)}（依每天早上 8 點的收盤價，每天更新一次）</p>
    ${coinBlock('BTC')}${coinBlock('ETH')}
    <div id="jr-hint-wrap">${JR.homeHint(JR.load(localStorage), LIVE)}</div>
    <p class="small muted">「打算投入的錢」是你願意放在這個幣的上限。建議只看趨勢和波動，<strong>還沒有證明能贏過一直抱著</strong>；它的主要作用是大跌時少虧。</p>
    <details class="fc-more" id="fc-more-all"><summary>更多說明（空手多久、這週動手的機率、要不要每天微調、加到行事曆）</summary>
    <p id="fc-spell" class="small spell-home">${spellHome()}</p>
    <p id="fc-next" class="small next-home">${nmHome()}</p>
    ${holdingsSet() ? '' : '<p class="small muted">想直接看要買賣多少錢：打開下面「進階 → 我的部位」填總資產和持有數量，這裡就會換算成金額。</p>'}
    ${TB.homeNote(TBAND) ? `<p class="small muted tb-note">${esc(TB.homeNote(TBAND))}</p>` : ''}
    ${calHome()}
    </details>
  </section>`;
}
function trackCard() {
  const T = LIVE.track, ch = T.champion, b = T.baseline;
  const first = ch.first, ns = ch.scores?.n || 0;
  const nDays = Math.ceil((ch.n_forecasts || 0) / 2);
  const since = nDays < 14 ? `第 ${nDays} 天` : `${(nDays / 7).toFixed(0)} 週`;
  const hit = (ns ? ST.hitIntro(ch.scores, b?.scores) : null) ?? `第一批預測要到 ${first ? closeMD(addDays(first, 7)) : '—'} 才能對答案。`;   // v64: 白話「對答案」句
  const ret = x => x?.paper?.equity ? `${ntd(x.paper.equity)}<div class="muted small">${pct(x.paper.equity / T.paper_start_twd - 1, 2)}</div>` : '—';
  const W = LIVE.walkforward?.models, wc = W?.[LIVE.champion.key], wb = W?.[LIVE.baseline];
  const hist = wc && wb ? `<p class="small">回測（${wc.start.slice(0, 4)} 年起，每天只用當天以前的資料，BTC、ETH 各半）：照建議年化 ${pct(wc.cagr)}、最慘時虧 ${pctS(-wc.maxdd, 0)}；一直抱著年化 ${pct(wb.cagr)}、最慘時虧 ${pctS(-wb.maxdd, 0)}。猜漲跌的準確度 ${pct0(wc.hit)}，跟丟銅板差不多。</p>` : '';
  return `<section class="card track" id="track">
    <h2>預測成績單</h2>
    <p class="small" id="track-rec">${TBR.recordLine(ch, first ? closeMD(first) : '', nDays, first ? closeMD(addDays(first, 7)) : '', TRUST?.forecasts)}</p>
    <div class="kpis two">
      <div><div class="label">虛擬投資：照建議</div><div class="num sm">${ret(ch)}</div></div>
      <div><div class="label">虛擬投資：一直抱著</div><div class="num sm">${ret(b)}</div></div>
    </div>
    <p class="small track-brief" id="track-brief">${TBR.brief(T)}</p>
    ${hlHome()}
    ${TBR.more(`<p class="small">從 ${first ? closeMD(first) : '—'} 開始，每天記錄一次預測（目前 ${ch.n_forecasts} 筆，兩個幣合計），記錄後不能修改。${hit}</p>
    ${SN.paperLine(SNOISE, T)}${ns ? SN.hitLine(SNOISE, ns, ch.scores.hit) : ''}
    <p class="small muted">各用虛擬 NT$100 萬（BTC、ETH 各半）、每天照建議調整，已扣手續費和台幣買 USDT 的溢價。不是真的錢。</p>
    ${hist}
    <p class="warn">實際紀錄才剛開始（${since}）。至少要累積 8 週，系統才會開始比較不同的預測方法，表現更好的才會換上來；在那之前，請把建議當參考就好。</p>`)}
    ${PL.box(PLOG, T, LIVE.champion.key, LIVE.baseline)}
    ${AN.block(ANS, BNOISE)}
    ${(() => { try { return FW.block(FW.table(SROWS, (LIVE.models || []).map(m => m.key)), BRN, LIVE.champion?.key, LIVE.baseline); } catch { return ''; } })()}
  </section>`;
}
function modelsCard() {
  if (!LIVE) return '';
  const W = LIVE.walkforward?.models || {};
  const f = (x, d = 4) => x === null || x === undefined ? '—' : Number(x).toFixed(d);
  const rows = LIVE.models.map(m => { const w = W[m.key] || {};
    return `<tr${m.status === 'champion' ? ' class="hl"' : ''}><th>${esc(m.name)}<div class="muted small">${esc(m.key)}｜${STATUS_ZH[m.status] || m.status}</div></th><td>${m.n_forecasts}／${m.scores?.n || 0}</td><td>${f(m.scores?.brier)}</td><td>${m.paper?.equity ? ntd(m.paper.equity) : '—'}</td><td>${f(w.brier)}</td><td>${pct(w.cagr)}</td><td>${pct(w.maxdd, 0)}</td></tr>`; }).join('');
  return `<section class="card" id="models"><h2>預測模型與自我改善機制</h2>
    <p class="small">每天早上 8 點收盤後，所有登記的模型各自預測 BTC、ETH 未來 7 天（上漲機率、價格區間、建議部位），寫進只能新增、不能改的帳本（每筆都有雜湊鏈，並推到公開 GitHub）。7 天到期就自動評分，每個模型也各自跑一個虛擬 NT$100 萬的投資組合。每週檢討一次：挑戰者要實際累積 ≥ 8 週，而且「預測分數（Brier）」和「虛擬投資的風險調整報酬」都顯著比冠軍好、歷史回測不更差、最大跌幅不多跌 5 個百分點以上，才會取代冠軍。模型程式碼一登記就凍結；想改參數只能登記新版本、從零開始累積紀錄。</p>
    <div class="scroll"><table class="bt"><thead><tr><th>模型</th><th>實盤預測／已評分</th><th>實盤 Brier</th><th>虛擬投資</th><th>回測 Brier</th><th>回測年化</th><th>回測最大跌幅</th></tr></thead><tbody>${rows}</tbody></table></div>
    ${(() => { try { return PEER.block(FROWS, LIVE, PEERS, PVOTE); } catch { return ''; } })()}
    <p class="small muted" id="pup-note">${esc(PU.advNote(LIVE))}</p>
    ${RB.robustLine()}
    ${CH.closeHourLine()}
    ${OF.overfitLine()}
    ${SN.advBlock(SNOISE)}
    <p class="small muted">Brier：預測機率和實際結果的平方差，越低越好（永遠猜 50% = 0.25）。回測期間 ${esc(W[LIVE.champion.key]?.start || '—')}～${esc(W[LIVE.champion.key]?.end || '—')}，每天只用當天以前的資料。帳本：<a href="${esc(LIVE.ledger.repo)}" target="_blank" rel="noopener">GitHub coin-signal/ledger</a>（最後一筆雜湊 ${esc((LIVE.ledger.last_hash || '').slice(0, 12))}…）。預測產生於 ${fmtTime(Date.parse(LIVE.generated_at))}。</p>
  </section>`;
}
const advOpen = () => localStorage.getItem('adv-open') === '1';

// ======================= v84: 我的資料備份（只在這支手機；備份碼由宗自己複製） =======================
let BK_ENV = { standalone: false, persisted: null };
async function bkEnv() {
  const standalone = !!(window.navigator.standalone || window.matchMedia?.('(display-mode: standalone)').matches);
  let persisted = null;
  try {
    if (navigator.storage?.persisted) {
      persisted = await navigator.storage.persisted();
      const sum = BK.summary(BK.read(localStorage));
      if (!persisted && navigator.storage.persist && (sum.journal || sum.position)) persisted = await navigator.storage.persist();   // only once there is something worth keeping
    }
  } catch { persisted = null; }
  BK_ENV = { standalone, persisted };
}
function backupCard() {
  const sum = BK.summary(BK.read(localStorage));
  const lines = BK.statusLines(sum, BK_ENV);
  return `<section class="card" id="backup"><h2>我的資料備份（換手機、清除資料前）</h2>
    <ul class="facts small">${lines.map(l => `<li>${esc(l)}</li>`).join('')}</ul>
    <p class="small">「我的部位」「定期定額」「買幣成本」的設定和「我的決策紀錄」都<strong>只存在這支手機</strong>，不會傳到任何地方。換手機、刪掉主畫面 App、清除網站資料，或從 Safari 改用主畫面 App 之前，先把備份碼存起來。</p>
    <p class="small"><button type="button" class="bk-make">產生備份碼</button> <button type="button" class="bk-copy" hidden>複製</button> <button type="button" class="bk-file" hidden>存成檔案</button></p>
    <textarea class="bk-out" rows="3" readonly hidden aria-label="備份碼"></textarea>
    <p class="bk-msg small" aria-live="polite"></p>
    <h3 class="sub">還原</h3>
    <p class="small">在新手機（或另一邊的 App／網頁）打開這張卡，把備份碼整段貼上。設定會換成備份裡的；決策紀錄會合併（同一天同一個幣以備份為準），這支手機原有的紀錄不會被刪掉。</p>
    <textarea class="bk-in" rows="3" placeholder='貼上備份碼（開頭是 {"format":"coin-signal-backup"）' aria-label="貼上備份碼"></textarea>
    <p class="small"><button type="button" class="bk-restore">還原</button></p>
    <p class="bk-rmsg small" aria-live="polite"></p>
    <p class="small muted">備份碼裡有你填的總資產和持有數量，請存在自己的地方（例如備忘錄或 iCloud 檔案），不要貼給別人。這不是投資建議。</p>
  </section>`;
}
function backupClick(e) {
  const card = e.target.closest('#backup'); if (!card) return false;
  const out = card.querySelector('.bk-out'), msg = card.querySelector('.bk-msg');
  if (e.target.closest('.bk-make')) {
    out.value = BK.makeBackup(localStorage); out.hidden = false; card.querySelector('.bk-copy').hidden = false; card.querySelector('.bk-file').hidden = false;
    const s = BK.summary(BK.read(localStorage)); msg.textContent = `已產生（決策紀錄 ${s.journal} 筆、部位${s.position ? '有填' : '沒填'}）。按「複製」貼到備忘錄，或「存成檔案」。`; return true;
  }
  if (e.target.closest('.bk-copy')) {
    const done = () => { msg.textContent = '已複製。'; }, fail = () => { out.select(); msg.textContent = '這支手機不讓 App 直接複製，已幫你選取，請長按 → 拷貝。'; };
    try { navigator.clipboard?.writeText ? navigator.clipboard.writeText(out.value).then(done, fail) : fail(); } catch { fail(); } return true;
  }
  if (e.target.closest('.bk-file')) {
    try {
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([out.value], { type: 'application/json' }));
      a.download = `coin-signal-backup-${BK.taipei(Date.now()).slice(0, 10)}.json`; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 10000); msg.textContent = '已存成檔案（iPhone 會問要存到「檔案」的哪裡）。';
    } catch { msg.textContent = '這支手機不能直接存檔，請改用「複製」。'; }
    return true;
  }
  if (e.target.closest('.bk-restore')) {
    const rmsg = card.querySelector('.bk-rmsg'), p = BK.parseBackup(card.querySelector('.bk-in').value);
    if (p.error) { rmsg.textContent = p.error; rmsg.className = 'bk-rmsg small warn-inline'; return true; }
    if (!confirm(`要還原${p.made ? ` ${p.made} 的` : ''}備份嗎？（決策紀錄 ${p.summary.journal} 筆、部位${p.summary.position ? '有填' : '沒填'}；設定會換成備份裡的）`)) return true;
    const r = BK.restore(localStorage, p);
    if (!r.ok) { rmsg.textContent = r.error; rmsg.className = 'bk-rmsg small warn-inline'; return true; }
    rmsg.textContent = `已還原：現在決策紀錄 ${r.summary.journal} 筆。重新載入中…`; rmsg.className = 'bk-rmsg small ok-inline';
    setTimeout(() => location.reload(), 800); return true;
  }
  return false;
}

// ======================= v12: 我的決策紀錄（只存在這支手機） =======================
function journalHtml() {
  const barsByCoin = {}, srcs = [];
  for (const c of ['BTC', 'ETH']) if (CTX[c]) { barsByCoin[c] = RL.closedBars(CTX[c].live.candles); srcs.push(`${c} ${CTX[c].live.candleSrc || '—'}，最新 ${FR.closeMDText(ymd(barsByCoin[c][barsByCoin[c].length - 1].t))}`); }
  const budgets = {}, holdPct = {};
  for (const c of ['BTC', 'ETH']) {
    const B = coinBudget(c); budgets[c] = B && B > 0 ? B : null;
    const q = num(S[c.toLowerCase()]), px = twdPrice(c);
    if (budgets[c] && q !== null && px) holdPct[c] = String(Math.round(q * px / budgets[c] * 1000) / 10);
  }
  return JR.journalCard({ list: JR.load(localStorage), live: LIVE, barsByCoin, src: srcs.join('；'), budgets, holdPct, costs: OUTC?.costs || JR.DEFAULT_COSTS });
}
function refreshJournal() {
  const c = document.getElementById('journal'); if (c) c.outerHTML = journalHtml();
  const h = document.getElementById('jr-hint-wrap'); if (h && LIVE) h.innerHTML = JR.homeHint(JR.load(localStorage), LIVE);
}
function journalSave(c) {
  const box = document.querySelector(`.jr-form[data-coin="${c}"]`); if (!box) return;
  const choice = box.querySelector(`input[name="jr-choice-${c}"]:checked`)?.value;
  const B = coinBudget(c);
  const r = JR.makeEntry({ coin: c, f: LIVE?.coins?.[c], choice, pctText: box.querySelector('.jr-pct').value, amountText: box.querySelector('.jr-amt').value, budget: B && B > 0 ? B : null });
  if (r.error) { const m = box.querySelector('.jr-msg'); if (m) { m.textContent = r.error; m.className = 'jr-msg small warn-inline'; } return; }
  if (!JR.save(localStorage, JR.upsert(JR.load(localStorage), r.entry))) { const m = box.querySelector('.jr-msg'); if (m) m.textContent = '這支手機不能存資料（可能是私密瀏覽）。'; return; }
  refreshJournal();
  const m = document.querySelector(`.jr-msg[data-coin="${c}"]`); if (m) { m.textContent = '已記下。'; m.className = 'jr-msg small ok-inline'; }
}
// v50: open the 進階 group(s) around a card (and remember it) before jumping to it
function openGroupsAround(target) {
  if (!target) return;
  const opened = AG.openAround(target); if (!opened.length && !document.getElementById('adv')?.open) return;
  if (opened.length) { const s = AG.loadOpen(localStorage); opened.forEach(id => s.add(id)); AG.saveOpen(localStorage, s); }
  if (document.getElementById('adv')?.open) localStorage.setItem('adv-open', '1');
  syncAllBtn();
}
function syncAllBtn() {
  const b = document.querySelector('#adv .ix-all'); if (!b) return;
  b.textContent = [...document.querySelectorAll('#adv details.adv-grp')].every(d => d.open) ? '全部收起' : '全部打開';
}
async function goJournal() {
  const adv = $('#adv'); if (!adv) return;
  if (!adv.open) { adv.open = true; localStorage.setItem('adv-open', '1'); }
  for (let i = 0; i < 100 && !document.getElementById('journal'); i++) await new Promise(r => setTimeout(r, 100));
  openGroupsAround(document.getElementById('journal'));   // v50
  document.getElementById('journal')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// v146: first.js (loaded before this file) already started data/live.json and data/tradeband.json and drew the top of the page;
// the first full render takes those two downloads over instead of asking again. Later redraws (↻, background update) fetch fresh.
function early(k) {
  const E = globalThis.__csEarly, p = E?.[k]; if (E) delete E[k];
  const url = k === 'live' ? 'data/live.json' : 'data/tradeband.json';
  return p ? p.catch(() => fetch(url, { cache: 'no-cache' })) : fetch(url, { cache: 'no-cache' });
}
async function render(force = false) {
  const el = $('#content');
  if (!el.querySelector('#today')) el.innerHTML = '<p class="loading">載入中…</p>';   // v122: on a redraw keep the old screen until the new one is ready
  if (force) swFresh();   // v122: ↻ = network first for a few seconds
  pxStart();   // v122: the live price starts loading at once, not after 進階
  // v119 (system optimization): start every data download at once. Before, ~70 files were fetched one after another, so on a
  // slow phone the homepage waited ~70 network round trips. Each value is still awaited and assigned in the same order with
  // the same keep-the-last-good-copy fallback, so what is shown is unchanged; only the waiting overlaps.
  const PF = {
    LIVE: early('live').then(r => { OFFINFO = OFL.savedInfo(r.headers); return r.ok ? r.json() : null; }),   // v41
    EV: fetch('data/events.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null),
    OUTC: fetch('data/outcomes.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null),
    WRISK: fetch('data/weekrisk.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null),
    SPELLS: fetch('data/spells.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null),
    NMOVE: fetch('data/nextmove.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null),
    FDRIFT: fetch('data/flipdrift.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null),
    TRIPS: fetch('data/trips.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null),
    MOVEW: fetch('data/moveweeks.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null),
    DIPB: fetch('data/dipbuy.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null),
    CYIELD: fetch('data/cashyield.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null),
    STARTA: fetch('data/startany.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null),
    USDTP: fetch('data/usdtpark.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null),
    YEARS: fetch('data/years.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null),
    BLEND: fetch('data/blend.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null),
    SPLITX: fetch('data/splitexit.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null),
    CSPLIT: fetch('data/coinsplit.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null),
    SAVG: fetch('data/sameavg.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null),
    QCOST: fetch('data/quitcost.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null),
    LENTRY: fetch('data/lateentry.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null),
    DSTOP: fetch('data/dipstop.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null),
    TPROF: fetch('data/takeprofit.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null),
    BEVEN: fetch('data/breakeven.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null),
    RLAG: fetch('data/rellag.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null),
    HEALTH: fetch('data/health.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null),
    PRECU: fetch('data/precursors.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null),
    MWARN: fetch('data/movewarn.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null),
    BCLUE: fetch('data/bigclues.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null),
    QEXIT: fetch('data/quickexit.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null),
    XLAG: fetch('data/execlag.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null),
    EWAIT: fetch('data/eventwait.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null),
    RNIGHT: fetch('data/releasenight.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null),
    BRN: fetch('data/briernoise.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null),
    PPOW: fetch('data/promopower.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null),
    STWK: fetch('data/stockweek.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null),
    TWDV: fetch('data/twdview.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null),
    REVIEW: fetch('data/review.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null),
    PUPC: fetch('data/pupcal.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null),
    FPATH: fetch('data/fullpath.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null),
    UWATER: fetch('data/underwater.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null),
    CSENS: fetch('data/costsens.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null),
    TAXD: fetch('data/taxdrag.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null),
    ETFR: fetch('data/etfroute.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null),
    DDROP: fetch('data/deepdrop.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null),
    RBND: fetch('data/rebound.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null),
    BPRICE: fetch('data/buyprice.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null),
    BSIZE: fetch('data/buysize.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null),
    LFLAT: fetch('data/longflat.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null),
    WCHK: fetch('data/weeklycheck.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null),
    IPOOL: fetch('data/idlepool.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null),
    SIZEUP: fetch('data/sizeup.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null),
    PREPA: fetch('data/prepalert.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null),
    FTIM: fetch('data/fundtiming.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null),
    LORD: fetch('data/limitorder.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null),
    LADDER: fetch('data/ladder.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null),
    TBAND: early('tband').then(r => r.ok ? r.json() : null),
    TRUST: fetch('data/trust.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null),
    FLIPS: fetch('data/flips.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null),
    TESTED: fetch('data/tested_signals.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null),
    INTRA: fetch('data/intraday.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null),
    SNOISE: fetch('data/scorenoise.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null),
    EARLY: fetch('data/earlyentry.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null),
    PWAIT: fetch('data/premwait.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null),
    PEERS: fetch('data/peers.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null),
    PVOTE: fetch('data/peervote.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null),
    BNOISE: fetch('data/bandnoise.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null),
    XSRC: fetch('data/xsrc.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null),
    PLOG: fetch('ledger/paper.jsonl', { cache: 'no-cache' }).then(r => r.ok ? r.text() : null),   // v33
    LEDGER: Promise.all(['forecasts', 'scores'].map(n => fetch(`ledger/${n}.jsonl`, { cache: 'no-cache' }).then(r => r.ok ? r.text() : null))),   // v42
  };
  for (const p of Object.values(PF)) p.catch(() => {});   // failures are handled where each one is awaited
  // v122: draw the top (recommendation + 現在價格 + 在幣安怎麼做) as soon as live.json and the trade-band file are in, if the
  // other ~70 files are not all there within 250 ms (first visit / slow network). The full page below then replaces it.
  // On a repeat open everything comes from the phone's copy within a few ms, so this early pass is skipped (no double work).
  const btP = (!BT || !DEC || !DCA) ? Promise.all(['backtest', 'decision', 'dca'].map(n => fetch(`data/${n}.json`).then(r => r.json()))) : null;
  btP?.catch(() => {});
  if (!el.querySelector('#today')) {
    const all = Promise.allSettled([...Object.values(PF), btP].filter(Boolean)).then(() => true);
    const quick = await Promise.race([all, new Promise(r => setTimeout(() => r(false), 250))]);
    if (!quick) {
      const [lv, tb] = await Promise.allSettled([PF.LIVE, PF.TBAND]);
      if (lv.status === 'fulfilled' && lv.value) {
        LIVE = lv.value; if (tb.status === 'fulfilled' && tb.value) TBAND = tb.value;
        try { el.innerHTML = heroCard() + binanceCard() + '<p class="loading">其他內容載入中…</p>'; NM.applyWait(el); bnWire(); } catch {}
      }
    }
  }
  // v158 (Duet item 3): backtest.json / decision.json / dca.json are only used by the advanced cards (plus a few optional homepage
  // lines when the user typed holdings or a Binance amount). Before, the homepage waited for them (backtest.json is the largest
  // data file), and if any of the three failed the whole page became an error card. Now they load alongside, the homepage is
  // drawn without waiting for them, and a failure only degrades the advanced section (see advFilesReady).
  const advFilesReady = (async () => {
    try {
      if (btP) [BT, DEC, DCA] = await btP;
      if (!BT || !DEC || !DCA) [BT, DEC, DCA] = await Promise.all(['backtest', 'decision', 'dca'].map(n => fetch(`data/${n}.json`).then(r => r.json())));
      return !!(BT && DEC && DCA);
    } catch { return false; }
  })();
  const advPending = !BT || !DEC || !DCA;   // v158: true when this render started without the advanced-only files
  try { LIVE = await PF.LIVE; } catch { LIVE = LIVE || null; OFFINFO = { saved: true, at: null }; }   // v41 (v119: started in PF above)
  try { EV = await PF.EV || EV; } catch { EV = EV || null; }
  try { OUTC = await PF.OUTC || OUTC; } catch { OUTC = OUTC || null; }
  try { WRISK = await PF.WRISK || WRISK; } catch { WRISK = WRISK || null; }
  try { SPELLS = await PF.SPELLS || SPELLS; } catch { SPELLS = SPELLS || null; }
  try { NMOVE = await PF.NMOVE || NMOVE; } catch { NMOVE = NMOVE || null; }
  try { FDRIFT = await PF.FDRIFT || FDRIFT; } catch { FDRIFT = FDRIFT || null; }   // v35
  try { TRIPS = await PF.TRIPS || TRIPS; } catch { TRIPS = TRIPS || null; }   // v36
  try { MOVEW = await PF.MOVEW || MOVEW; } catch { MOVEW = MOVEW || null; }   // v45
  try { DIPB = await PF.DIPB || DIPB; } catch { DIPB = DIPB || null; }   // v46
  try { CYIELD = await PF.CYIELD || CYIELD; } catch { CYIELD = CYIELD || null; }   // v48
  try { STARTA = await PF.STARTA || STARTA; } catch { STARTA = STARTA || null; }   // v49
  try { USDTP = await PF.USDTP || USDTP; } catch { USDTP = USDTP || null; }   // v52
  try { YEARS = await PF.YEARS || YEARS; } catch { YEARS = YEARS || null; }   // v54
  try { BLEND = await PF.BLEND || BLEND; } catch { BLEND = BLEND || null; }   // v55
  try { SPLITX = await PF.SPLITX || SPLITX; } catch { SPLITX = SPLITX || null; }   // v56
  try { CSPLIT = await PF.CSPLIT || CSPLIT; } catch { CSPLIT = CSPLIT || null; }   // v58
  try { SAVG = await PF.SAVG || SAVG; } catch { SAVG = SAVG || null; }   // v59
  try { QCOST = await PF.QCOST || QCOST; } catch { QCOST = QCOST || null; }   // v60
  try { LENTRY = await PF.LENTRY || LENTRY; } catch { LENTRY = LENTRY || null; }   // v61
  try { DSTOP = await PF.DSTOP || DSTOP; } catch { DSTOP = DSTOP || null; }   // v62
  try { TPROF = await PF.TPROF || TPROF; } catch { TPROF = TPROF || null; }   // v71
  try { BEVEN = await PF.BEVEN || BEVEN; } catch { BEVEN = BEVEN || null; }   // v94
  try { RLAG = await PF.RLAG || RLAG; } catch { RLAG = RLAG || null; }   // v72
  try { HEALTH = await PF.HEALTH || HEALTH; } catch { HEALTH = HEALTH || null; }   // v83
  try { PRECU = await PF.PRECU || PRECU; } catch { PRECU = PRECU || null; }   // v81
  try { MWARN = await PF.MWARN || MWARN; } catch { MWARN = MWARN || null; }   // v118
  try { BCLUE = await PF.BCLUE || BCLUE; } catch { BCLUE = BCLUE || null; }   // v65
  try { QEXIT = await PF.QEXIT || QEXIT; } catch { QEXIT = QEXIT || null; }   // v63
  try { XLAG = await PF.XLAG || XLAG; } catch { XLAG = XLAG || null; }   // v66
  try { EWAIT = await PF.EWAIT || EWAIT; } catch { EWAIT = EWAIT || null; }   // v98
  try { RNIGHT = await PF.RNIGHT || RNIGHT; } catch { RNIGHT = RNIGHT || null; }   // v114
  try { BRN = await PF.BRN || BRN; } catch { BRN = BRN || null; }   // v79
  try { PPOW = await PF.PPOW || PPOW; } catch { PPOW = PPOW || null; }   // v78
  try { STWK = await PF.STWK || STWK; } catch { STWK = STWK || null; }   // v99
  try { TWDV = await PF.TWDV || TWDV; } catch { TWDV = TWDV || null; }   // v70
  try { REVIEW = await PF.REVIEW || REVIEW; } catch { REVIEW = REVIEW || null; }   // v53
  try { PUPC = await PF.PUPC || PUPC; } catch { PUPC = PUPC || null; }   // v51
  try { FPATH = await PF.FPATH || FPATH; } catch { FPATH = FPATH || null; }   // v47
  try { UWATER = await PF.UWATER || UWATER; } catch { UWATER = UWATER || null; }   // v37
  try { CSENS = await PF.CSENS || CSENS; } catch { CSENS = CSENS || null; }   // v38
  try { TAXD = await PF.TAXD || TAXD; } catch { TAXD = TAXD || null; }   // v86
  try { ETFR = await PF.ETFR || ETFR; } catch { ETFR = ETFR || null; }   // v89
  try { DDROP = await PF.DDROP || DDROP; } catch { DDROP = DDROP || null; }   // v91
  try { RBND = await PF.RBND || RBND; } catch { RBND = RBND || null; }   // v100
  try { BPRICE = await PF.BPRICE || BPRICE; } catch { BPRICE = BPRICE || null; }   // v101
  try { BSIZE = await PF.BSIZE || BSIZE; } catch { BSIZE = BSIZE || null; }   // v106
  try { LFLAT = await PF.LFLAT || LFLAT; } catch { LFLAT = LFLAT || null; }   // v108
  try { WCHK = await PF.WCHK || WCHK; } catch { WCHK = WCHK || null; }   // v92
  try { IPOOL = await PF.IPOOL || IPOOL; } catch { IPOOL = IPOOL || null; }   // v93
  try { SIZEUP = await PF.SIZEUP || SIZEUP; } catch { SIZEUP = SIZEUP || null; }   // v95
  try { PREPA = await PF.PREPA || PREPA; } catch { PREPA = PREPA || null; }   // v97
  try { FTIM = await PF.FTIM || FTIM; } catch { FTIM = FTIM || null; }   // v90
  try { LORD = await PF.LORD || LORD; } catch { LORD = LORD || null; }   // v87
  try { LADDER = await PF.LADDER || LADDER; } catch { LADDER = LADDER || null; }   // v39
  try { TBAND = await PF.TBAND || TBAND; } catch { TBAND = TBAND || null; }
  try { TRUST = await PF.TRUST || TRUST; } catch { TRUST = TRUST || null; }
  try { FLIPS = await PF.FLIPS || FLIPS; } catch { FLIPS = FLIPS || null; }
  try { TESTED = await PF.TESTED || TESTED; } catch { TESTED = TESTED || null; }
  try { INTRA = await PF.INTRA || INTRA; } catch { INTRA = INTRA || null; }
  try { SNOISE = await PF.SNOISE || SNOISE; } catch { SNOISE = SNOISE || null; }
  try { PLOG = await PF.PLOG.then(t => t === null ? PLOG : PL.parse(t)); } catch { PLOG = PLOG || null; }   // v33
  try {   // v42: 每一筆預測對答案 (public ledger; keep the last good copy when a download fails)
    const [ft, st] = await PF.LEDGER;
    if (ft !== null) FROWS = AN.parse(ft, 'forecast');   // v75: every model's forecast rows (今天每個方法怎麼說)
    if (st !== null) SROWS = AN.parse(st, 'score');   // v79: every model's scores (5 個方法誰說得比較準)
    if (ft !== null && st !== null) ANS = AN.answerKey(AN.parse(ft, 'forecast'), AN.parse(st, 'score'), LIVE?.champion?.key || 'trend_vt@1');
  } catch { ANS = ANS || null; }
  try { EARLY = await PF.EARLY || EARLY; } catch { EARLY = EARLY || null; }   // v77
  try { PWAIT = await PF.PWAIT || PWAIT; } catch { PWAIT = PWAIT || null; }   // v76
  try { PEERS = await PF.PEERS || PEERS; } catch { PEERS = PEERS || null; }   // v75
  try { PVOTE = await PF.PVOTE || PVOTE; } catch { PVOTE = PVOTE || null; }   // v116
  try { BNOISE = await PF.BNOISE || BNOISE; } catch { BNOISE = BNOISE || null; }
  try { XSRC = await PF.XSRC || XSRC; } catch { XSRC = XSRC || null; }
  if (!PXLAST || PXLAST.saved) TICK = { BTC: { status: 'loading' }, ETH: { status: 'loading' } };   // v122: keep a live price the loop already has
  PENDING = LIVE ? FL.pendingChanges(localStorage, LIVE.coins) : {};
  FL.setBadge(Object.keys(PENDING).length);
  el.innerHTML = `
    ${LIVE ? homeTop() : '<section class="card"><p class="warn">⚠️ 預測資料暫時讀不到，請按右上角 ↻ 重試。</p></section>'}
    <details id="adv" class="card adv"${advOpen() ? ' open' : ''}><summary>進階（可不看）</summary>
      <p class="small muted">技術指標、回測和各種試算工具，給 cs 做決策時參考。</p>
      <nav class="tabs" role="tablist"><button role="tab" data-coin="BTC" aria-selected="${coin === 'BTC'}">BTC</button><button role="tab" data-coin="ETH" aria-selected="${coin === 'ETH'}">ETH</button></nav>
      <div id="adv-body"><p class="loading">載入行情中…</p></div>
    </details>`;
  NM.applyWait(el);   // v153
  $('#adv').addEventListener('toggle', e => localStorage.setItem('adv-open', e.target.open ? '1' : '0'));
  bnWire();   // v121
  updateOuts();
  if (advPending) advFillLater(advFilesReady);   // v158: homepage lines that use decision.json are filled in when it arrives
  $('#meta').textContent = `版本 ${VERSION}${LIVE ? `｜預測 ${LIVE.coins.BTC?.asof || ''}｜冠軍模型 ${LIVE.champion.key}` : ''}`;
  devCheck();
  await bkEnv();   // v84: ask once to keep this phone's data (persistent storage) before the 進階 cards render
  await advFilesReady;   // v158: the advanced section waits for its own files; the homepage above is already drawn
  await renderAdv(force);
  pxUpdate();   // v122: 進階 loaded the daily bars → the flip-price lines next to the live price can be computed now
}
// v158: the homepage no longer waits for decision.json. Lines that use it (the Binance plan's minimum trade size, the money
// line and the plan under 「什麼時候會變」 when holdings are set) are redrawn once it has arrived — unless the user is typing in
// the Binance inputs right now (their own input handler redraws the plan) or a newer render replaced the homepage.
function advFillLater(ready) {
  const out = $('#bn-out');
  ready.then(ok => {
    if (!ok || !DEC || !out || out !== $('#bn-out') || !LIVE) return;
    const a = document.activeElement;
    if (!(a && a.dataset && a.dataset.bn)) { try { BNIN = BN.loadInputs(localStorage); out.innerHTML = BN.resultHtml(bnPlans(), bnStale(), bnRecs()); } catch {} }
    try { updateOuts(); } catch {}
  });
}
// v9: re-verify the published ledger chain on this phone (once per render); refresh the top line and the 進階 card
async function devCheck() {
  DEV = undefined;
  const r = await TR.verifyOnDevice().catch(e => ({ ok: null, why: e.message || String(e) }));
  DEV = r;
  const w = $('#fc-stale-wrap'); if (w && LIVE) w.innerHTML = staleTop();
  const c = $('#trust'); if (c) c.outerHTML = TR.trustCard(TRUST, LIVE, Date.now(), DEV);
}

async function renderAdv(force = false) {
  const el = $('#adv-body'); if (!el) return;
  document.querySelectorAll('#adv .tabs button').forEach(b => b.setAttribute('aria-selected', String(b.dataset.coin === coin)));
  try {
    const other = coin === 'BTC' ? 'ETH' : 'BTC';
    const [pr, cur, oth] = await Promise.allSettled([fetchPrices(force), loadLive(coin, force), loadLive(other, force)]);
    PRICES = pr.status === 'fulfilled' ? pr.value : PRICES;
    if (cur.status !== 'fulfilled') throw cur.reason;
    CTX[coin] = ctxFrom(cur.value);
    if (oth.status === 'fulfilled') CTX[other] = ctxFrom(oth.value);
    ADV = 'done';
    const c = BT.coins[coin], ctx = CTX[coin], live = ctx.live, r = ctx.r;
    const a = analog(c.analog.history, FEATURES.map(f => r[f]));
    const pos = rulePositions(ctx.rows);
    const ago = Math.round((Date.now() - live.at) / 60000);
    const NOW = Date.now();
    const GO = AG.loadOpen(localStorage);   // v50: remembered open groups
    el.innerHTML = `
      <nav class="jump ix" aria-label="問題索引"><p class="ix-head small muted">想知道什麼，點那一張（會自動打開那一組）：<button type="button" class="ix-all link-btn">${AG.GROUPS.every(g => GO.has(g.id)) ? '全部收起' : '全部打開'}</button></p>
        <div class="ix-find"><input type="search" id="ix-q" class="ts-q" enterkeyhint="search" autocomplete="off" placeholder="找問題：例 稅、停損、USDT、FOMC" aria-label="在進階裡找問題"><p id="ix-res" class="small muted" aria-live="polite"></p></div>
        <div class="ix-row" data-grp="act"><b class="ix-q">這週要不要動手？</b><a href="#today">今天</a><a href="#nextmove">這週要動手嗎</a><a href="#fullpath">放回最多要多遠</a><a href="#buyprice">真正轉買的價格</a><a href="#intraday">盤中離翻轉價</a><a href="#xsrc">台幣翻轉價</a><a href="#recent">建議變化</a><a href="#splitexit">一次賣完還是分天</a><a href="#dipstop">跌破買進價要先賣嗎</a><a href="#takeprofit">賺了要先落袋嗎</a><a href="#breakeven">賠著要等回本嗎</a><a href="#quickexit">會不會很快又賣掉</a></div>
        <div class="ix-row" data-grp="flat"><b class="ix-q">現在空手怎麼辦？</b><a href="#spells">空手要等多久</a><a href="#lateentry">轉加碼時已漲很多</a><a href="#cashyield">空手的錢放哪</a><a href="#usdtpark">留 USDT 還是換台幣</a><a href="#startany">今天才開始照做</a><a href="#moveweeks">大跌週照建議</a><a href="#dipbuy">大跌後要不要買</a><a href="#deepdrop">跌一半了算便宜嗎</a><a href="#rebound">反彈了要先買嗎</a><a href="#events">大漲跌原因</a><a href="#precursors">大動前兆現在有沒有</a></div>
        <div class="ix-row" data-grp="record"><b class="ix-q">過去賺多少、虧多少？</b><a href="#outcomes">建議之後一週</a><a href="#weekrisk">運氣差的一週</a><a href="#tradeband">差一點要不要動</a><a href="#trips">每一次進場</a><a href="#underwater">跌下來多久回來</a><a href="#years">每一年 vs 抱著</a><a href="#blend">留一部分抱著</a><a href="#sameavg">時機還是放得少</a><a href="#quitcost">連賠想放棄</a><a href="#rellag">落後抱著想換</a></div>
        <div class="ix-row" data-grp="money"><b class="ix-q">我的錢和成本</b><a href="#journal">我的決策紀錄</a><a href="#risk">我的部位</a><a href="#execlag">晚幾天才照做</a><a href="#eventwait">數據公布前要等嗎</a><a href="#relnight">公布那晚要看盤嗎</a><a href="#fundtiming">錢放銀行來得及嗎</a><a href="#prepalert">快要買進，先轉台幣</a><a href="#weeklycheck">一週只看一次</a><a href="#coinsplit">BTC／ETH 怎麼分</a><a href="#idlepool">空手那份挪去買另一個？</a><a href="#sizeup">可以放多一點嗎</a><a href="#plan">定期定額</a><a href="#cost">買幣成本</a><a href="#costsens">成本多少還划算</a><a href="#taxdrag">稅後還划算嗎</a><a href="#custody">幣放哪裡</a><a href="#etfroute">改買美股 ETF？</a><a href="#lev">槓桿</a><a href="#twdview">用台幣算成績</a><a href="#stockweek">台股大跌那週</a><a href="#backup">備份／換手機</a></div>
        <div class="ix-row" data-grp="trust"><b class="ix-q">數字可信嗎？</b><a href="#data">資料可靠度</a><a href="#trust">紀錄可信度</a><a href="#health">預測方法還正常嗎</a><a href="#pupcal">說 X% 會漲準不準</a><a href="#review">每週檢討換了沒</a><a href="#models">模型驗證</a><a href="#tested">沒通過的訊號</a><a href="#bigclues">能預告大漲大跌嗎</a><a href="#notes">研究</a><a href="#signals">訊號細節</a></div></nav>
      ${digHtml()}
      ${AG.wrap('act', `
      ${FR.withAsof(decisionCard(coin), FR.asofOf('decision', DEC), NOW)}
      <div id="nm-wrap">${FR.withAsof(nextMoveHtml(), NMOVE?.as_of ?? null, NOW)}</div>
      <div id="fp-wrap">${FR.withAsof(fpHtml(), FPATH?.as_of ?? null, NOW)}</div>
      <div id="bp-wrap">${FR.withAsof(bpHtml(), BPRICE?.as_of ?? null, NOW)}</div>
      ${FR.withAsof(intraCard(), FR.asofOf('intraday', INTRA), NOW)}
      ${FR.withAsof(xsrcHtml(), XSRC?.as_of ?? null, NOW)}
      ${FR.withAsof(recentCard(), FR.asofOf('flips', FLIPS), NOW)}
      <div id="se-wrap">${FR.withAsof(seHtml(), SPLITX?.as_of ?? null, NOW)}</div>
      <div id="ds-wrap">${FR.withAsof(dsHtml(), DSTOP?.as_of ?? null, NOW)}</div>
      <div id="tp-wrap">${FR.withAsof(tpHtml(), TPROF?.as_of ?? null, NOW)}</div>
      <div id="bev-wrap">${FR.withAsof(bevHtml(), BEVEN?.as_of ?? null, NOW)}</div>
      <div id="qx-wrap">${FR.withAsof(qxHtml(), QEXIT?.as_of ?? null, NOW)}</div>`, GO.has('act'))}
      ${AG.wrap('flat', `
      ${FR.withAsof(spellsHtml(), SPELLS?.as_of ?? null, NOW)}
      <div id="le-wrap">${FR.withAsof(leHtml(), LENTRY?.as_of ?? null, NOW)}</div>
      <div id="cy-wrap">${FR.withAsof(cyHtml(), CYIELD?.as_of ?? null, NOW)}</div>
      <div id="up-wrap">${FR.withAsof(upHtml(), USDTP?.as_of ?? null, NOW)}</div>
      <div id="sa-wrap">${FR.withAsof(saHtml(), STARTA?.as_of ?? null, NOW)}</div>
      ${FR.withAsof(moveHtml(), MOVEW?.as_of ?? null, NOW)}
      ${FR.withAsof(dipHtml(), DIPB?.as_of ?? null, NOW)}
      ${FR.withAsof(ddHtml(), DDROP?.as_of ?? null, NOW)}
      ${FR.withAsof(rbHtml(), RBND?.as_of ?? null, NOW)}
      ${eventsCard(EV, pcuNote, MWARN)}
      ${FR.withAsof(pcuHtml(), PRECU?.as_of ?? null, NOW)}`, GO.has('flat'))}
      ${AG.wrap('record', `
      ${FR.withAsof(OC.outcomesCard(OUTC, LIVE), FR.asofOf('outcomes', OUTC), NOW)}
      ${FR.withAsof(WR.weekRiskCard(WRISK), FR.asofOf('weekrisk', WRISK), NOW)}
      ${FR.withAsof(TB.tradeBandCard(TBAND), FR.asofOf('tradeband', TBAND), NOW)}
      ${FR.withAsof(tripsHtml(), TRIPS?.as_of ?? null, NOW)}
      ${FR.withAsof(uwHtml(), UWATER?.as_of ?? null, NOW)}
      <div id="yr-wrap">${FR.withAsof(yrHtml(), YEARS?.as_of ?? null, NOW)}</div>
      <div id="bl-wrap">${FR.withAsof(blHtml(), BLEND?.as_of ?? null, NOW)}</div>
      <div id="sv-wrap">${FR.withAsof(savgHtml(), SAVG?.as_of ?? null, NOW)}</div>
      <div id="qc-wrap">${FR.withAsof(qcHtml(), QCOST?.as_of ?? null, NOW)}</div>
      <div id="rl-wrap">${FR.withAsof(rlHtml(), RLAG?.as_of ?? null, NOW)}</div>`, GO.has('record'))}
      ${AG.wrap('money', `
      ${LIVE ? journalHtml() : ''}
      ${FR.withAsof(riskCard(), FR.asofOf('weekly', DEC), NOW, { plain: true })}
      <div id="xl-wrap">${FR.withAsof(xlHtml(), XLAG?.as_of ?? null, NOW)}</div>
      <div id="ew-wrap">${FR.withAsof(ewHtml(), EWAIT?.as_of ?? null, NOW)}</div>
      ${rnHtml()}
      ${FR.withAsof(ftHtml(), FTIM?.as_of ?? null, NOW)}
      ${FR.withAsof(paHtml(), PREPA?.as_of ?? null, NOW)}
      ${FR.withAsof(wkHtml(), WCHK?.as_of ?? null, NOW)}
      <div id="cs-wrap">${FR.withAsof(csplitHtml(), CSPLIT?.as_of ?? null, NOW)}</div>
      ${FR.withAsof(idlePoolHtml(), IPOOL?.as_of ?? null, NOW)}
      ${FR.withAsof(sizeUpHtml(), SIZEUP?.as_of ?? null, NOW)}
      ${FR.withAsof(planCard(), FR.asofOf('dca', DCA), NOW, { plain: true })}
      ${costCard(coin)}
      ${FR.withAsof(csHtml(), CSENS?.as_of ?? null, NOW)}
      ${FR.withAsof(txHtml(), TAXD?.as_of ?? null, NOW)}
      ${FR.withAsof(cusHtml(), FR.asofOf('flips', TRIPS), NOW)}
      ${FR.withAsof(etrHtml(), ETFR?.as_of ?? null, NOW)}
      ${FR.withAsof(levCard(coin), FR.asofOf('decision', DEC), NOW)}
      <div id="tw-wrap">${FR.withAsof(twHtml(), TWDV?.as_of ?? null, NOW)}</div>
      <div id="swk-wrap">${FR.withAsof(stockWeekHtml(), STWK?.as_of ?? null, NOW)}</div>
      ${backupCard()}`, GO.has('money'))}
      ${AG.wrap('trust', `
      ${relCard()}
      ${TR.trustCard(TRUST, LIVE, Date.now(), DEV)}
      ${FR.withAsof(hlHtml(), HEALTH?.last_bar ?? null, NOW)}
      <div id="pc-wrap">${FR.withAsof(pcHtml(), PUPC?.as_of ?? null, NOW)}</div>
      ${rvHtml()}
      ${FR.withAsof(modelsCard(), FR.asofOf('walkforward', LIVE), NOW)}
      ${TS.testedCard(TESTED, OF.testedNote())}
      ${bcHtml()}
      ${researchCard()}
      <section class="card" id="signals"><details><summary>訊號細節：綜合預測與 7 個個別訊號</summary>
        ${FR.asofLine(FR.asofOf('backtest', BT), NOW)}
        <p class="small">這些是 v1 的預測指標。保留在這裡是為了透明：它們在樣本外大多沒有預測力，不建議拿來決定買賣。</p>
        ${outlookCard(c, r, a, live)}
        ${ORDER.map(k => signalCard(k, c.signals[k], r, pos[k])).join('')}
      </details></section>`, GO.has('trust'))}
      <section class="card small muted">
        <p>資料來源：日K ${esc(live.candleSrc || '—')}；資金費率 ${esc(live.fundingSrc || '抓不到')}；恐懼貪婪 ${esc(live.fngSrc || '抓不到')}；台幣價格與匯率 ${PRICES ? 'CoinGecko' : '抓不到（改用 MAX 快照估算）'}。抓取時間：${fmtTime(live.at)}${live.fromCache ? `（${ago < 1 ? '剛剛' : ago + ' 分鐘前'}的暫存${live.stale ? '，目前連不上網路' : ''}）` : ''}。</p>
        <p>決策數字：${esc(DEC.conventions.trend3)}。回測扣每次進出 0.15%，訊號在收盤後才用、隔天才持有。決策資料產生於 ${fmtTime(Date.parse(DEC.generated_at_utc.replace('Z', ':00Z')))}，訊號回測產生於 ${fmtTime(Date.parse(BT.generated_at_utc.replace('Z', ':00Z')))}。括號裡的 C#編號是對應的研究報告。</p>
        ${live.errors?.length ? `<p>連線備註：${esc(live.errors.join('；'))}</p>` : ''}
      </section>`;
  } catch (e) {
    ADV = 'error';
    el.innerHTML = `<section class="card"><p class="warn">⚠️ ${esc(e.message || e)}</p><p class="small">請確認網路後按右上角 ↻ 重試。</p>${LIVE ? journalHtml() : ''}${FR.withAsof(OC.outcomesCard(OUTC, LIVE), FR.asofOf('outcomes', OUTC), Date.now())}${FR.withAsof(WR.weekRiskCard(WRISK), FR.asofOf('weekrisk', WRISK), Date.now())}${FR.withAsof(TB.tradeBandCard(TBAND), FR.asofOf('tradeband', TBAND), Date.now())}${FR.withAsof(nextMoveHtml(), NMOVE?.as_of ?? null, Date.now())}${FR.withAsof(spellsHtml(), SPELLS?.as_of ?? null, Date.now())}${FR.withAsof(tripsHtml(), TRIPS?.as_of ?? null, Date.now())}${FR.withAsof(uwHtml(), UWATER?.as_of ?? null, Date.now())}${FR.withAsof(recentCard(), FR.asofOf('flips', FLIPS), Date.now())}${TR.trustCard(TRUST, LIVE, Date.now(), DEV)}${FR.withAsof(modelsCard(), FR.asofOf('walkforward', LIVE), Date.now())}${eventsCard(EV, pcuNote, MWARN)}</section>`;
  }
  updateOuts(); applyTs(); applyIx();   // v104, v133
}

// v104: 「看到新聞說 X，要理嗎？」— filter the 試過但沒通過的訊號 rows by keyword / topic (display only; TS.matchIds is pure)
let TSQ = '', TST = '';
function applyTs() {
  const box = document.querySelector('#tested'); if (!box || !TESTED?.signals) return;
  const q = box.querySelector('#ts-q'); if (q && q.value !== TSQ) q.value = TSQ;
  const ids = new Set(TS.matchIds(TESTED, TSQ, TST));
  box.querySelectorAll('.ts-item').forEach(li => { li.hidden = !ids.has(li.dataset.id); });
  box.querySelectorAll('.ts-grp').forEach(g => { g.hidden = !g.querySelector('.ts-item:not([hidden])'); });
  box.querySelectorAll('.ts-chip').forEach(b => b.setAttribute('aria-pressed', String(!!TST && b.dataset.topic === TST)));
  const r = box.querySelector('#ts-res'); if (r) r.innerHTML = TS.resultLine(TESTED, TSQ, TST);
}
// v133: 「找問題」— keep only the 問題索引 links whose card matches the typed words (display only; AG.findCards is pure)
let IXQ = '';
function applyIx() {
  const nav = document.querySelector('#adv nav.ix'); if (!nav) return;
  const q = nav.querySelector('#ix-q'); if (q && q.value !== IXQ) q.value = IXQ;
  const links = [...nav.querySelectorAll('.ix-row a[href^="#"]')], extra = {};
  for (const a of links) { const id = a.getAttribute('href').slice(1), t = document.getElementById(id)?.querySelector('h2,h3,summary'); extra[id] = a.textContent + ' ' + (t?.textContent || ''); }
  const ids = new Set(AG.findCards(IXQ, extra));
  links.forEach(a => { a.hidden = !ids.has(a.getAttribute('href').slice(1)); });
  nav.querySelectorAll('.ix-row').forEach(r => { r.hidden = !r.querySelector('a:not([hidden])'); });
  const res = nav.querySelector('#ix-res'); if (res) res.textContent = AG.findLine(IXQ, links.filter(a => !a.hidden).length);
  return links.filter(a => !a.hidden);
}
$('#content').addEventListener('input', e => { if (e.target.id === 'ix-q') { IXQ = e.target.value; applyIx(); } });
$('#content').addEventListener('keydown', e => {
  if (e.target.id !== 'ix-q' || e.key !== 'Enter') return;
  e.preventDefault(); const hit = (applyIx() || [])[0]; e.target.blur(); if (!IXQ.trim() || !hit) return;
  const t = document.getElementById(hit.getAttribute('href').slice(1)); if (t) { openGroupsAround(t); t.scrollIntoView({ block: 'start' }); }
});
$('#content').addEventListener('input', e => { if (e.target.id === 'ts-q') { TSQ = e.target.value; applyTs(); } });
$('#content').addEventListener('keydown', e => { if (e.target.id === 'ts-q' && e.key === 'Enter') e.target.blur(); });
const onInput = e => {
  const k = e.target.dataset?.k; if (!k) return;
  S[k] = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
  saveS(); updateOuts();
};
$('#content').addEventListener('input', onInput);
$('#content').addEventListener('change', onInput);
// v12: choosing 照建議 fills in the recommended %
$('#content').addEventListener('change', e => {
  const m = e.target.name?.match(/^jr-choice-(BTC|ETH)$/); if (!m || e.target.value !== 'follow') return;
  const f = LIVE?.coins?.[m[1]], box = e.target.closest('.jr-form');
  if (f && box) box.querySelector('.jr-pct').value = String(Math.round(f.exposure * 1000) / 10);
});
$('#content').addEventListener('click', e => {
  const tc = e.target.closest('#tested .ts-chip'); if (tc) { TST = TST === tc.dataset.topic ? '' : tc.dataset.topic; applyTs(); return; }   // v104
  if (e.target.closest('.chg-x')) { dismissChange(); return; }
  if (backupClick(e)) return;   // v84
  if (e.target.closest('.jr-go')) { e.preventDefault(); goJournal(); return; }
  const js = e.target.closest('.jr-save'); if (js) { journalSave(js.dataset.coin); return; }
  const jd = e.target.closest('.jr-del'); if (jd) { JR.save(localStorage, JR.remove(JR.load(localStorage), jd.dataset.id)); refreshJournal(); return; }
  const ia = e.target.closest('#adv .ix-all');   // v50: 全部打開／全部收起
  if (ia) { const all = [...document.querySelectorAll('#adv details.adv-grp')], open = !all.every(d => d.open); all.forEach(d => { d.open = open; }); AG.saveOpen(localStorage, new Set(open ? AG.GROUPS.map(g => g.id) : [])); syncAllBtn(); return; }
  const ha = e.target.closest('a[href^="#"]');   // v50: any in-page link to a card inside a closed group opens that group first
  if (ha) { const t = document.getElementById(decodeURIComponent(ha.getAttribute('href').slice(1))); if (t && t.parentElement?.closest('details:not([open])')) { e.preventDefault(); openGroupsAround(t); t.scrollIntoView({ block: 'start' }); } }
  if (e.target.closest('.jr-clear')) { if (confirm('確定清除這支手機上的全部決策紀錄？')) { JR.save(localStorage, []); refreshJournal(); } return; }
  const b = e.target.closest('#adv .tabs button'); if (!b) return;
  coin = b.dataset.coin; localStorage.setItem('coin', coin); renderAdv();
});
$('#refresh').addEventListener('click', () => render(true));
// v85: 字的大小（標準 → 大 → 特大 → 超大 → 標準），存在這支手機（cs-text，備份碼會帶著）
{ const tb = $('#textsize'); if (tb) { TXS.apply(document, TXS.load(localStorage), tb);
  tb.addEventListener('click', () => { const id = TXS.next(TXS.load(localStorage)); TXS.save(localStorage, id); TXS.apply(document, id, tb); }); } }
// v50: remember which 進階 groups are open (toggle does not bubble → capture)
$('#content').addEventListener('toggle', e => {
  const d = e.target; if (!d?.classList?.contains('adv-grp')) return;
  const s = AG.loadOpen(localStorage); if (d.open) s.add(d.dataset.grp); else s.delete(d.dataset.grp); AG.saveOpen(localStorage, s); syncAllBtn();
}, true);
// v41: 連上網路就自動更新（只在剛才是用手機存的資料時）
window.addEventListener('online', () => { if (document.getElementById('fc-off')) render(true); pxTick(); });
// v122: the SW answers from the saved copy first; it tells us when a background download found newer files → redraw once
function swFresh() { try { navigator.serviceWorker?.controller?.postMessage({ type: 'fresh', ms: 8000 }); } catch {} }
let SWUPD = null;
function swRedraw() {
  const a = document.activeElement;
  if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) { a.addEventListener('blur', swRedraw, { once: true }); return; }   // never redraw under the user's typing
  render(false);
}
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.addEventListener('message', e => {
    const m = e.data || {};
    if (m.type === 'data-updated' && /\/(data|ledger)\//.test(m.path || '')) { clearTimeout(SWUPD); SWUPD = setTimeout(swRedraw, 800); }
    if (m.type === 'net-fail' && /\/data\/live\.json$/.test(m.path || '')) {   // v41 notice still works: background refresh failed → we are on the saved copy
      const at = Date.parse(m.date || ''); OFFINFO = { saved: true, at: Number.isFinite(at) ? at : null };
      const w = document.getElementById('fc-stale-wrap'); if (w && LIVE) w.innerHTML = staleTop();
    }
  });
}
if ('serviceWorker' in navigator) {
  const hadController = !!navigator.serviceWorker.controller;
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadController && !reloaded) { reloaded = true; location.reload(); } });
}
// v122: register / update-check the SW only after the first screen is drawn (or 8 s), so on a first visit its ~3 MB
// precache does not compete with the page's own downloads
let SWREG = false;
function swRegister() { if (SWREG || !('serviceWorker' in navigator)) return; SWREG = true; navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(() => {}); }
setTimeout(swRegister, 8000);
render().finally(() => setTimeout(swRegister, 500));
