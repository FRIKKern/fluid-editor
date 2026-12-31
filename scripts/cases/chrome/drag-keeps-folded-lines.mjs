// scripts/cases/chrome/drag-keeps-folded-lines.mjs: a marked part dragged with a fold in it takes its hidden lines along.
// The browser fills a drag with what the field shows, the fold's wide clear mark (U+3000) and none of the lines under it,
// so the hidden lines were gone and the mark landed in the text. A drag gives what cut and paste of the same part gives.
// A stand-in field, and editor.js's own listeners for a folded field, cut out by their first and last line. What the
// browser does is written here as Chrome was seen to do it: the drag filled, deleteByDrag, then insertFromDrop.
import { readFileSync } from 'node:fs';
import * as fold from '../../../app/src/code-fold.js';

const { FOLD_MARK, fullOf, foldRanges, toggleFold, unfoldAll } = fold;
const T = '# a\nb\nc\n# d\nen\nto\ntre';
const j = (v) => JSON.stringify(v);

export default ({ errors }) => {
  const say = (what) => errors.push(`drag keeps folded lines: ${what}`);
  const realNow = Date.now;
  let now = 1e6, rows = 0;
  Date.now = () => now;
  try {
    const src = readFileSync(new URL('../../../app/src/editor.js', import.meta.url), 'utf8');
    const from = src.indexOf('const lookField = '), loop = src.indexOf('for (const root of [blockPanel, codeModal, expandRoot()]) { // expandRoot', from), end = src.indexOf('\n}\n', loop);
    if (from < 0 || loop < 0 || end < 0) throw new Error('editor.js listens to a folded field somewhere else now');
    const heard = {}, other = { addEventListener: () => {} };
    const deps = { ...fold, blockPanel: { addEventListener: (type, h) => (heard[type] ??= []).push(h) }, codeModal: other, expandRoot: () => other, codeBefore: null, paintCode: () => {}, paintMdBar: () => {} };
    new Function(...Object.keys(deps), `"use strict";\n${src.slice(from, end + 2)}`)(...Object.values(deps));
    const fire = (type, f, more = {}) => { const e = { target: f, preventDefault() { this.stopped = true; }, stopPropagation() {}, ...more }; for (const h of heard[type] ?? []) h(e); return !e.stopped; };
    const data = (text) => ({ text, setData(type, t) { if (type === 'text/plain') this.text = t; } });

    const field = (text) => ({ value: text, defaultValue: text, selectionStart: text.length, selectionEnd: text.length, selectionDirection: 'none', scrollTop: 0, dataset: { content: 'markdown' },
      matches: (q) => q === '.bp-code.is-look textarea', closest: () => ({ dataset: { lang: 'markdown' } }), dispatchEvent(e) { fire(e.type, this); },
      setSelectionRange(a, b, d) { this.selectionStart = a; this.selectionEnd = b; this.selectionDirection = d ?? 'none'; } });
    const input = (f, text, inputType) => {
      if (!fire('beforeinput', f, { inputType })) return;
      const a = f.selectionStart;
      f.value = f.value.slice(0, a) + text + f.value.slice(f.selectionEnd);
      f.setSelectionRange(a + text.length, a + text.length);
      fire('input', f, { inputType });
    };
    const shown = (f) => f.value.replaceAll(FOLD_MARK, '…'), marked = (f) => f.value.slice(f.selectionStart, f.selectionEnd);
    // A place in the field, by what it shows: 'start', 'end', or right after these words.
    const place = (f, at) => { const x = at === 'start' ? 0 : at === 'end' ? f.value.length : shown(f).indexOf(at) + at.length; f.setSelectionRange(x, x); };
    const mark = (f, words) => { const a = shown(f).indexOf(words); if (a < 0) throw new Error(`${j(shown(f))} does not show ${j(words)}`); f.setSelectionRange(a, a + words.length); };
    const drag = (f, at, { to = f, copy = false } = {}) => {
      const dt = data(marked(f));
      fire('dragstart', f, { dataTransfer: dt });
      if (!copy) input(f, '', 'deleteByDrag');
      place(to, at);
      input(to, dt.text, 'insertFromDrop');
      now += 100;
    };
    const cutPaste = (f, at) => {
      const dt = data(marked(f));
      if (fire('cut', f, { clipboardData: dt })) input(f, '', 'deleteByCut');
      place(f, at);
      input(f, dt.text, 'insertFromPaste');
    };
    const z = (f, shiftKey) => { now += 5000; fire('keydown', f, { key: 'z', code: 'KeyZ', metaKey: true, ctrlKey: false, altKey: false, shiftKey }); };
    const want = (what, got, exp) => { rows++; if (got !== exp) say(`${what}: got ${j(got)}, want ${j(exp)}`); };
    // A field with folds shut on these lines, inner ones first. open: they are opened again, so nothing is folded but undo is ours.
    const make = (text, lines, open) => {
      const f = field(text);
      for (const n of lines) toggleFold(f, ...foldRanges(text, 'markdown').get(n));
      if (open) unfoldAll(f);
      now += 5000;
      return f;
    };

    // after: the whole text once it is dropped. look: what the field shows then, when a fold is still shut.
    const row = (what, text, lines, words, at, after, { look = after, open = false } = {}) => {
      const f = make(text, lines, open), was = shown(f);
      mark(f, words); drag(f, at);
      want(`${what}: the text`, fullOf(f), after);
      want(`${what}: what shows`, shown(f), look);
      const g = make(text, lines, open);
      mark(g, words); cutPaste(g, at);
      want(`${what}: cut and paste gives the same`, fullOf(g), after);
      if (!lines.length) return; // never folded: the browser's own undo
      z(f, false); want(`${what}: one Cmd+Z, the text`, fullOf(f), text); want(`${what}: one Cmd+Z, the folds`, shown(f), was);
      z(f, true); want(`${what}: Cmd+Shift+Z, the text`, fullOf(f), after); want(`${what}: Cmd+Shift+Z, the folds`, shown(f), look);
      z(f, false); want(`${what}: Cmd+Z again`, fullOf(f), text);
    };
    const E = `${T}\n# e\nf`;
    row('a fold to the end', T, [0], '# a…\n', 'end', '# d\nen\nto\ntre# a\nb\nc\n');
    row('a fold to the start', T, [3], '# d…', 'start', '# d\nen\nto\ntre# a\nb\nc\n');
    row('a fold and the line break before it to the start', T, [3], '\n# d…', 'start', '\n# d\nen\nto\ntre# a\nb\nc');
    row('two folds to the end', E, [0, 3], '# a…\n# d…\n', 'end', '# e\nf# a\nb\nc\n# d\nen\nto\ntre\n');
    row('two folds to the start', `x\n${T}`, [1, 4], '\n# a…\n# d…', 'start', `\n${T}x`);
    row('one of two folds, the other shut', E, [0, 3], '# a…\n', 'end', '# d\nen\nto\ntre\n# e\nf# a\nb\nc\n', { look: '# d…\n# e\nf# a\nb\nc\n' });
    row('one fold to right after another', E, [0, 3], '# a…\n', '# d…', '# d\nen\nto\ntre# a\nb\nc\n\n# e\nf', { look: '# d…# a\nb\nc\n\n# e\nf' });
    row('a fold inside a fold', '# a\n## b\nc\n# d\ne', [1, 0], '# a…\n', 'end', '# d\ne# a\n## b\nc\n');
    row("a part that ends in the fold's line, before the fold", T, [0], '# a', 'end', '\nb\nc\n# d\nen\nto\ntre# a', { look: '…\n# d\nen\nto\ntre# a' });
    row("a part that ends within the fold's line", `x\n${T}`, [1], 'x\n# ', 'end', 'a\nb\nc\n# d\nen\nto\ntrex\n# ', { look: 'a…\n# d\nen\nto\ntrex\n# ' });
    row("a part that begins within the fold's line", T, [0], 'a…\n# ', 'end', '# d\nen\nto\ntrea\nb\nc\n# ');
    row('the fold alone', T, [0], '…', 'end', '# a\n# d\nen\nto\ntre\nb\nc');
    row("a line into the fold's line, before the fold", T, [0], 'to', '# a', '# ato\nb\nc\n# d\nen\n\ntre', { look: '# ato…\n# d\nen\n\ntre' });
    row("a line into the fold's line, after the fold", T, [0], 'to', '# a…', '# a\nb\ncto\n# d\nen\n\ntre', { look: '# a…to\n# d\nen\n\ntre' });
    row('a wide space of the text itself', '# a　x\nb\n# d', [0], '# a…x…\n', 'end', '# d# a　x\nb\n', { look: '# d# a…x\nb\n' });
    // Nothing folded: never, and no longer.
    row('nothing folded, to the end', T, [], '# a\nb\nc\n', 'end', '# d\nen\nto\ntre# a\nb\nc\n');
    row('nothing folded, to the start', T, [], '# d\nen\nto\ntre', 'start', '# d\nen\nto\ntre# a\nb\nc\n');
    row('a fold opened again, to the end', T, [0], '# a\nb\nc\n', 'end', '# d\nen\nto\ntre# a\nb\nc\n', { open: true });
    row('a fold opened again, to the start', T, [3], '# d\nen\nto\ntre', 'start', '# d\nen\nto\ntre# a\nb\nc\n', { open: true });
    // Dragged with Alt, the part stays and a copy lands; dragged to another field, that field has it all.
    {
      const f = make(T, [0]);
      mark(f, '# a…\n'); drag(f, 'end', { copy: true });
      want('a copy dragged: the text', fullOf(f), `${T}# a\nb\nc\n`);
      want('a copy dragged: the fold stays shut', shown(f), '# a…\n# d\nen\nto\ntre# a\nb\nc\n');
      z(f, false); want('a copy dragged: one Cmd+Z', fullOf(f), T);
      const g = make(T, [0]), h = field('x');
      mark(g, '# a…\n'); drag(g, 'end', { to: h });
      want('to another field: where it lands', h.value, 'x# a\nb\nc\n');
      want('to another field: where it was', fullOf(g), '# d\nen\nto\ntre');
      z(g, false); want('to another field: one Cmd+Z', fullOf(g), T);
    }
    if (rows < 130) say(`only ${rows} answers read`);
  } finally { Date.now = realNow; }
};
