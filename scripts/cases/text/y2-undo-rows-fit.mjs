// Y2, refit 2 (U2) on oracle-measured heights (CAP-Y2HEIGHTS.json): the rows a Text keeps after a Cmd+Z that changes its
// height, fitted on all five seen findings (CAP-Y2SCORE, CAP-Y2HEAD, CAP-Y2KEYS9, CAP-Y2UNDOROWS, CAP-Y2UNDOROWS2).
// Nothing here is ours' rule until the fresh read (CAP-Y2UNDOROWS3) confirms it.
//
// With pitch 41.1 (30.1 rows, 11 gap) and need(h) the rows a text of height h fills, ceil((h + gap) / pitch - 0.02):
//   typing:            rows = max(rows, need(h))                  a new Text starts at 2
//   Cmd+Shift+Z, Redo: rows = need(h)
//   any step that leaves the height as it was keeps the rows (S5: one line all through).
//   Cmd+Z, Undo, two rules, both evaluated on the oracle's measured heights (CAP-Y2HEIGHTS.json):
//   U2, refit 2 of rule U: starting from most = max(rows, need(h0)) (the larger of the block's current rows and the rows
//     the text before the Cmd+Z filled, so a prior 1-row shortage does not accumulate while spare rows stay), subtract the
//     rows the lost height h0 - h spans: next = max(1, most - ceil((lost + gap) / pitch - 0.02)); a wrapped line lost under
//     a row with the same paragraphs keeps at least min(most, need(h)). Zero fitted constants, unified with the Enter and
//     spare-row fall rule in app/src/editor.js.
//   U1, as built (#2005), kept as the rival: d = min(pitch, max(0, (c0 - c) * line_u1 - 1900) / 70),
//     rows = max(need(h - d), ceil(line_u1 / pitch)), with U1's fitted line heights (59.6 for H2, 39.75 for H3, etc.) on
//     measured h, plus the lost < pitch same-paragraph guard.
// Every style's line height and line counts are measured directly on the oracle at 1600x945 (CAP-Y2HEIGHTS.json).
//
// Usage: node scripts/cases/text/y2-undo-rows-fit.mjs           checks U2 (and scores U1) against every seen row of the five findings
//        node scripts/cases/text/y2-undo-rows-fit.mjs --write   also writes parity/findings/CAP-Y2UNDOROWS3-PREDICTED.json
import { readFileSync, writeFileSync } from 'node:fs';

const FINDINGS = new URL('../../../parity/findings/', import.meta.url);
const PITCH = 41.1, GAP = 11, SLACK = 0.02, CUT = 1900, PER = 70;
const B1 = ' longer line of words that runs on past the end of the block';
const B2 = ' and then on and on over a second line and more words to fill it';
const B3 = ' and then again on and on over a third line and more words to fill';
const T63 = `abc${B1}`, T127 = `${T63}${B2}`, T193 = `${T127}${B3}`;
// Unseen Heading 2 lengths, each a mid-line prefix of T193 (well away from any wrap boundary at 459.3 px).
const T24 = T193.slice(0, 24);   // 2 lines: "abc longer line of words"
const T53 = T193.slice(0, 53);   // 4 lines: "abc longer line of words that runs on past the end of"
const T96 = T193.slice(0, 96);   // 7 lines: "... and then on and on over a second"
const T136 = T193.slice(0, 136); // 10 lines: "... fill it and then"
const T170 = T193.slice(0, 170); // 12 lines: "... over a third line"

