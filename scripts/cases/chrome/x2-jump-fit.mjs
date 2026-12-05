// scripts/cases/chrome/x2-jump-fit.mjs: X2, the 6 wide's first-pixel jump, predictions only (CAP-X2JUMP2-PREDICTED.json).
// The candidate in its 'rule' (jump to 19 when x of line 21 = a * window + b has a fraction under 0.5) must reproduce
// the five read windows, R1 and R2 (1545 in CAP-X2T9, 1548 to 1557 in CAP-X2JUMP), its line x must be the read start
// box's x at each, and its table must be the candidate at every window from 1545 to 1562. Nothing in the editor reads it.
import { readFileSync } from 'node:fs';

const finding = (n) => JSON.parse(readFileSync(new URL(`../../../parity/findings/${n}.json`, import.meta.url)));

export const jumpRing = (rule, window) => {
  const x = rule.a * window + rule.b;
  return x - Math.floor(x) < rule.under ? rule.jump : rule.keep;
};

export default ({ errors }) => {
  const p = finding('CAP-X2JUMP2-PREDICTED'), rule = p.rule || {};
  if (![rule.a, rule.b, rule.under].every(Number.isFinite) || !rule.jump || !rule.keep) { errors.push('CAP-X2JUMP2-PREDICTED: its rule has no a, b, under, jump and keep'); return; }
  const reads = { ...finding('CAP-X2T9').reads, ...finding('CAP-X2JUMP').reads };
  let fit = 0;
  for (const w of [1545, 1548, 1551, 1554, 1557]) for (const r of ['R1', 'R2']) {
    const box = reads[`${r} w6 ${w} start`]?.block?.box, ring = reads[`${r} w6 ${w} -1`]?.ring;
    if (!box || !ring) { errors.push(`X2 jump fit: no ${r} read at ${w}`); continue; }
    if (Math.abs(rule.a * w + rule.b - box[0]) > 1e-6) errors.push(`X2 jump fit ${r} ${w}: line x ${rule.a * w + rule.b}, read ${box[0]}`);
    else if (jumpRing(rule, w) !== ring) errors.push(`X2 jump fit ${r} ${w}: candidate ${jumpRing(rule, w)}, read ${ring}`);
    else fit++;
  }
  if (fit !== 10) errors.push(`X2 jump fit: ${fit} of 10 reads fitted`);
  const keys = Object.keys(p.predicted || {});
  if (keys.length !== 18) errors.push(`CAP-X2JUMP2-PREDICTED: ${keys.length} windows, 18 wanted (1545 to 1562)`);
  for (let w = 1545; w <= 1562; w++) {
    const said = p.predicted?.[`w6 ${w}`]?.['-1'];
    if (said !== jumpRing(rule, w)) errors.push(`CAP-X2JUMP2-PREDICTED w6 ${w}: says ${said}, its rule ${jumpRing(rule, w)}`);
  }
};
