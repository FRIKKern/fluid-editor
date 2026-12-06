// Y2, predictions only: the rows a Text keeps after a Cmd+Z that changes its height, fitted on the seen reads
// (CAP-Y2SCORE, CAP-Y2HEAD, CAP-Y2KEYS9, CAP-Y2UNDOROWS). Nothing here is ours' rule until a fresh read confirms it.
//
// With pitch 41.1 (30.1 rows, 11 gap) and need(h) the rows a text of height h fills, ceil((h + gap) / pitch - 0.02):
//   typing:            rows = max(rows, need(h))                  a new Text starts at 2
//   Cmd+Shift+Z, Redo: rows = need(h)
//   any step that leaves the height as it was keeps the rows (S5: one line all through).
//   Cmd+Z, Undo, two rules:
//   U1, refit 1 of U, the last (the rule freezes after it): the text is measured d short, d growing with what the Cmd+Z
//     takes away, removed characters times the style's line height: d = min(pitch, max(0, chars * line - 1900) / 70),
//     rows = max(need(h - d), ceil(line / pitch)), so a short Cmd+Z measures true, a long one at most one row short, and
//     the block never goes below the rows one line of the style spans (2 for Heading 1 and 2, 1 for the rest).
//     1900 and 70 sit inside the range every seen row allows (1/70 in 0.0137 to 0.0151 at 1900).
//   U, as merged (#1911), kept as the rival: rows = max(min(need(h), 2), need(h - line / 2)), with its own Paragraph line
//     counts (127 and 193 at 4 and 5 lines). It held 30 of 36 fresh in CAP-Y2UNDOROWS.
// h is the lines times the style's line height, plus a paragraph margin between paragraphs. Heading 1's line, 75.9, is
// measured: CAP-Y2BARROWS' stretched rows give 76, 379.6 and 759.4 for 1, 5 and 10 lines. The other line heights and
// line counts are fitted to the seen rows (a range each; the middle is taken).
//
// Usage: node scripts/cases/text/y2-undo-rows-fit.mjs           checks U1 (and scores U) against every seen row of the four findings
//        node scripts/cases/text/y2-undo-rows-fit.mjs --write   also writes parity/findings/CAP-Y2UNDOROWS2-PREDICTED.json
import { readFileSync, writeFileSync } from 'node:fs';

const FINDINGS = new URL('../../../parity/findings/', import.meta.url);
const PITCH = 41.1, GAP = 11, SLACK = 0.02, SHORT = 0.5, CUT = 1900, PER = 70;
const B1 = ' longer line of words that runs on past the end of the block';
const B2 = ' and then on and on over a second line and more words to fill it';
const B3 = ' and then again on and on over a third line and more words to fill';
const T63 = `abc${B1}`, T127 = `${T63}${B2}`, T193 = `${T127}${B3}`;
// Each style's line height, margin between paragraphs and line count per text. Fitted ranges in the comments.
const STYLES = {
  H1: { tag: 'h1', menu: 'Heading 1', line: 75.9, lines: { abc: 1, [T63]: 5, [T127]: 10, [T193]: 16 } }, // measured
  H2: { tag: 'h2', menu: 'Heading 2', line: 59.6, lines: { abc: 1, 'abc longer line o': 2, [T63]: 6, [T127]: 10, [T193]: 16 } }, // 59.5 to 59.75
  H3: { tag: 'h3', menu: 'Heading 3', line: 39.75, lines: { abc: 1, [T63]: 5, [T127]: 9, [T193]: 13 } }, // 39.25 to 40.25
  H4: { tag: 'h4', line: 34.5, lines: { abc: 1, [T63]: 2, [T127]: 4, [T193]: 6 } }, // 32.75 to 36
  P1: { tag: 'p', cls: 'sqsrte-large', line: 34.5, lines: { abc: 1, [T63]: 2, [T127]: 4, [T193]: 6 } }, // 32.75 to 36
  P3: { tag: 'p', cls: 'sqsrte-small', line: 18, lines: { abc: 1, [T63]: 1, [T127]: 2, [T193]: 3 } },
  // Paragraph (Paragraph 2): 20.5 to 24, margin 16 (1rem). Its 127 and 193 are 3 and 4 lines: its 63 takes 2 lines and its
  // 161-character text 3, so a line holds 54 to 62 characters (rule U took 4 and 5, PU below).
  P: { tag: 'p', line: 22, margin: 16, lines: { '': 1, ab: 1, abc: 1, abcd: 1, abcde: 1, abcdef: 1, 'go on': 1, [B1]: 2, [T63]: 2, [T127]: 3, [T193]: 4,
    'go on a b c d e f g h i j k l m n o p q r s t u v w x y z a b c d e f g': 2,
    'go on a b c d e f g h i j k l m n o p q r s t u v w x y z a b c d e f g h i j k l m n o p q r s t u v w x y z a b c d e f g h i j k l m n': 3,
    'go on a b c d e f g h i j k l m n o p q r s t u v w x y z a b c d e f g h i j k l m n o p q r s t u v w x y z a b c d e f g h i j k l m n o p q r s t u v w x y z': 3 } },
};
// Rule U's Paragraph, 127 and 193 at 4 and 5 lines.
const PU = { ...STYLES.P, lines: { ...STYLES.P.lines, [T127]: 4, [T193]: 5 } };
const styleFor = (rule, st) => (rule === 'U' && st === 'P' ? PU : STYLES[st]);

