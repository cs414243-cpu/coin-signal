// v50: 進階（可不看）分成 5 個「問題」群組（預設收起），上方問題索引點哪張卡就打開那一組並捲過去。
// Only organisation: every card keeps its own id, content and numbers (nothing here computes or shows a number except the
// card count of each group). Group open/closed state is remembered on this phone only (localStorage 'adv-grp').
// Why (research note CRYPTO-20261115-1839-adv-groups.md): Nielsen 2006 「Progressive Disclosure」 (NN/g) — chunk advanced
// features into groups that make sense so users check one place and ignore the rest, with labels that set clear
// expectations; Miller 1956 Psychol. Rev. 63(2):81–97 (doi 10.1037/h0043158) — few chunks at a time.
// Research only, not investment advice.
export const KEY = 'adv-grp';

/** Fixed groups, in display order. `cards` = the ids of the 進階 cards (must match app.js renderAdv and the index). */
export const GROUPS = [
  { id: 'act', q: '這週要不要動手？價格到哪會變？', cards: ['today', 'nextmove', 'fullpath', 'buyprice', 'intraday', 'xsrc', 'recent', 'splitexit', 'dipstop', 'takeprofit', 'breakeven', 'quickexit'] },
  { id: 'flat', q: '現在空手：要等多久、錢放哪、大跌要不要買？', cards: ['spells', 'lateentry', 'cashyield', 'usdtpark', 'startany', 'moveweeks', 'dipbuy', 'deepdrop', 'rebound', 'events', 'precursors'] },
  { id: 'record', q: '照建議做，過去賺多少、虧多少？', cards: ['outcomes', 'weekrisk', 'tradeband', 'trips', 'underwater', 'years', 'blend', 'sameavg', 'quitcost', 'rellag'] },
  { id: 'money', q: '我的錢：紀錄、部位、定期定額、買幣成本', cards: ['journal', 'risk', 'execlag', 'eventwait', 'relnight', 'fundtiming', 'prepalert', 'weeklycheck', 'coinsplit', 'idlepool', 'sizeup', 'plan', 'cost', 'costsens', 'taxdrag', 'custody', 'etfroute', 'lev', 'twdview', 'stockweek', 'backup'] },
  { id: 'trust', q: '這些數字可信嗎？資料、紀錄、模型、研究', cards: ['data', 'trust', 'health', 'pupcal', 'review', 'models', 'tested', 'bigclues', 'notes', 'signals'] },
];

export const groupOf = cardId => GROUPS.find(g => g.cards.includes(cardId))?.id ?? null;

/** Set of open group ids remembered on this phone (bad / missing value → all closed). */
export function loadOpen(storage) {
  try { const v = JSON.parse(storage?.getItem(KEY) || '[]'); return new Set(Array.isArray(v) ? v.filter(x => GROUPS.some(g => g.id === x)) : []); }
  catch { return new Set(); }
}
export function saveOpen(storage, set) { try { storage?.setItem(KEY, JSON.stringify(GROUPS.map(g => g.id).filter(id => set.has(id)))); } catch {} }

/** Wrap the cards' HTML of one group. `open` = remembered state. */
export function wrap(id, inner, open = false) {
  const g = GROUPS.find(x => x.id === id); if (!g) throw new Error('unknown group ' + id);
  return `<details class="adv-grp" id="grp-${g.id}" data-grp="${g.id}"${open ? ' open' : ''}><summary><span class="grp-q">${g.q}</span><span class="grp-n">${g.cards.length} 張</span></summary>${inner}</details>`;
}

/** Open every closed <details> around `el` (群組 and 進階 itself); returns the ids of the groups that were opened. */
export function openAround(el) {
  const opened = [];
  for (let d = el?.parentElement?.closest('details'); d; d = d.parentElement?.closest('details')) {
    if (!d.open) { d.open = true; if (d.dataset?.grp) opened.push(d.dataset.grp); }
  }
  return opened;
}