// Measured line heights and line counts at 1600x945 (CAP-Y2HEIGHTS.json: w=459.3 px).
const STYLES = {
  H1: { tag: 'h1', menu: 'Heading 1', line: 75.97, u1Line: 75.9, lines: { abc: 1, [T63]: 5, [T127]: 10, [T193]: 16 } },
  H2: { tag: 'h2', menu: 'Heading 2', line: 67.86, u1Line: 59.6, lines: { abc: 1, 'abc longer line o': 2, [T24]: 2, [T53]: 4, [T63]: 5, [T96]: 7, [T127]: 9, [T136]: 10, [T170]: 12, [T193]: 14 } },
  H3: { tag: 'h3', menu: 'Heading 3', line: 50.34, u1Line: 39.75, lines: { abc: 1, [T63]: 4, [T127]: 7, [T193]: 10 } },
  H4: { tag: 'h4', line: 33.1, u1Line: 34.5, lines: { abc: 1, [T63]: 2, [T127]: 4, [T193]: 6 } },
  P1: { tag: 'p', cls: 'sqsrte-large', line: 34.15, u1Line: 34.5, lines: { abc: 1, [T63]: 2, [T127]: 4, [T193]: 6 } },
  P3: { tag: 'p', cls: 'sqsrte-small', line: 19.72, u1Line: 18, lines: { abc: 1, [T63]: 1, [T127]: 2, [T193]: 3 } },
  P: { tag: 'p', line: 22.4, u1Line: 22, margin: 16, lines: { '': 1, ab: 1, abc: 1, abcd: 1, abcde: 1, abcdef: 1, 'go on': 1, [B1]: 2, [T63]: 2, [T127]: 3, [T193]: 4,
    'go on a b c d e f g h i j k l m n o p q r s t u v w x y z a b c d e f g': 2,
    'go on a b c d e f g h i j k l m n o p q r s t u v w x y z a b c d e f g h i j k l m n o p q r s t u v w x y z a b c d e f g h i j k l m n': 3,
    'go on a b c d e f g h i j k l m n o p q r s t u v w x y z a b c d e f g h i j k l m n o p q r s t u v w x y z a b c d e f g h i j k l m n o p q r s t u v w x y z': 3 } },
};

const need = (h) => Math.max(1, Math.ceil((h + GAP) / PITCH - SLACK));
const paras = (html) => [...html.matchAll(/<(p|h\d)[^>]*>(.*?)<\/\1>/g)].map((m) => m[2].replace(/<[^>]+>/g, ''));
const styleOf = (html) => {
  const tag = html.match(/^<(\w+)/)[1], cls = (html.match(/^<\w+[^>]*class="([^"]+)"/) || [])[1] || '';
  return tag !== 'p' ? tag.toUpperCase() : cls.includes('large') ? 'P1' : cls.includes('small') ? 'P3' : 'P';
};
const height = (st, texts) => {
  const s = STYLES[st];
  return texts.reduce((a, t) => {
    if (!(t in s.lines)) throw new Error(`${st}: no line count for "${t}"`);
    return a + s.lines[t] * s.line;
  }, 0) + (texts.length - 1) * (s.margin || 0);
};
const chars = (texts) => texts.reduce((a, t) => a + t.length, 0) + texts.length - 1;

// One step of a rule: the rows after it, from the rows, height, characters and paragraph count before it.
export function step(rule, st, kind, h, rows, h0, c, c0, p = 1, p0 = 1) {
  if (kind === 'typed') return Math.max(rows ?? 2, need(h));
  if (h0 == null || h === h0) return rows;
  if (kind !== 'back') return need(h);
  const lost = h0 - h, same = p === p0;
  if (rule === 'U1') {
    const line = STYLES[st].u1Line;
    let next;
    if (same && rows <= need(h0)) {
      const d = Math.min(PITCH, Math.max(0, (c0 - c) * line - CUT) / PER);
      next = Math.max(need(h - d), Math.ceil(line / PITCH));
    } else next = Math.max(1, rows - Math.ceil((lost + GAP) / PITCH - SLACK));
    if (lost < PITCH && same) next = Math.max(next, Math.min(rows, need(h)));
    return next;
  }
  const most = Math.max(rows, need(h0));
  let next = Math.max(1, most - Math.ceil((lost + GAP) / PITCH - SLACK));
  if (lost < PITCH && same) next = Math.max(next, Math.min(most, need(h)));
  return next;
}
const kindOf = (k) => (k === 'typed' ? 'typed' : /z$|Undo$/.test(k) ? 'back' : 'again');
const rowsOf = (area) => Number(area.split('/')[2]) - 1;