const need = (h) => Math.max(1, Math.ceil((h + GAP) / PITCH - SLACK));
const paras = (html) => [...html.matchAll(/<(p|h\d)[^>]*>(.*?)<\/\1>/g)].map((m) => m[2].replace(/<[^>]+>/g, ''));
const styleOf = (html) => {
  const tag = html.match(/^<(\w+)/)[1], cls = (html.match(/^<\w+[^>]*class="([^"]+)"/) || [])[1] || '';
  return tag !== 'p' ? tag.toUpperCase() : cls.includes('large') ? 'P1' : cls.includes('small') ? 'P3' : 'P';
};
const height = (st, texts, rule = 'U1') => {
  const s = styleFor(rule, st);
  return texts.reduce((a, t) => {
    if (!(t in s.lines)) throw new Error(`${st}: no line count for "${t}"`);
    return a + s.lines[t] * s.line;
  }, 0) + (texts.length - 1) * (s.margin || 0);
};
const chars = (texts) => texts.reduce((a, t) => a + t.length, 0) + texts.length - 1;
// One step of a rule: the rows after it, from the rows, height and characters before it.
export function step(rule, st, kind, h, rows, h0, c, c0) {
  const line = styleFor(rule, st).line;
  if (kind === 'typed') return Math.max(rows ?? 2, need(h));
  if (h === h0) return rows;
  if (kind !== 'back') return need(h);
  if (rule === 'U') return Math.max(Math.min(need(h), 2), need(h - line * SHORT));
  const d = Math.min(PITCH, Math.max(0, (c0 - c) * line - CUT) / PER);
  return Math.max(need(h - d), Math.ceil(line / PITCH));
}
const kindOf = (k) => (k === 'typed' ? 'typed' : /z$|Undo$/.test(k) ? 'back' : 'again');
const rowsOf = (area) => Number(area.split('/')[2]) - 1;

// Every seen row, chained on the rows the oracle read before it.
function check(rule) {
  const out = [];
  for (const [file, re] of [['CAP-Y2SCORE', /^rows (S\d) (typed|\d+ (?:z|y|Undo|Redo))$/], ['CAP-Y2HEAD', /^([AB] rows S\d) (typed|\d+ (?:z|y))$/],
    ['CAP-Y2KEYS9', /^rows ((?:Paragraph|Heading) \d) (typed|\d+ (?:z|y))$/], ['CAP-Y2UNDOROWS', /^([AB] rows (?:H\d|Paragraph) w\w+) (typed|\d+ z)$/]]) {
    const walks = {};
    for (const [label, v] of Object.entries(JSON.parse(readFileSync(new URL(`${file}.json`, FINDINGS))).reads)) {
      const m = label.match(re);
      if (m && v.html) (walks[m[1]] ??= []).push({ label, kind: m[2].replace(/^\d+ /, ''), v });
    }
    for (const reads of Object.values(walks)) {
      let rows = null, h0 = null, c0 = null;
      for (const { label, kind, v } of reads) {
        const st = styleOf(v.html), texts = paras(v.html), h = height(st, texts, rule), c = chars(texts), want = rowsOf(v.areas[0][0]);
        const got = step(rule, st, kindOf(kind), h, rows ?? (kind === 'typed' ? 2 : want), h0, c, c0);
        out.push({ name: `${file} ${label}`, back: kindOf(kind) === 'back', want, got });
        rows = want; h0 = h; c0 = c;
      }
    }
  }
  return out;
}

