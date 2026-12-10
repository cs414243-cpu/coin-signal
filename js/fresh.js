// v10: 回測資料日期 — every backtest card in 進階 says how recent its data is, and gets a mild note when the numbers
// are more than 10 days behind the latest closed daily bar. Pure functions (no DOM, no fetch). Top card is never touched.
import { expectedAsof } from './trust.js';
export const STALE_DAYS = 10;
const DAY = 86400000;
const dnum = s => Date.parse(s + 'T00:00:00Z') / DAY;
const minDate = xs => xs.filter(Boolean).sort()[0] || null;
const coinsMin = (d, k) => d?.coins ? minDate(Object.values(d.coins).map(c => c?.[k])) : null;

/** Last daily bar (YYYY-MM-DD, UTC candle date) behind a data file. Uses the v10 `as_of` field, else the file's own dates. */
export function asofOf(kind, d) {
  if (!d) return null;
  switch (kind) {
    case 'outcomes': case 'flips': return d.as_of || coinsMin(d, 'last_bar');
    case 'backtest': case 'decision': return d.as_of || coinsMin(d, 'last_date');
    case 'weekly': return d.as_of_parts?.weekly || d.weekly?.data_end || asofOf('decision', d);
    case 'dca': return d.as_of || d.conventions?.end || null;
    case 'walkforward': return d.walkforward?.models?.[d.champion?.key]?.end || null;
    default: return d.as_of || null;
  }
}
/** Days between the backtest's last bar and the latest closed bar the app should know about at `now` (ms). */
export function lagDays(asof, now) { return asof ? Math.round(dnum(expectedAsof(now)) - dnum(asof)) : null; }
export const isStale = (asof, now) => !asof || lagDays(asof, now) > STALE_DAYS;
export const ymdSlash = s => s ? s.replace(/-/g, '/') : '—';
// v137: one date language. Binance daily candle 2026-12-06 (UTC) closes 2026/12/7 08:00 Taipei — the home page already
// says 「12/10 早上 8 點收盤」 for candle 12-09, so every 「資料到」 line now names the same close moment instead of the raw candle
// date (before v137 the same data end read 2026/12/06, 2026/12/6, 12/6 and 2026/12/7 收盤 in different cards).
// opts.plain = the date is NOT a Binance candle (US/Taiwan trading day, e.g. the 定期定額 card's MAX premium end): raw date kept.
export function closeYMD(s) {
  if (!s || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return '—';
  const d = new Date(s + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + 1);
  return `${d.getUTCFullYear()}/${d.getUTCMonth() + 1}/${d.getUTCDate()} 早上 8 點收盤`;
}
export function closeMDText(s) {
  if (!s || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return '—';
  const d = new Date(s + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + 1);
  return `${d.getUTCMonth() + 1}/${d.getUTCDate()} 早上 8 點收盤`;
}
const dateText = (asof, opts) => opts?.plain ? ymdSlash(asof) : (asof ? closeYMD(asof) : '—');

/** Small plain line(s) for a backtest card. */
export function asofLine(asof, now, opts) {
  const stale = isStale(asof, now);
  return `<p class="small muted bt-asof" data-asof="${asof || ''}" data-stale="${stale ? 1 : 0}">回測資料到 ${dateText(asof, opts)}</p>` +
    (stale ? `<p class="small bt-stale">回測數字超過 ${STALE_DAYS} 天沒更新，先當參考就好。</p>` : '');
}
/** Insert the line right after the card's first </h2>, else right after its opening tag. '' stays ''. */
export function withAsof(html, asof, now, opts) {
  if (!html) return html;
  const line = asofLine(asof, now, opts);
  const i = html.indexOf('</h2>');
  if (i >= 0) return html.slice(0, i + 5) + line + html.slice(i + 5);
  const j = html.indexOf('>');
  return j >= 0 ? html.slice(0, j + 1) + line + html.slice(j + 1) : line + html;
}

// v44: the seven later cards (trips, underwater, costsens, ladder, flipdrift, scorenoise, bandnoise) are now re-run every
// Monday by backtest/refresh_all.py (forecast/weekly.sh). Their in-text 「資料到」 uses the same date format and the same
// > 10-day note as the card-top line, so a card whose Monday refresh failed says so in plain words.
export const WEEKLY_NOTE = '每週一自動重算';
export function asofInline(asof, now = Date.now(), opts) {
  const stale = isStale(asof, now);
  return `<span class="bt-asof-inline" data-asof="${asof || ''}" data-stale="${stale ? 1 : 0}">資料到 ${dateText(asof, opts)}</span>` +
    (stale ? `<span class="bt-stale">（超過 ${STALE_DAYS} 天沒更新，先當參考就好）</span>` : '');
}