// v133: 「找問題」— type a word (稅、USDT、FOMC、停損…) and the 問題索引 keeps only the matching cards (display only; nothing here
// computes or shows a number). Why: 進階 has 66 cards in 5 groups; Nielsen 2001 「Search: Visible and Simple」 (NN/g,
// nngroup.com/articles/search-visible-and-simple) — search is the escape hatch when navigation gets long, users type ~2 words
// and rarely reformulate, so short everyday words must hit on the first try. KEYWORDS = everyday words for each card (what the
// card answers, no numbers); the card's own title and index label are searched too.
export const KEYWORDS = {
  today: '今天 建議 加碼 持有 減碼 空手 要不要買 要不要賣 理由 原因',
  nextmove: '這週 本週 動手 機率 會變嗎 翻轉',
  fullpath: '放回最多 全部買回 漲到哪 兩條平均價 均線 站上',
  buyprice: '翻轉價 轉買 買進價格 等多久 貴多少 什麼時候買',
  intraday: '盤中 即時 穿過 收盤 現在價格 翻轉價',
  xsrc: '台幣 新台幣 翻轉價 別家交易所 交易所比對 MAX Coinbase',
  recent: '建議變化 最近 改變 紀錄 歷史',
  splitexit: '賣出 分批賣 一次賣完 分幾天 出場',
  dipstop: '停損 止損 跌破買進價 套牢 先賣',
  takeprofit: '停利 獲利了結 落袋 賺了 先賣',
  breakeven: '回本 賠錢 虧損 等回本 套牢 認賠',
  quickexit: '假訊號 很快又賣 剛買 雙巴 反覆',
  spells: '空手 多久 等待 什麼時候回來',
  lateentry: '追高 已經漲很多 錯過 還要跟嗎 加碼',
  cashyield: '活存 銀行 利息 定存 閒錢 現金',
  usdtpark: 'USDT 穩定幣 美元 換回台幣 匯率 脫鉤',
  startany: '今天開始 新手 第一次 開始照做 三個月 一年',
  moveweeks: '大跌 大漲 崩盤 暴跌 那一週',
  dipbuy: '抄底 逢低買進 大跌後 撿便宜 接刀',
  deepdrop: '便宜 跌一半 腰斬 最高點 抄底',
  rebound: '反彈 最低點 先買 V 型',
  events: '新聞 原因 為什麼大跌 為什麼大漲 事件 消息',
  precursors: '前兆 預警 大動 事先知道',
  outcomes: '實績 成績 一週 過去 結果',
  weekrisk: '最壞 運氣差 風險 虧多少 一週最多',
  tradeband: '差一點 門檻 小變動 頻繁交易',
  trips: '每一次進場 交易紀錄 勝率 賺賠',
  underwater: '回檔 多久回來 跌下來 恢復 最大跌幅',
  years: '每一年 年度 一直抱著 長期持有 比較',
  blend: '一直抱著 部分持有 混合 核心',
  sameavg: '時機 運氣 放得少 擇時',
  quitcost: '放棄 不想照做 連賠 信心',
  rellag: '落後 少賺 改成抱著 跑輸',
  journal: '決策紀錄 日記 我做了什麼 照做了嗎 記錄',
  risk: '部位 持倉 風險 我有多少',
  execlag: '晚幾天 延遲 忘記 來不及照做',
  eventwait: 'FOMC 聯準會 利率 降息 升息 CPI 通膨 非農 就業 數據公布前 等公布',
  relnight: 'FOMC 聯準會 CPI 非農 公布那晚 半夜 看盤 熬夜',
  fundtiming: '入金 轉帳 銀行 台幣 來得及 出金',
  prepalert: '入金 MAX 先轉台幣 準備 快要買',
  weeklycheck: '一週看一次 沒空 很忙 少看',
  coinsplit: 'BTC ETH 比例 怎麼分 比特幣 以太幣 配置',
  idlepool: '空手那份 換另一個幣 輪動 挪用',
  sizeup: '放多一點 加大 加碼更多 放少 比例 重押',
  plan: '定期定額 再平衡 每月投入 分批買 DCA',
  cost: '手續費 成本 價差 MAX 台幣買幣 滑價',
  costsens: '手續費 成本 划算 高一點',
  taxdrag: '稅 所得稅 報稅 海外所得 最低稅負 稅後',
  custody: '錢包 冷錢包 交易所倒閉 FTX 保管 安全 被盜',
  etfroute: 'ETF 美股 複委託 券商 IBIT 現貨 ETF',
  lev: '槓桿 合約 強平 爆倉 清算 倍數 期貨',
  twdview: '台幣 新台幣 匯率 台幣計價',
  stockweek: '台股 0050 股票 同時下跌',
  backup: '備份 換手機 還原 清除資料 搬家',
  data: '資料 交易所比對 價格錯 數據來源 可靠',
  trust: '紀錄 可信 竄改 帳本 新鮮 沒更新',
  health: '模型壞了 還正常嗎 失靈 異常',
  pupcal: '機率 會漲 準不準 校準 猜中',
  review: '每週檢討 換方法 換模型 冠軍',
  models: '模型 方法 驗證 挑戰者 冠軍 回測 運氣 過度擬合',
  tested: '訊號 指標 新聞 傳言 試過 沒通過 查一下',
  bigclues: '大漲 大跌 預測 事先 線索 前兆',
  notes: '研究 報告 文獻 筆記 來源',
  signals: '訊號細節 技術 指標 均線 波動',
};

/** Normalise for matching: NFKC (全形→半形), lower case, drop spaces / punctuation, a few 簡→繁 that people type. */
export function norm(s) {
  const S2T = { '税': '稅', '币': '幣', '盘': '盤', '买': '買', '卖': '賣', '损': '損', '备': '備', '杠': '槓', '杆': '桿', '钱': '錢', '涨': '漲', '险': '險', '庄': '莊' };
  return String(s ?? '').normalize('NFKC').toLowerCase().replace(/[\u4e00-\u9fff]/g, ch => S2T[ch] || ch)
    .replace(/[\s、，,。.!！?？「」『』（）()／/:：;；"'·…-]+/g, '');
}

/** Card ids (in index order) matching query `q`. Every word of q (split on spaces／、／，) must hit: the word is found in the
 *  card's text (label + title + KEYWORDS; not the group question — too broad), or one of the card's keywords (2+ characters) is inside the word
 *  (so 「要不要停損」 finds 停損). `extra` = { cardId: 'label title …' } from the page. Empty query → every card. */
export function findCards(q, extra = {}) {
  const words = String(q ?? '').split(/[\s、，,／/]+/).map(norm).filter(Boolean);
  const all = GROUPS.flatMap(g => g.cards);
  if (!words.length) return all;
  return all.filter(id => {
    const kws = String(KEYWORDS[id] ?? '').split(/\s+/).map(norm).filter(k => k.length >= 2);
    const hay = norm([KEYWORDS[id], extra[id]].join(' '));
    return words.every(w => hay.includes(w) || kws.some(k => w.includes(k)));
  });
}

/** One plain line under the box: how many cards, or what to try when nothing matched. */
export function findLine(q, n) {
  if (!String(q ?? '').trim()) return '';
  if (n === 0) return '沒找到——換個說法試試（例：稅、停損、USDT、FOMC、備份），或點下面「全部打開」。';
  return `找到 ${n} 張，點一下就會打開那一組。`;
}