// The unseen walks: each style typed in 2 or 3 bursts (abc first, then the style, then 127 in one burst or 63 and 127),
// Cmd+Z back to each step, then Cmd+Shift+Z twice. No walk ending at 127 was read before, and no redo after a walk.
const PLAN = ['H1', 'H2', 'H3', 'P'].map((st) => [st, [['w2c', [T127]], ['w3c', [T63, T127]]]]);
const html = (st, t) => { const s = STYLES[st]; return `<${s.tag} style="white-space:pre-wrap;" data-rte-preserve-empty="true">${t}</${s.tag}>`; };
const READ = { html: [0, 'new'], areas: 0, has: ['Bold', 'Write'] };
function predictions() {
  const steps = [], predicted = {}, cases = {};
  for (const run of ['A', 'B']) for (const [st, walks] of PLAN) for (const [w, states] of walks) {
    const s = STYLES[st], name = `${st === 'P' ? 'Paragraph' : st} ${w}`, all = ['abc', ...states];
    steps.push(['enter'], ['blank'], ['press', 'Escape'], ['add', 0, 'Text'], ['press', 'Escape'], ['pick', 0, 'new'], ['click', 'Write'], ['keys', 'abc'], ['pause', 300]);
    if (s.menu) steps.push(['click', 'Text Style'], ['click', s.menu]);
    steps.push(['pause', 1300]);
    for (let i = 1; i < all.length; i++) steps.push(['keysFast', all[i].slice(all[i - 1].length)], ['pause', 1300]);
    const state = { U1: { rows: 2, h0: null, c0: null }, U: { rows: 2, h0: null, c0: null } };
    const at = (kind, t, label) => {
      const key = label;
      steps.push(['read', `${run} ${label}`, READ]);
      predicted[key] = {};
      for (const rule of ['U1', 'U']) {
        const r = state[rule], h = height(st, [t], rule), c = chars([t]);
        r.rows = step(rule, st, kind, h, r.rows, r.h0, c, r.c0); r.h0 = h; r.c0 = c;
        predicted[key][rule] = { area: `1/2/${r.rows + 1}/10`, html: html(st, t) };
      }
      (cases[key] ??= []).push(`${run} ${label}`);
    };
    at('typed', all.at(-1), `rows ${name} typed`);
    let n = 0, i = all.length - 1;
    for (; i > 0; i--) { steps.push(['press', 'Meta+z'], ['pause', 300]); at('back', all[i - 1], `rows ${name} ${++n} z`); }
    for (let k = 0; k < 2; k++) {
      i = Math.min(i + 1, all.length - 1);
      steps.push(['press', 'Meta+Shift+z'], ['pause', 300]); at('again', all[i], `rows ${name} ${++n} y`);
    }
    steps.push(['press', 'Escape'], ['pause', 200], ['press', 'Escape'], ['pause', 300], ['exit']);
  }
  return { steps, predicted, cases };
}

const rows = check('U1'), backs = rows.filter((r) => r.back), miss = rows.filter((r) => r.want !== r.got);
for (const r of miss) console.log(`DIFF ${r.name}: oracle ${r.want} rows, U1 ${r.got}`);
console.log(`U1: ${backs.filter((r) => r.want === r.got).length} of ${backs.length} seen undo rows, ${rows.length - miss.length} of ${rows.length} seen rows in all`);
const rival = check('U'), rivalMiss = rival.filter((r) => r.want !== r.got);
console.log(`U as merged (rival): ${rival.length - rivalMiss.length} of ${rival.length} seen rows`);
if (!backs.length || miss.length) process.exitCode = 1;

if (process.argv.includes('--write')) {
  const { steps, predicted, cases } = predictions();
  const differ = Object.keys(predicted).filter((k) => predicted[k].U1.area !== predicted[k].U.area);
  const file = {
    item: 'CAP-Y2UNDOROWS2-PREDICTED',
    question: 'Y2: the rows a Text keeps after a Cmd+Z and a Cmd+Shift+Z, on walks not read before: Heading 1, Heading 2, Heading 3 and Paragraph, typed in 2 bursts (abc, then the rest to 127 characters) or 3 (abc, 63, 127), Cmd+Z back to each step, then Cmd+Shift+Z twice, read twice (runs A and B) on Gestures Probe, nothing saved.',
    rule: `Two rules, both fitted only on seen reads (scripts/cases/text/y2-undo-rows-fit.mjs). U1, refit 1 of rule U and the last: a Cmd+Z that changes the height measures the text d short, d = min(41.1, max(0, removed characters * line - 1900) / 70), and never goes below the rows one line of the style spans, ceil(line / 41.1); it holds all ${rows.length} seen rows of CAP-Y2SCORE, CAP-Y2HEAD, CAP-Y2KEYS9 and CAP-Y2UNDOROWS, the 6 CAP-Y2UNDOROWS misses of U among them. Its Paragraph takes 127 and 193 characters at 3 and 4 lines. Rival U, as merged in #1911: need(h - line/2), a text needing 1 or 2 rows keeps them, Paragraph 127 and 193 at 4 and 5 lines; ${rival.length - rivalMiss.length} of ${rival.length} seen. Both: typing grows to need(h), Cmd+Shift+Z takes need(h) (the redo was never read after a walk: predicted), a step that leaves the height as it was keeps the rows; need(h) = ceil((h + 11) / 41.1 - 0.02). Line heights: Heading 1 75.9 (measured, CAP-Y2BARROWS), Heading 2 59.6, Heading 3 39.75, Paragraph 22 (fitted). U1 and U differ in ${differ.length} of ${Object.keys(predicted).length} cases: ${differ.join(', ')}.`,
    predicted,
    cases,
    steps,
  };
  writeFileSync(new URL('CAP-Y2UNDOROWS2-PREDICTED.json', FINDINGS), `${JSON.stringify(file, null, 1)}\n`);
  console.log(`wrote CAP-Y2UNDOROWS2-PREDICTED.json: ${Object.keys(predicted).length} cases, ${steps.length} steps, U1 and U differ in ${differ.length}`);
}
