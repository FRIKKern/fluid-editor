// U10, predictions only: refit 1 of rule S (scripts/cases/text/u10-para-spans-fit.mjs) after CAP-U10PARASPANS.json held
// 32 of 40. All 8 misses were layout 2's button after layout 0: right under the second paragraph there, a row under it in
// the 2026-11-09 walks. Nothing here is ours' rule until a fresh read confirms it.
//
// The reads part the walks by their words. A paragraph is "full" at layout 2 (8 columns) when one more line would need
// one more row: its span at lines + 1 is more than at lines. In every seen walk with the gap both paragraphs are full
// (1 line in 2 rows, 3 lines in 3); in every new case without it one is not (2 lines in 3 rows, 4 in 4, 6 in 5, and
// F4's long first one). Spare room in a paragraph takes up the button's row.
//   Refit 1: rule S, but at layout 2 the button is one row under the second paragraph (after 0, 3 and 4) only when
//            both paragraphs are full; else right under it.
//   Rival S:  as pushed in CAP-U10PARASPANS-PREDICTED.json, the row whatever the words.
//   Rival N:  no row after layout 0 (the fresh-page start or a changed editor, not the words); after 3 and 4 as S.
//   Rival ours (app/src/section-layouts-data.js h1p2 and h1p2b1): S's steps, every paragraph 3 rows.
// The cases part refit 1 from N on full paragraphs on a fresh page (one is CAP-U10BTN-WLA's words), and refit 1 from S
// and N after layouts 3 and 4, which no fresh read has yet.
//
// Usage: node scripts/cases/text/u10-para-spans-refit1-fit.mjs           checks every rule against the seen reads, and the
//                                                                        stored predictions against them
//        node scripts/cases/text/u10-para-spans-refit1-fit.mjs --write   also writes CAP-U10PARASPANS2-PREDICTED.json
import { readFileSync, writeFileSync } from 'node:fs';

const FINDINGS = new URL('../../../parity/findings/', import.meta.url), OUT = 'CAP-U10PARASPANS2-PREDICTED.json';
const PITCH = 41.09, GAP = 11, PAD = 33.5, LINE = 22.4, K = 7.8, K_RANGE = [7.0, 7.4, 7.8, 8.2, 8.6];
const H = '<h2>Heading words for a probe</h2>', P = 'Paragraph words for a probe', P2 = 'Second paragraph words';
const PL = 'Second paragraph words that run on for a good while, longer than the first one, so that in a narrow column this paragraph takes several lines';
const T2 = 'Paragraph words that run on for a good while in a narrow column, then on past the end of the line';
const T4 = `${T2} and over the next one, with more plain words to fill it, and then on again over a further line, so the block has to grow`;
const T6 = `${T4} to hold them all, one more stretch of plain words, and a last few words to end on, and then still more words after`;

const lines = (text, cols, k = K) => {
  const cap = Math.floor(k * cols);
  let n = 1, w = 0;
  for (const x of text.split(/\s+/).filter(Boolean)) {
    if (w === 0) w = x.length;
    else if (w + 1 + x.length <= cap) w += 1 + x.length;
    else { n++; w = x.length; }
  }
  return n;
};
const spanOf = (n) => Math.max(1, Math.ceil((LINE * n + PAD + GAP) / PITCH));
const span = (text, cols, k = K) => spanOf(lines(text, cols, k));
const full = (text, k = K) => spanOf(lines(text, 8, k) + 1) > spanOf(lines(text, 8, k));