// Every seen row across all five findings, chained on the rows the oracle read before it.
function check(rule) {
  const out = [];
  for (const [file, re] of [
    ['CAP-Y2SCORE', /^rows (S\d) (typed|\d+ (?:z|y|Undo|Redo))$/],
    ['CAP-Y2HEAD', /^([AB] rows S\d) (typed|\d+ (?:z|y))$/],
    ['CAP-Y2KEYS9', /^rows ((?:Paragraph|Heading) \d) (typed|\d+ (?:z|y))$/],
    ['CAP-Y2UNDOROWS', /^([AB] rows (?:H\d|Paragraph) w\w+) (typed|\d+ z)$/],
    ['CAP-Y2UNDOROWS2', /^([AB] rows (?:H\d|Paragraph) w\w+) (typed|\d+ (?:z|y))$/],
  ]) {
    const walks = {};
    for (const [label, v] of Object.entries(JSON.parse(readFileSync(new URL(`${file}.json`, FINDINGS))).reads)) {
      const m = label.match(re);
      if (m && v.html) (walks[m[1]] ??= []).push({ label, kind: m[2].replace(/^\d+ /, ''), v });
    }
    for (const reads of Object.values(walks)) {
      let rows = null, h0 = null, c0 = null, p0 = null;
      for (const { label, kind, v } of reads) {
        const st = styleOf(v.html), texts = paras(v.html), h = height(st, texts), c = chars(texts), p = texts.length, want = rowsOf(v.areas[0][0]);
        const got = step(rule, st, kindOf(kind), h, rows ?? (kind === 'typed' ? 2 : want), h0, c, c0, p, p0 ?? p);
        out.push({ name: `${file} ${label}`, back: kindOf(kind) === 'back', want, got });
        rows = want; h0 = h; c0 = c; p0 = p;
      }
    }
  }
  return out;
}

// Five unseen Heading 2 walks where U2 and U1 diverge in both directions:
//   h4a:  1 -> 4 -> 1 (tests whether H2 can drop to 1 row when need(4)-need(3)=1; U1 floors at 2)
//   h7a:  1 -> 4 -> 7 -> 4 -> 1 (7->4 short under U2, full under U1; chained 4->1)
//   h7b:  1 -> 5 -> 7 -> 5 -> 1 (7->5 small removal drops to 8 under U2, stays 9 under U1)
//   h10a: 1 -> 7 -> 10 -> 7 -> 1 (10->7 short under U2, full under U1; chained 7->1)
//   h12a: 1 -> 2 -> 5 -> 12 -> 5 -> 2 -> 1 (non-monotonic reversal: 12->5 stays full 9 under U2 vs 8 under U1, then 5->2 drops to 3 under U2 vs 4 under U1)
const PLAN = [
  ['h4a', [T53], 1],
  ['h7a', [T53, T96], 2],
  ['h7b', [T63, T96], 1],
  ['h10a', [T96, T136], 1],
  ['h12a', [T24, T63, T170], 1],
];
const html = (st, t) => { const s = STYLES[st]; return `<${s.tag} style="white-space:pre-wrap;" data-rte-preserve-empty="true">${t}</${s.tag}>`; };
const READ = { html: [0, 'new'], areas: 0, has: ['Bold', 'Write'] };
function predictions() {
  const steps = [], predicted = {}, cases = {};
  const st = 'H2', s = STYLES[st];
  for (const run of ['A', 'B']) for (const [w, states, redos] of PLAN) {
    const name = `H2 ${w}`, all = ['abc', ...states];
    steps.push(['enter'], ['blank'], ['press', 'Escape'], ['add', 0, 'Text'], ['press', 'Escape'], ['pick', 0, 'new'], ['click', 'Write'], ['keys', 'abc'], ['pause', 300]);
    steps.push(['click', 'Text Style'], ['click', s.menu], ['pause', 1300]);
    for (let i = 1; i < all.length; i++) steps.push(['keysFast', all[i].slice(all[i - 1].length)], ['pause', 1300]);
    const state = { U2: { rows: 2, h0: null, c0: null }, U1: { rows: 2, h0: null, c0: null } };
    const at = (kind, t, label) => {
      const key = label;
      steps.push(['read', `${run} ${label}`, READ]);
      predicted[key] = {};
      for (const rule of ['U2', 'U1']) {
        const r = state[rule], h = height(st, [t]), c = chars([t]);
        r.rows = step(rule, st, kind, h, r.rows, r.h0, c, r.c0); r.h0 = h; r.c0 = c;
        predicted[key][rule] = { area: `1/2/${r.rows + 1}/10`, html: html(st, t) };
      }
      (cases[key] ??= []).push(`${run} ${label}`);
    };
    at('typed', all.at(-1), `rows ${name} typed`);
    let n = 0, i = all.length - 1;
    for (; i > 0; i--) { steps.push(['press', 'Meta+z'], ['pause', 300]); at('back', all[i - 1], `rows ${name} ${++n} z`); }
    for (let k = 0; k < redos; k++) {
      i = Math.min(i + 1, all.length - 1);
      steps.push(['press', 'Meta+Shift+z'], ['pause', 300]); at('again', all[i], `rows ${name} ${++n} y`);
    }
    steps.push(['press', 'Escape'], ['pause', 200], ['press', 'Escape'], ['pause', 300], ['exit']);
  }
  return { steps, predicted, cases };
}

