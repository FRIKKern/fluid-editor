// U10, predictions only: the paragraph spans of the heading-and-two-paragraphs lists (h1p2, h1p2b1) at layouts 2 and 3,
// fitted to the words, against ours' set places. Nothing here is ours' rule until a fresh read confirms it.
//
// Rule S, "a paragraph spans what its words need": at layouts 2 and 3 each paragraph Text spans rule E's fit
// (CAP-U10ENDSPREDICT.json), the fewest rows n with 41.09 x n - 11 >= its height + 33.5, whatever the pick before; its
// height is 22.4 x its lines, the lines a greedy word wrap gives at floor(7.8 x columns) characters a line (layout 2's
// column is 8 wide, layout 3's 7). 7.8 is the middle of what the seen line counts allow, 7.0 to 8.6 (CAP-U10WORDS.json:
// W2 and W4 at 8, 10 and 14 columns; the long second paragraph of CAP-U10BTN-WLA.json at 7 and 8). The rest is as read:
//   layout 2: heading 1/3/(1 + h)/13, h 1 after layout 0, 3 after 3 and 4, else 2; first paragraph from row 1 at 15/23,
//             the second right under it; the button 3 rows, one row under the second after 0, 3 and 4, else right under.
//   layout 3: heading 1/3/(1 + h)/10, h 2 after layout 0, else 4; first paragraph from row 1 at 11/18, second at 19/26;
//             the button 3 rows under the first, right under after 0, else one row lower.
//   rows: the lowest end line less 1.
// Rival, ours (app/src/section-layouts-data.js h1p2 and h1p2b1, with their steps): the same, every paragraph 3 rows.
//
// Usage: node scripts/cases/text/u10-para-spans-fit.mjs           checks rule S and ours against every seen layout 2 and 3
//                                                                 read, and the stored predictions against rule S
//        node scripts/cases/text/u10-para-spans-fit.mjs --write   also writes parity/findings/CAP-U10PARASPANS-PREDICTED.json
import { readFileSync, writeFileSync } from 'node:fs';

const FINDINGS = new URL('../../../parity/findings/', import.meta.url);
const PITCH = 41.09, GAP = 11, PAD = 33.5, LINE = 22.4, K = 7.8, K_RANGE = [7.0, 7.4, 7.8, 8.2, 8.6];
const H = '<h2>Heading words for a probe</h2>', P = 'Paragraph words for a probe', P2 = 'Second paragraph words';
const PL = 'Second paragraph words that run on for a good while, longer than the first one, so that in a narrow column this paragraph takes several lines';

export function lines(text, cols, k = K) {
  const cap = Math.floor(k * cols);
  let n = 1, w = 0;
  for (const x of text.split(/\s+/).filter(Boolean)) {
    if (w === 0) w = x.length;
    else if (w + 1 + x.length <= cap) w += 1 + x.length;
    else { n++; w = x.length; }
  }
  return n;
}
export const span = (text, cols, k = K) => Math.max(1, Math.ceil((LINE * lines(text, cols, k) + PAD + GAP) / PITCH));
const rule = (text, cols) => span(text, cols), ours = () => 3;

const HEAD2 = { 0: 1, 1: 2, 3: 3, 4: 3, 5: 2, 6: 2, 7: 2 }, GAP2 = { 0: 1, 3: 1, 4: 1 };
// Every block's desktop area (sorted) and the section rows at a pick of layout 2 or 3, after the pick `after`.
export function places(layout, after, p0, p1, button, sp) {
  const out = [];
  if (layout === 2) {
    const s0 = sp(p0, 8), s1 = sp(p1, 8);
    out.push(`1/3/${1 + (HEAD2[after] ?? 2)}/13`, `1/15/${1 + s0}/23`, `${1 + s0}/15/${1 + s0 + s1}/23`);
    if (button) { const st = 1 + s0 + s1 + (GAP2[after] ?? 0); out.push(`${st}/15/${st + 3}/23`); }
  } else {
    const s0 = sp(p0, 7), s1 = sp(p1, 7);
    out.push(`1/3/${after === 0 ? 3 : 5}/10`, `1/11/${1 + s0}/18`, `1/19/${1 + s1}/26`);
    if (button) { const st = 1 + s0 + (after === 0 ? 0 : 1); out.push(`${st}/11/${st + 3}/18`); }
  }
  return { areas: out.sort(), rows: Math.max(...out.map((a) => +a.split('/')[2])) - 1 };
}

// The seen walks (scripts/marks-check.mjs, "seven walks"): W2 h1p2b1, W3 h1p2, WL a long second paragraph, WB the button first.
const SEEN = { 'WALK-W2': [P, P2, true], 'WALK-W3': [P, P2, false], 'BTN-WL': [P, PL, true], 'BTN-WB': [P, P2, true] };
const j = (x) => JSON.stringify(x);