// Each rule: a paragraph's span, and whether layout 2's button takes its row after the pick `after`.
const STEP = new Set([0, 3, 4]);
const RULES = {
  refit1: { sp: span, row: (after, p0, p1) => STEP.has(after) && full(p0) && full(p1) },
  S: { sp: span, row: (after) => STEP.has(after) },
  N: { sp: span, row: (after) => after === 3 || after === 4 },
  ours: { sp: () => 3, row: (after) => STEP.has(after) },
};
const HEAD2 = { 0: 1, 1: 2, 3: 3, 4: 3, 5: 2, 6: 2, 7: 2 };
// Every block's desktop area (sorted) and the section rows at a pick of layout 2 or 3, after the pick `after`.
function places(rule, layout, after, p0, p1, button) {
  const { sp, row } = RULES[rule], out = [];
  if (layout === 2) {
    const s0 = sp(p0, 8), s1 = sp(p1, 8);
    out.push(`1/3/${1 + (HEAD2[after] ?? 2)}/13`, `1/15/${1 + s0}/23`, `${1 + s0}/15/${1 + s0 + s1}/23`);
    if (button) { const st = 1 + s0 + s1 + (row(after, p0, p1) ? 1 : 0); out.push(`${st}/15/${st + 3}/23`); }
  } else {
    const s0 = sp(p0, 7), s1 = sp(p1, 7);
    out.push(`1/3/${after === 0 ? 3 : 5}/10`, `1/11/${1 + s0}/18`, `1/19/${1 + s1}/26`);
    if (button) { const st = 1 + s0 + (after === 0 ? 0 : 1); out.push(`${st}/11/${st + 3}/18`); }
  }
  return { areas: out.sort(), rows: Math.max(...out.map((a) => +a.split('/')[2])) - 1 };
}
const j = (x) => JSON.stringify(x);

// The seen reads: the four walks rule S was fitted on (both runs each), and CAP-U10PARASPANS.json's 20 cases A and B.
const WALKS = { 'WALK-W2': [P, P2, true], 'WALK-W3': [P, P2, false], 'BTN-WL': [P, PL, true], 'BTN-WB': [P, P2, true] };
const FRESH = { C2: [P, T2, true], C4: [P, T4, true], C6: [P, T6, true], F4: [T4, P2, true], N6: [P, T6, false] };
function seen() {
  const out = [];
  const walk = (file, reads, words, only) => {
    let prev = null;
    for (const [label, r] of Object.entries(reads)) {
      if (only && !label.startsWith(only)) continue;
      if (!/ layout \d$/.test(label)) continue;
      const pick = +label.split(' ').pop();
      if ((pick === 2 || pick === 3) && prev !== null) {
        const want = j({ areas: r.areas.map((a) => a[0]).sort(), rows: r.look.rows });
        const got = Object.fromEntries(Object.keys(RULES).map((k) => [k, j(places(k, pick, prev, ...words))]));
        out.push({ name: `${file} ${label} after ${prev}`, want, got });
      }
      prev = pick;
    }
  };
  const read = (f) => JSON.parse(readFileSync(new URL(`${f}.json`, FINDINGS), 'utf8')).reads;
  for (const [f, words] of Object.entries(WALKS)) for (const run of ['A', 'B']) walk(`CAP-U10${f}${run}`, read(`CAP-U10${f}${run}`), words);
  const fresh = read('CAP-U10PARASPANS');
  for (const [c, words] of Object.entries(FRESH)) for (const run of ['A', 'B']) walk('CAP-U10PARASPANS', fresh, words, `${run} ${c} `);
  return out;
}

// Unseen setups, each stable over the whole fitted K_RANGE (spans at 7 and 8 columns, and full at 8).
const T3 = 'First paragraph words that go on for some time in a narrow column, past the end of one line and over the next, and then on to a third line';
export const CASES = {
  WL: { mix: 'h1p2b1', texts: [P, PL], button: true, why: 'CAP-U10BTN-WLA.json\'s words on a fresh page, both full: refit 1 and S keep the row after 0, N does not' },
  B3: { mix: 'h1p2b1', texts: [T3, PL], button: true, why: 'both paragraphs 3 lines in 3 rows, full, the first one long: refit 1 and S keep the row after 0, N does not' },
  B1: { mix: 'h1p2b1', texts: [T3, P2], button: true, why: 'a first paragraph of 3 lines and a second of 1, both full: refit 1 and S keep the row after 0, N does not' },
  G2: { mix: 'h1p2b1', texts: [T2, P2], button: true, why: 'a first paragraph of 2 lines in 3 rows, not full: refit 1 drops the row after 0, 3 and 4; S keeps all three; N keeps it after 3 and 4' },
};
const PICKS = [0, 2, 0, 3, 1, 2, 1, 3, 2, 4, 2];