const rows = check('U2'), backs = rows.filter((r) => r.back), miss = rows.filter((r) => r.want !== r.got);
for (const r of miss) console.log(`DIFF ${r.name}: oracle ${r.want} rows, U2 ${r.got}`);
console.log(`U2: ${backs.filter((r) => r.want === r.got).length} of ${backs.length} seen undo rows, ${rows.length - miss.length} of ${rows.length} seen rows in all`);
const rival = check('U1'), rivalMiss = rival.filter((r) => r.want !== r.got);
console.log(`U1 as built (rival): ${rival.length - rivalMiss.length} of ${rival.length} seen rows`);
for (const r of rivalMiss) console.log(`  U1 miss ${r.name}: oracle ${r.want} rows, U1 ${r.got}`);
if (!backs.length || miss.length) process.exitCode = 1;

if (process.argv.includes('--write')) {
  const { steps, predicted, cases } = predictions();
  const differ = Object.keys(predicted).filter((k) => predicted[k].U2.area !== predicted[k].U1.area);
  const file = {
    item: 'CAP-Y2UNDOROWS3-PREDICTED',
    question: 'Y2: refit 2 of rule U on measured heights (CAP-Y2HEIGHTS.json), rival U1 as built (#2005), on 5 unseen Heading 2 walks (4, 7, 10 and 12 lines), Cmd+Z back to each step and Cmd+Shift+Z forward, read twice (runs A and B) on Gestures Probe, nothing saved.',
    rule: `Two rules, both evaluated on oracle-measured heights (CAP-Y2HEIGHTS.json: H1 75.97, H2 67.86, H3 50.34, H4 33.1, P1 34.15, P 22.4, P3 19.72 px at 1600x945). U2, refit 2 of rule U (scripts/cases/text/y2-undo-rows-fit.mjs): a Cmd+Z that shortens the text takes most = max(rows, need(h0)) and subtracts the rows the lost height spans, next = max(1, most - ceil((h0 - h + 11) / 41.1 - 0.02)), with the wrapped-line guard for lost < 41.1 on unchanged paragraphs (min(most, need(h))); zero fitted constants, unified with the Enter and spare-row rule. It holds all ${rows.length} seen rows (${backs.length} undo rows) of CAP-Y2SCORE, CAP-Y2HEAD, CAP-Y2KEYS9, CAP-Y2UNDOROWS and CAP-Y2UNDOROWS2. Rival U1, as built in #2005: d = min(41.1, max(0, removed chars * line_u1 - 1900) / 70), rows = max(need(h - d), ceil(line_u1 / 41.1)); ${rival.length - rivalMiss.length} of ${rival.length} seen on measured heights. Both: typing grows to need(h), Cmd+Shift+Z takes need(h), unchanged height keeps rows. U2 and U1 differ in ${differ.length} of ${Object.keys(predicted).length} cases: ${differ.join(', ')}.`,
    predicted,
    cases,
    steps,
  };
  writeFileSync(new URL('CAP-Y2UNDOROWS3-PREDICTED.json', FINDINGS), `${JSON.stringify(file, null, 1)}\n`);
  console.log(`wrote CAP-Y2UNDOROWS3-PREDICTED.json: ${Object.keys(predicted).length} cases, ${steps.length} steps, U2 and U1 differ in ${differ.length}`);
}
