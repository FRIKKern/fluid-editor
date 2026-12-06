// scripts/cases/chrome/p3-panel-reopen-fit.mjs: P3, where the Edit Section panel's top comes back when it is closed and
// opened again, the last refit before the rule freezes; predictions only (CAP-P3PANELTOP2-PREDICTED.json). Its rule must
// put every seen reopen top within 1 px of each read (CAP-P3PANELTOP, CAP-P3REMEMBER; the steady older reads open no panel
// again, so they add none, and the walk says so), and the old rule (CAP-P3PANELTOP-PREDICTED) must miss some. Its predicted
// tops must be its rule's, the old rule's and ours (sectionPanelTop) on its own setups. Nothing in the editor reads it.
import { readFileSync } from 'node:fs';
import { sectionPanelTop } from '../../../app/src/section-chrome.js';

const finding = (n) => JSON.parse(readFileSync(new URL(`../../../parity/findings/${n}.json`, import.meta.url)));
const SEEN = ['CAP-P3PANELTOP', 'CAP-P3REMEMBER', 'CAP-P3PANEL', 'CAP-P3SETTLE', 'CAP-P3STILL', 'CAP-P3STILL2', 'CAP-P3SPLIT-1', 'CAP-P3SPLIT-2'];
const READS = 18; // 10 in CAP-P3PANELTOP, 8 in CAP-P3REMEMBER, none in the older reads

// The rule, from its params P. Window pixels; frame is the page frame's height (the window less the bar on top).
export const reopenRule = (P) => {
  const height = (n, frame) => Math.round(Math.max((n * frame) / 100, P.emptyContent + P.padPerUnit * n) * 10) / 10;
  // The seen tops at frame 945 as knots, straight between them and on past the ends; another frame scales the curve.
  const knot = (h) => {
    const K = P.knots, j = K.findIndex(([x]) => x > h), i = j < 0 ? K.length - 1 : Math.max(1, j);
    const [[x0, y0], [x1, y1]] = [K[i - 1], K[i]];
    return y0 + ((h - x0) * (y1 - y0)) / (x1 - x0);
  };
  const reopen = (h, frame) => {
    if (h > P.scrollAbove * frame) return P.scrolledTop;
    const s = frame / P.knotFrame;
    return Math.round(P.frameTop + s * (knot(h / s) - P.frameTop));
  };
  return { height, reopen };
};
// The old rule, CAP-P3PANELTOP-PREDICTED's reopen, as written there: one line through 334 at 945.
const oldRule = (h, frame) => Math.round(334 + 0.3457 * (h - frame));

export default ({ errors }) => {
  const pred = finding('CAP-P3PANELTOP2-PREDICTED'), P = pred.rule?.params;
  if (!P || !['window', 'frameTop', 'knotFrame', 'scrollAbove', 'scrolledTop', 'emptyContent', 'padPerUnit'].every((k) => Number.isFinite(P[k])) || !Array.isArray(P.knots) || !Array.isArray(P.setups)) {
    errors.push('CAP-P3PANELTOP2-PREDICTED: its rule has no complete params'); return;
  }
  const rule = reopenRule(P);
  // The seen: each read that follows an opening after Escape, in every seen finding.
  let total = 0, oldFit = 0;
  for (const name of SEEN) {
    const f = finding(name);
    let closed = false, pending = false;
    for (const [k, a] of f.steps) {
      if (k === 'enter') { closed = false; pending = false; }
      else if (k === 'press' && a === 'Escape') closed = true;
      else if (k === 'panel') pending = closed;
      else if (k === 'read' && pending) {
        pending = false; closed = false;
        const r = f.reads[a]?.panelState;
        if (!r?.panel) { errors.push(`P3 reopen fit: ${name} ${a} has no panel`); continue; }
        const top = r.panel.box[1], want = rule.reopen(r.sectionH, r.frameH);
        total++;
        if (Math.abs(want - top) > 1) errors.push(`P3 reopen fit: ${name} ${a} read ${top}, its rule ${want}`);
        if (r.scrollY === 0 && Math.abs(oldRule(r.sectionH, r.frameH) - top) <= 1) oldFit++;
      }
    }
  }
  if (total !== READS) errors.push(`P3 reopen fit: ${total} seen reopen reads walked, ${READS} wanted`);
  if (oldFit >= total) errors.push('P3 reopen fit: the old rule fits every seen reopen too, so the refit is no rival');
  // The predictions: every setup's case, its rule's, the old rule's and ours (scroll 0, on the run's Edit Section button).
  const edit = finding('CAP-P3PANELTOP').reads['R1 open'].panelState.editSection[0][1];
  for (const { name, n, window } of P.setups) {
    const frame = window - P.frameTop, h = rule.height(n, frame), said = pred.predicted?.[name];
    if (!said) { errors.push(`CAP-P3PANELTOP2-PREDICTED: no case ${name}`); continue; }
    const ours = sectionPanelTop({ edit, H: window, secTop: P.frameTop, secBottom: P.frameTop + h });
    if (said.sectionH !== h) errors.push(`CAP-P3PANELTOP2-PREDICTED ${name}: section ${said.sectionH}, its rule ${h}`);
    if (said.candidate !== rule.reopen(h, frame)) errors.push(`CAP-P3PANELTOP2-PREDICTED ${name}: says ${said.candidate}, its rule ${rule.reopen(h, frame)}`);
    if (said.old !== oldRule(h, frame)) errors.push(`CAP-P3PANELTOP2-PREDICTED ${name}: old ${said.old}, the old rule ${oldRule(h, frame)}`);
    if (said.ours !== ours) errors.push(`CAP-P3PANELTOP2-PREDICTED ${name}: ours ${said.ours}, sectionPanelTop gives ${ours}`);
    if (JSON.stringify(pred.cases?.[name]) !== JSON.stringify([`A ${name}`, `B ${name}`])) errors.push(`CAP-P3PANELTOP2-PREDICTED ${name}: its case is not A and B`);
    for (const run of ['A', 'B']) if (!pred.steps?.some(([k, a]) => k === 'read' && a === `${run} ${name}`)) errors.push(`CAP-P3PANELTOP2-PREDICTED: no step reads ${run} ${name}`);
  }
  if (Object.keys(pred.predicted || {}).length !== P.setups.length) errors.push('CAP-P3PANELTOP2-PREDICTED: a predicted case its setups do not make');
};