export function predictions() {
  const steps = [], predicted = {}, cases = {};
  for (const run of ['A', 'B']) for (const [name, c] of Object.entries(CASES)) {
    steps.push(['toPage', 'Blocks Probe'], ['window', 1600, 1000], ['enter'], ['blank']);
    for (const t of [H, ...c.texts.map((x) => `<p>${x}</p>`)]) steps.push(['add', 0, 'Text'], ['editText', 0, 'new'], ['pasteHere', 0, 'new', t], ['press', 'Escape'], ['press', 'Escape']);
    if (c.button) steps.push(['add', 0, 'Button'], ['press', 'Escape']);
    const R = { look: 0, areas: 0, aligns: 0 };
    steps.push(['moveAt', 800, 28], ['pause', 600], ['read', `${run} ${name} start`, R], ['frameTo', 0], ['moveAt', 800, 300], ['pause', 900], ['pressEl', '[data-test="toolbar-layout-switcher"]'], ['moveAt', 800, 28], ['pause', 1200]);
    PICKS.forEach((pick, i) => {
      const label = `${name} ${String(i + 1).padStart(2, '0')} layout ${pick}`;
      steps.push(['pressLayout', pick], ['moveAt', 800, 28], ['pause', 1200], ['read', `${run} ${label}`, R]);
      if (pick !== 2 && pick !== 3) return;
      (cases[label] ??= []).push(`${run} ${label}`);
      if (run === 'B') return;
      const [p0, p1] = c.texts, after = PICKS[i - 1], cols = pick === 2 ? 8 : 7;
      const row = { mix: c.mix, after, lines: [lines(p0, cols), lines(p1, cols)], spans: [span(p0, cols), span(p1, cols)], full: [full(p0), full(p1)] };
      for (const k of Object.keys(RULES)) row[k] = places(k, pick, after, p0, p1, c.button);
      predicted[label] = row;
    });
  }
  return { steps, predicted, cases };
}

const rows = seen(), score = (k, f = () => true) => rows.filter((r) => f(r) && r.want === r.got[k]).length;
const fresh = (r) => r.name.startsWith('CAP-U10PARASPANS ');
for (const r of rows) if (r.want !== r.got.refit1) console.log(`DIFF ${r.name}: oracle ${r.want}, refit 1 ${r.got.refit1}`);
for (const k of Object.keys(RULES)) console.log(`${k}: ${score(k, (r) => !fresh(r))} of ${rows.filter((r) => !fresh(r)).length} walk reads, ${score(k, fresh)} of ${rows.filter(fresh).length} CAP-U10PARASPANS reads`);
// 120 walk picks and 40 fresh ones; refit 1 holds all 160, S 152, N 150 (it misses the walks' 10 after 0), ours none.
const want = { refit1: [120, 40], S: [120, 32], N: [110, 40], ours: [0, 0] };
if (rows.length !== 160) process.exitCode = 1;
for (const [k, [w, f]] of Object.entries(want)) if (score(k, (r) => !fresh(r)) !== w || score(k, fresh) !== f) { console.log(`DIFF ${k} does not score ${w} and ${f}`); process.exitCode = 1; }
// Each case's spans and fullness hold over the whole fitted range, so no prediction hangs on 7.8.
for (const [name, c] of Object.entries(CASES)) for (const t of c.texts) {
  const vary = [7, 8].some((cols) => new Set(K_RANGE.map((k) => span(t, cols, k))).size !== 1) || new Set(K_RANGE.map((k) => full(t, k))).size !== 1;
  if (vary) { console.log(`DIFF ${name}: "${t.slice(0, 24)}…" changes span or fullness over ${K_RANGE.join(', ')}`); process.exitCode = 1; }
}

const { steps, predicted, cases } = predictions();
const file = JSON.parse(readFileSync(new URL(OUT, FINDINGS), 'utf8'));
if (process.argv.includes('--write')) {
  Object.assign(file, { predicted, cases, steps });
  writeFileSync(new URL(OUT, FINDINGS), `${JSON.stringify(file, null, 1)}\n`);
  console.log(`wrote ${OUT}: ${Object.keys(predicted).length} picks, ${steps.length} steps`);
} else {
  if (j(file.predicted) !== j(predicted) || j(file.steps) !== j(steps) || j(file.cases) !== j(cases)) { console.log(`DIFF the stored predictions, steps or cases are not the ones the rules build (--write)`); process.exitCode = 1; }
  console.log(`Stored predictions: ${Object.keys(file.predicted).length} picks checked`);
}