function check() {
  const out = [];
  for (const [f, [p0, p1, button]] of Object.entries(SEEN)) for (const run of ['A', 'B']) {
    const { reads } = JSON.parse(readFileSync(new URL(`CAP-U10${f}${run}.json`, FINDINGS), 'utf8'));
    let prev = null;
    for (const [label, r] of Object.entries(reads)) {
      if (!/ layout \d$/.test(label)) continue;
      const pick = +label.split(' ').pop();
      if ((pick === 2 || pick === 3) && prev !== null) {
        const want = j({ areas: r.areas.map((a) => a[0]).sort(), rows: r.look.rows });
        out.push({ name: `${f}${run} ${label} after ${prev}`, want, got: j(places(pick, prev, p0, p1, button, rule)), ours: j(places(pick, prev, p0, p1, button, ours)) });
      }
      prev = pick;
    }
  }
  return out;
}

// Unseen paragraph lengths, each stable in span over the whole K_RANGE at 7 and at 8 columns.
const T2 = 'Paragraph words that run on for a good while in a narrow column, then on past the end of the line';
const T4 = `${T2} and over the next one, with more plain words to fill it, and then on again over a further line, so the block has to grow`;
const T6 = `${T4} to hold them all, one more stretch of plain words, and a last few words to end on, and then still more words after`;
export const CASES = {
  C2: { mix: 'h1p2b1', texts: [P, T2], button: true, why: 'a second paragraph of 2 lines at 7 and 8 columns (the seen long one has 3)' },
  C4: { mix: 'h1p2b1', texts: [P, T4], button: true, why: 'a second paragraph of 4 lines at 8 columns, 4 or 5 at 7' },
  C6: { mix: 'h1p2b1', texts: [P, T6], button: true, why: 'a second paragraph of 6 or 7 lines' },
  F4: { mix: 'h1p2b1', texts: [T4, P2], button: true, why: 'the first paragraph long: the second and the button move down at 2, the button at 3' },
  N6: { mix: 'h1p2', texts: [P, T6], button: false, why: 'no button: the rows follow the long paragraph, and 3 after 0 no longer drops 2' },
};
const PICKS = [0, 2, 0, 3, 1, 2, 1, 3];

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
      predicted[label] = {
        mix: c.mix, after,
        lines: [lines(p0, cols), lines(p1, cols)], spans: [rule(p0, cols), rule(p1, cols)],
        S: places(pick, after, p0, p1, c.button, rule), ours: places(pick, after, p0, p1, c.button, ours),
      };
    });
  }
  return { steps, predicted, cases };
}

const rows = check(), miss = rows.filter((r) => r.want !== r.got), oursHit = rows.filter((r) => r.want === r.ours).length;
for (const r of miss) console.log(`DIFF ${r.name}: oracle ${r.want}, rule S ${r.got}`);
console.log(`Rule S: ${rows.length - miss.length} of ${rows.length} seen layout 2 and 3 reads (every area and the rows); ours ${oursHit}`);
// 120 seen picks (4 walks, A and B, 15 picks of 2 or 3 each); ours misses every one on the paragraph spans.
if (rows.length !== 120 || miss.length || oursHit !== 0) process.exitCode = 1;
// Each case's spans hold over the whole fitted range of characters a column, so the prediction does not hang on 7.8.
for (const [name, c] of Object.entries(CASES)) for (const t of c.texts) for (const cols of [7, 8]) {
  const s = new Set(K_RANGE.map((k) => span(t, cols, k)));
  if (s.size !== 1) { console.log(`DIFF ${name}: "${t.slice(0, 24)}…" at ${cols} columns spans ${[...s].join(' or ')} over ${K_RANGE.join(', ')}`); process.exitCode = 1; }
}

const { steps, predicted, cases } = predictions();
if (process.argv.includes('--write')) {
  const file = JSON.parse(readFileSync(new URL('CAP-U10PARASPANS-PREDICTED.json', FINDINGS), 'utf8'));
  Object.assign(file, { predicted, cases, steps });
  writeFileSync(new URL('CAP-U10PARASPANS-PREDICTED.json', FINDINGS), `${JSON.stringify(file, null, 1)}\n`);
  console.log(`wrote CAP-U10PARASPANS-PREDICTED.json: ${Object.keys(predicted).length} picks, ${steps.length} steps`);
} else {
  const stored = JSON.parse(readFileSync(new URL('CAP-U10PARASPANS-PREDICTED.json', FINDINGS), 'utf8'));
  for (const k of new Set([...Object.keys(predicted), ...Object.keys(stored.predicted)])) {
    if (j(stored.predicted[k]?.S) !== j(predicted[k]?.S) || j(stored.predicted[k]?.ours) !== j(predicted[k]?.ours)) { console.log(`DIFF stored prediction ${k}`); process.exitCode = 1; }
  }
  if (j(stored.steps) !== j(steps) || j(stored.cases) !== j(cases)) { console.log('DIFF the stored steps or cases are not the ones rule S builds (--write)'); process.exitCode = 1; }
  console.log(`Stored predictions: ${Object.keys(stored.predicted).length} picks checked against rule S`);
}
