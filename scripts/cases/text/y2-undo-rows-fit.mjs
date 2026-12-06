// Y2, predictions only: one candidate rule for the rows a Text keeps after a Cmd+Z that changes its height, fitted on the
// seen reads (CAP-Y2SCORE, CAP-Y2HEAD, CAP-Y2KEYS9). Nothing here is ours' rule until a fresh read confirms it.
//
// Rule U, "a Cmd+Z measures the text half a line short": with pitch 41.1 (30.1 rows, 11 gap) and need(h) the rows a text of
// height h fills, ceil((h + gap) / pitch - 0.02),
//   typing:            rows = max(rows, need(h))                  a new Text starts at 2
//   Cmd+Z, Undo:       rows = max(min(need(h), 2), need(h - line / 2))   a short text keeps the 1 or 2 rows it needs
//   Cmd+Shift+Z, Redo: rows = need(h)
//   any step that leaves the height as it was keeps the rows (S5: one line all through).
// h is the lines times the style's line height, plus a paragraph margin between paragraphs. Heading 1's line, 75.9, is
// measured: CAP-Y2BARROWS' stretched rows give 76, 379.6 and 759.4 for 1, 5 and 10 lines. The other line heights and
// line counts are fitted to the seen rows (a range each; the middle is taken).
//
// Usage: node scripts/cases/text/y2-undo-rows-fit.mjs           checks rule U against every seen row of the three findings
//        node scripts/cases/text/y2-undo-rows-fit.mjs --write   also writes parity/findings/CAP-Y2UNDOROWS-PREDICTED.json
import { readFileSync, writeFileSync } from 'node:fs';

const FINDINGS = new URL('../../../parity/findings/', import.meta.url);
const PITCH = 41.1, GAP = 11, SLACK = 0.02, SHORT = 0.5;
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
  // Paragraph (Paragraph 2): 20.5 to 24, margin 16 (1rem). Its 127 and 193 were never read: 4 and 5 lines, about 40 to a
  // line as its 63 takes 2, are estimates, so the Paragraph walks also test them.
  P: { tag: 'p', line: 22, margin: 16, lines: { '': 1, ab: 1, abc: 1, abcd: 1, abcde: 1, abcdef: 1, 'go on': 1, [B1]: 2, [T63]: 2, [T127]: 4, [T193]: 5,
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
// One step of rule U: the rows after it, from the rows and height before it.
export function step(st, kind, h, rows, h0) {
  if (kind === 'typed') return Math.max(rows ?? 2, need(h));
  if (h === h0) return rows;
  if (kind === 'back') return Math.max(Math.min(need(h), 2), need(h - STYLES[st].line * SHORT));
  return need(h);
}
const kindOf = (k) => (k === 'typed' ? 'typed' : /z$|Undo$/.test(k) ? 'back' : 'again');
const rowsOf = (area) => Number(area.split('/')[2]) - 1;

// Every seen row, chained on the rows the oracle read before it.
function check() {
  const out = [];
  for (const [file, re] of [['CAP-Y2SCORE', /^rows (S\d) (typed|\d+ (?:z|y|Undo|Redo))$/], ['CAP-Y2HEAD', /^([AB] rows S\d) (typed|\d+ (?:z|y))$/],
    ['CAP-Y2KEYS9', /^rows ((?:Paragraph|Heading) \d) (typed|\d+ (?:z|y))$/]]) {
    const walks = {};
    for (const [label, v] of Object.entries(JSON.parse(readFileSync(new URL(`${file}.json`, FINDINGS))).reads)) {
      const m = label.match(re);
      if (m && v.html) (walks[m[1]] ??= []).push({ label, kind: m[2].replace(/^\d+ /, ''), v });
    }
    for (const reads of Object.values(walks)) {
      let rows = null, h0 = null;
      for (const { label, kind, v } of reads) {
        const st = styleOf(v.html), h = height(st, paras(v.html)), want = rowsOf(v.areas[0][0]);
        const got = step(st, kindOf(kind), h, rows ?? (kind === 'typed' ? 2 : want), h0);
        out.push({ name: `${file} ${label}`, back: kindOf(kind) === 'back', want, got });
        rows = want; h0 = h;
      }
    }
  }
  return out;
}

// The unseen walks: each style typed in 2, 3 or 4 bursts (abc first, then the style), Cmd+Z back to each step. The
// Paragraph's 4-burst walk is the only one of its texts read before only through the Undo button.
const WALKS = [['w2', [T193]], ['w3', [T63, T193]], ['w3b', [T127, T193]]];
const PLAN = [['H1', WALKS], ['H2', WALKS], ['H3', WALKS], ['P', [...WALKS, ['w4', [T63, T127, T193]]]]];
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
    let rows = 2, h0 = null;
    const at = (kind, t, label) => {
      const h = height(st, [t]);
      rows = step(st, kind, h, rows, h0); h0 = h;
      steps.push(['read', `${run} ${label}`, READ]);
      const key = label;
      predicted[key] = { U: { area: `1/2/${rows + 1}/10`, html: html(st, t) } };
      (cases[key] ??= []).push(`${run} ${label}`);
    };
    at('typed', all.at(-1), `rows ${name} typed`);
    for (let k = 1; k < all.length; k++) {
      steps.push(['press', 'Meta+z'], ['pause', 300]);
      at('back', all[all.length - 1 - k], `rows ${name} ${k} z`);
    }
    steps.push(['press', 'Escape'], ['pause', 200], ['press', 'Escape'], ['pause', 300], ['exit']);
  }
  return { steps, predicted, cases };
}

const rows = check(), backs = rows.filter((r) => r.back), miss = rows.filter((r) => r.want !== r.got);
for (const r of miss) console.log(`DIFF ${r.name}: oracle ${r.want} rows, rule U ${r.got}`);
console.log(`Rule U: ${backs.filter((r) => r.want === r.got).length} of ${backs.length} seen undo rows, ${rows.length - miss.length} of ${rows.length} seen rows in all`);
if (!backs.length || miss.length) process.exitCode = 1;

if (process.argv.includes('--write')) {
  const { steps, predicted, cases } = predictions();
  const file = {
    item: 'CAP-Y2UNDOROWS-PREDICTED',
    question: 'Y2: the rows a Text keeps after a Cmd+Z that shrinks it, on walks not read before: Heading 1, Heading 2, Heading 3 and Paragraph, typed in 2 or 3 bursts (abc, then the rest in one or two), Paragraph also in 4, Cmd+Z back to each step, read twice (runs A and B) on Gestures Probe.',
    rule: 'One rule, U, fitted on every seen row of CAP-Y2SCORE, CAP-Y2HEAD and CAP-Y2KEYS9 (scripts/cases/text/y2-undo-rows-fit.mjs): a Cmd+Z that changes the height takes the rows of the text measured half a line short, need(h - line/2), but a text needing 1 or 2 rows keeps them; typing grows to need(h), need(h) = ceil((h + 11) / 41.1 - 0.02). Line heights: Heading 1 75.9 (measured, CAP-Y2BARROWS), Heading 2 59.6, Heading 3 39.75, Paragraph 22 (fitted). Paragraph 127 and 193 are estimated 4 and 5 lines.',
    predicted,
    cases,
    steps,
  };
  writeFileSync(new URL('CAP-Y2UNDOROWS-PREDICTED.json', FINDINGS), `${JSON.stringify(file, null, 1)}\n`);
  console.log(`wrote CAP-Y2UNDOROWS-PREDICTED.json: ${Object.keys(predicted).length} cases, ${steps.length} steps`);
}
