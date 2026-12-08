// v23: 回測是不是運氣（過度擬合檢查） — numbers copied from the audit report (tests check they match).
// v111 (2026-12-03): numbers now from proto_overfit_audit_v2_report.json (same v1 code/rules, universe = all 111 proposal daily
// files, 424 alternatives instead of 100); `prev` = the v1 report (2026-11-13) so the card can say how the haircut moved.
// v131 (2026-12-08): numbers from proto_overfit_audit_v3_report.json (v2 code, universe = all 119 daily files, 455 alternatives);
// `prev` stays the first audit (v1, 11/13), `mid` = v2 (12/3), so the card can show how the haircut moved each time.
// Deflated Sharpe (N trials), PBO/CSCV on the 300-config grid, Hansen SPA over the rejected alternatives; 2024→ backtest, costs as paper_sim.
export const OVERFIT = {"as_of": "2026-11-10", "audit_date": "2026-12-08", "oos_start": "2024-01-01", "n_trials": 795, "dsr_oos": 0.756, "dsr_wf": 0.8084, "psr_hold_oos": 0.7349, "mintrl_days": 1325.0, "grid_n": 300, "pbo": 0.2849, "n_alts": 455, "n_above": 135, "spa_c": 0.378, "rc_p": 0.844, "alt_pbo": 0.7044, "lunar_rank": 2, "prev": {"date": "2026-11-13", "n_trials": 440, "dsr_oos": 0.7852, "n_alts": 100}, "mid": {"date": "2026-12-03", "n_trials": 764, "dsr_oos": 0.7579, "n_alts": 424}};
const pc0 = x => `${Math.round(x * 100)}%`;
/** One plain line for the advanced 「預測模型與自我改善機制」 card. */
export function overfitLine(X = OVERFIT) {
  if (!X?.n_trials || !X?.n_alts) return '';
  const y = X.oos_start.slice(0, 4), yrs = (X.mintrl_days / 365).toFixed(1);
  const proven = X.dsr_oos >= 0.95;
  const edge = proven ? `冠軍 ${y} 年起的回測成績不是「試很多次、挑到運氣最好那個」的把握有 ${pc0(X.dsr_oos)}（已過 95%，算證實）` : `冠軍 ${y} 年起的回測成績不是「試很多次、挑到運氣最好那個」的把握約 ${pc0(X.dsr_oos)}（要 95% 才算證實，<strong>還沒證實</strong>）`;
  const hidden = X.spa_c < 0.10 ? `被否決的 ${X.n_alts} 種做法裡很可能有真的比冠軍好的，要重新檢查` : `被否決的 ${X.n_alts} 種做法裡有 ${X.n_above} 種回測數字比冠軍好，但一起檢查後差距都在運氣範圍內，沒有證據顯示錯殺了好方法（只小一點點的改善本來就驗不出來）`;
  const md = s => `${+s.slice(5, 7)}/${+s.slice(8, 10)}`;
  const mid = X.mid?.n_trials && X.mid.n_trials !== X.n_trials && X.mid.n_trials !== X.prev?.n_trials ? `${md(X.mid.date)} 重算約 ${X.mid.n_trials} 種、約 ${pc0(X.mid.dsr_oos)}；` : '';
  const moved = X.prev?.n_trials && X.prev.n_trials !== X.n_trials ? `（${md(X.prev.date)} 第一次算時試過約 ${X.prev.n_trials} 種、把握約 ${pc0(X.prev.dsr_oos)}；${mid}${md(X.audit_date)} 把之後又試的都算進去重算：試得越多，同樣的成績越可能只是運氣）` : '';
  return `<p id="overfit"><strong>回測是不是運氣</strong>：把到目前試過的約 ${X.n_trials} 種做法都算進去，${edge}${moved}；賺得比一直抱著穩的把握約 ${pc0(X.psr_hold_oos)}。把 ${X.grid_n} 組設定的歷史切兩半輪流「挑最好、再看另一半」，約 ${pc0(X.pbo)} 的機會挑到的那組在另一半反而落到一半以下。${hidden}。<strong>結論：冠軍可以繼續當參考，但優勢還不能當成保證；就算它真有回測這麼好，光靠實際紀錄要證明也大約要 ${yrs} 年。</strong></p>`;
}

/** v111: one short paragraph for the top of 「試過但沒通過的訊號」 — why a variant that "looked better in the backtest" is still
 *  not adopted. Numbers = proto_overfit_audit_v2_report.json (OOS 2024→2026-11-10 Sharpe of 424 rejected alternatives vs the
 *  champion; Hansen SPA / White RC over all of them; CSCV "pick the best of the first half" over champion + alternatives). */
export function testedNote(X = OVERFIT) {
  if (!X?.n_alts || !Number.isFinite(X.alt_pbo) || !Number.isFinite(X.spa_c)) return '';
  const md = s => `${+s.slice(5, 7)}/${+s.slice(8, 10)}`;
  const luck = X.spa_c >= 0.10 && X.rc_p >= 0.10;
  const moon = Number.isInteger(X.lunar_rank) && X.lunar_rank <= 5 ? `（回測最好看的前 ${X.lunar_rank <= 3 ? 3 : 5} 名裡，還有一個是「看月亮圓缺買賣」）` : '';
  return `<p class="small ts-luck" id="ts-luck"><strong>回測比較好看，為什麼還是不採用？</strong>到 ${md(X.audit_date)} 為止，這些訊號和其他做法一共試了 ${X.n_alts} 種版本，其中 ${X.n_above} 種在 ${X.oos_start.slice(0, 4)} 年起的回測比冠軍好看${moon}。${luck ? '但把全部一起檢查，差距都在「試很多次總會碰到幾個運氣好的」範圍內' : '而且全部一起檢查後，差距大到不像運氣，要重新檢查'}；在這些版本裡用前一段時間挑「最好的那個」，約 ${pc0(X.alt_pbo)} 的機會到另一段時間落到一半以下。所以看到「某訊號回測很準」，先打個大折扣。</p>`;
}
