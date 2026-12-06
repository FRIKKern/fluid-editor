// scripts/cases/chrome/p3-panel-top-fit.mjs: P3, the Edit Section panel's top after a typed Custom height and when opened
// again, predictions only (CAP-P3PANELTOP-PREDICTED.json). The candidate in its rule, run over the steps of the seven seen
// findings below, must fit 59 of their 70 steady tops within 1 px and miss exactly the 11 its rule names (each fresh
// session's first typed height left out: it jumps). Its predicted tops must be the candidate's and ours (sectionPanelTop)
// on its own heights. Nothing in the editor reads it.
import { readFileSync } from 'node:fs';
import { sectionPanelTop } from '../../../app/src/section-chrome.js';

const finding = (n) => JSON.parse(readFileSync(new URL(`../../../parity/findings/${n}.json`, import.meta.url)));
const SEEN = ['CAP-P3REMEMBER', 'CAP-P3PANEL', 'CAP-P3SETTLE', 'CAP-P3STILL', 'CAP-P3STILL2', 'CAP-P3SPLIT-1', 'CAP-P3SPLIT-2'];
const MISSES = ['CAP-P3PANEL up 125', 'CAP-P3PANEL up 150', 'CAP-P3SETTLE 75 at 0', 'CAP-P3SETTLE 150 at 0', 'CAP-P3STILL 110',
  'CAP-P3STILL 125', 'CAP-P3STILL 150', 'CAP-P3STILL2 110', 'CAP-P3STILL2 150', 'CAP-P3SPLIT-1 c1 125', 'CAP-P3SPLIT-2 c1 125'];

// The candidate, from the rule's params P. Window pixels at scroll 0; edit is the Edit Section button's top.
export const panelTopRule = (P) => {
  const frame = P.window - P.frameTop;
  const height = (n) => Math.round(Math.max((n * frame) / 100, P.emptyContent + P.padPerUnit * n) * 10) / 10;
  const change = (p, h0, h1, edit) => {
    if (h1 < h0) p = Math.max(edit + P.openBelowButton, Math.min(p, h1 - P.shrinkBelow));
    const m = P.moveBase + h1 / P.moveDivisor;
    if (h1 > h0 && m > p && m + P.panelHeight <= P.window) p = m;
    return p;
  };
  // A height set at once is one change; typed by keys, one change per key (typing 125 passes 1 and 12).
  const set = (p, h0, values, edit) => {
    for (const n of values) { p = change(p, h0, height(n), edit); h0 = height(n); }
    return Math.round(p);
  };
  const reopen = (h) => Math.round(P.reopenAt945 + (h - frame) * P.reopenSlope);
  return { height, set, reopen };
};
const keysOf = (v) => [...String(v)].map((_, i) => Number(String(v).slice(0, i + 1)));

export default ({ errors }) => {
  const pred = finding('CAP-P3PANELTOP-PREDICTED'), P = pred.rule?.params;
  if (!P || !['window', 'frameTop', 'openBelowButton', 'moveBase', 'moveDivisor', 'panelHeight', 'shrinkBelow', 'reopenAt945', 'reopenSlope', 'emptyContent', 'padPerUnit', 'throwaway'].every((k) => Number.isFinite(P[k])) || !Array.isArray(P.heights)) {
    errors.push('CAP-P3PANELTOP-PREDICTED: its rule has no complete params'); return;
  }
  const rule = panelTopRule(P);
  // The seen: walk each finding's steps, scoring each read that follows a height change or an opening after Escape.
  let fit = 0, total = 0;
  const missed = [];
  for (const name of SEEN) {
    const f = finding(name);
    let p = null, h = null, first = true, closed = false, pending = null;
    for (const [k, a] of f.steps) {
      if (k === 'enter') { p = null; first = true; closed = false; pending = null; }
      else if (k === 'panel') pending = { kind: 'open' };
      else if (k === 'press' && a === 'Escape') { p = null; closed = true; pending = null; }
      else if (k === 'frameTo' && p != null) pending = { kind: 'scroll' };
      else if (k === 'fillRange') pending = { kind: 'set', values: [Number(a)] };
      else if (k === 'fillStill') pending = { kind: 'set', values: keysOf(a) };
      else if (k === 'read') {
        const r = f.reads[a]?.panelState;
        if (!r || !pending) continue;
        const top = r.panel ? r.panel.box[1] : null, edit = r.editSection?.[0]?.[1], { kind, values } = pending;
        pending = null;
        let want = null;
        if (kind === 'open' && closed && top != null) want = rule.reopen(r.sectionH);
        else if (kind === 'set' && p != null && top != null && !first) want = rule.set(p, h, values, edit);
        if (want != null) {
          total++;
          if (Math.abs(want - top) <= 1) fit++;
          else missed.push(`${name} ${a}`);
        }
        if (kind === 'set') first = false;
        p = top; h = r.sectionH;
      }
    }
  }
  if (total !== 70 || fit !== 59) errors.push(`P3 panel top fit: ${fit} of ${total} seen tops fitted, 59 of 70 wanted`);
  const extra = missed.filter((m) => !MISSES.includes(m)), back = MISSES.filter((m) => !missed.includes(m));
  if (extra.length) errors.push(`P3 panel top fit: missed and not named: ${extra.join(', ')}`);
  if (back.length) errors.push(`P3 panel top fit: named misses that now fit (update the rule's seen): ${back.join(', ')}`);
  // The predictions: the candidate's and ours on the file's own heights, on Blocks Probe's Edit Section button as read.
  const blank = finding('CAP-P3REMEMBER').reads['M1 open'].panelState, edit = blank.editSection[0][1];
  const oursAt = (sh) => sectionPanelTop({ edit, H: P.window, secTop: P.frameTop, secBottom: P.frameTop + sh });
  let p = P.window, h = rule.height(P.throwaway), ours = oursAt(blank.sectionH);
  for (const n of P.heights) {
    const typed = rule.set(p, h, keysOf(n), edit);
    h = rule.height(n);
    const opened = rule.reopen(h), oursOpened = oursAt(h);
    for (const [c, cand, o] of [[`${n} typed`, typed, ours], [`${n} reopen`, opened, oursOpened]]) {
      const said = pred.predicted?.[c];
      if (!said) { errors.push(`CAP-P3PANELTOP-PREDICTED: no case ${c}`); continue; }
      if (said.sectionH !== h) errors.push(`CAP-P3PANELTOP-PREDICTED ${c}: section ${said.sectionH}, its rule ${h}`);
      if (said.candidate !== cand) errors.push(`CAP-P3PANELTOP-PREDICTED ${c}: says ${said.candidate}, its rule ${cand}`);
      if (said.ours !== o) errors.push(`CAP-P3PANELTOP-PREDICTED ${c}: ours ${said.ours}, sectionPanelTop gives ${o}`);
      if (JSON.stringify(pred.cases?.[c]) !== JSON.stringify([`R1 ${c.replace(' typed', '')}`, `R2 ${c.replace(' typed', '')}`])) errors.push(`CAP-P3PANELTOP-PREDICTED ${c}: its case is not R1 and R2`);
    }
    p = opened; ours = oursOpened;
  }
  if (Object.keys(pred.predicted || {}).length !== P.heights.length * 2) errors.push('CAP-P3PANELTOP-PREDICTED: a predicted case its heights do not make');
};
