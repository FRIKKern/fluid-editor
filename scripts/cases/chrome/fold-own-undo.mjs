// scripts/cases/chrome/fold-own-undo.mjs: a paste is one undo step by itself, and what is typed after it starts the next.
// Once a Code or Markdown field has been folded, its undo is ours (code-fold.js): a letter typed within 0.8 s joined the
// step before it whatever that step was, so Cmd+Z right after a paste and one letter took the paste too. Each other large
// edit in a folded field is held to the same: one step, and the letter after it the next. Letters typed in a run stay one.
// A stand-in field and a clock set here; the page's own steps run editor.js's two listeners, cut out by their first line.
import { readFileSync } from 'node:fs';
import * as fold from '../../../app/src/code-fold.js';
import { indentLines } from '../../../app/src/code-keys.js';
import { swapMatches } from '../../../app/src/code-find.js';
import { mdHeading, mdLines, mdFence, mdEnter } from '../../../app/src/markdown-edit.js';

const { fullOf, realOf, foldRanges, toggleFold, foldUndo, foldReplace, foldCut, foldDelete, noteSelection, syncFolds } = fold;
const TEXT = '# a\nb\nc\n# d\ne', END = TEXT.length;
const j = (v) => JSON.stringify(v);

export default ({ errors }) => {
  const say = (what) => errors.push(`fold own undo: ${what}`);
  const realNow = Date.now;
  let now = 1e6, rows = 0;
  Date.now = () => now;
  try {
    const field = (text = '') => ({ value: text, defaultValue: text, selectionStart: text.length, selectionEnd: text.length, selectionDirection: 'none', scrollTop: 0,
      setSelectionRange(a, b, d) { this.selectionStart = a; this.selectionEnd = b; this.selectionDirection = d ?? 'none'; } });
    // What the browser does to the field for one input event, and what editor.js hands on.
    const put = (f, text, inputType = 'insertText') => {
      noteSelection(f);
      const a = f.selectionStart, b = f.selectionEnd;
      f.value = f.value.slice(0, a) + text + f.value.slice(b);
      f.setSelectionRange(a + text.length, a + text.length);
      syncFolds(f, inputType);
    };
    const type = (f, text, gap = 100) => { for (const c of text) { put(f, c, c === '\n' ? 'insertLineBreak' : 'insertText'); now += gap; } };
    const paste = (text) => (f) => put(f, text, 'insertFromPaste');
    const shut = (f) => { const [from, to] = foldRanges(fullOf(f), 'markdown').get(0); toggleFold(f, from, to); };
    const caret = (f, a, b = a) => f.setSelectionRange(a, b);
    const last = (f, n) => caret(f, f.value.length - n, f.value.length);
    const toEnd = (f) => caret(f, f.value.length);
    const press = (make) => (f) => foldReplace(f, make(fullOf(f), realOf(f, f.selectionStart), realOf(f, f.selectionEnd)));
    const undo = (f) => { foldUndo(f, false); return fullOf(f); }, redo = (f) => { foldUndo(f, true); return fullOf(f); };
    const want = (what, got, exp) => { rows++; if (got !== exp) say(`${what}: got ${j(got)}, want ${j(exp)}`); };

    // A folded field, k typed, the edit 0.1 s later, x typed 0.1 s after that. before: what is done first (a selection).
    const own = (what, act, { before = () => {}, after = null, gap = 100 } = {}) => {
      const f = field(TEXT);
      shut(f); toEnd(f); now += 5000;
      type(f, 'k', gap);
      const was = fullOf(f);
      before(f); act(f); now += gap;
      const done = fullOf(f);
      if (done === was) say(`${what}: the edit changed nothing`);
      if (after != null) want(`${what}, the edit`, done, after);
      type(f, 'x', gap);
      const all = fullOf(f);
      want(`${what}, then a letter: one undo takes the letter`, undo(f), done);
      want(`${what}: the next undo takes it, and all of it`, undo(f), was);
      want(`${what}: the next undo takes the letter before it`, undo(f), TEXT);
      redo(f); redo(f);
      want(`${what}: three redos give it all back`, redo(f), all);
    };
    own('paste', paste('one two three'), { after: `${TEXT}kone two three` });
    own('paste at once', paste('one two three'), { gap: 0 });
    own('paste, 0.79 s', paste('one two three'), { gap: 790 });
    own('paste of lines', paste('\none\ntwo'));
    own('paste of one letter', paste('Q'));
    own('paste of a line break', paste('\n'));
    own('paste of a list mark', paste('\n- '));
    own('paste over a marked part', paste('one'), { before: (f) => last(f, 2) });
    own('paste over the fold', paste('one'), { before: (f) => caret(f, 1, 6) });
    own('cut a marked part', foldCut, { before: (f) => last(f, 2) });
    own('cut over the fold', foldCut, { before: (f) => caret(f, 1, 6) });
    own('delete a marked part', (f) => put(f, '', 'deleteContentBackward'), { before: (f) => last(f, 2) });
    own('delete into the fold', (f) => foldDelete(f, true), { before: (f) => caret(f, 3) });
    own('drop from outside', (f) => put(f, 'one two', 'insertFromDrop'));
    own('drop of one letter', (f) => put(f, 'Q', 'insertFromDrop'));
    // A drag inside the field comes as two events, the text gone and the text back.
    own('drag a part to another place', (f) => { caret(f, 7, 8); put(f, '', 'deleteByDrag'); toEnd(f); put(f, 'd', 'insertFromDrop'); }, { after: '# a\nb\nc\n# \nekd' });
    own('heading', press((v, s, e) => mdHeading(v, s, e, 2)));
    own('quote', press((v, s, e) => mdLines(v, s, e, 'quote')));
    own('bullets', press((v, s, e) => mdLines(v, s, e, 'bullet')));
    own('numbers', press((v, s, e) => mdLines(v, s, e, 'number')));
    own('code fence', press(mdFence));
    own('indent', press((v, s, e) => indentLines(v, s, e)));
    own('a press that only adds a line', press((v) => ({ value: `${v}\none`, start: v.length + 4, end: v.length + 4 })));
    own('Replace All', press((v) => { const value = swapMatches(v, [v.indexOf('b'), v.indexOf('e')], 1, 'word'); return { value, start: value.length, end: value.length }; }));
    own('Replace All, one letter more', press((v) => { const value = swapMatches(v, [v.length - 1], 1, 'kk'); return { value, start: value.length, end: value.length }; }));
    // A drop long after text was dragged out of the field is its own edit.
    {
      const f = field(TEXT);
      shut(f); caret(f, 7, 8); put(f, '', 'deleteByDrag');
      const out = fullOf(f);
      now += 5000; toEnd(f); put(f, 'one', 'insertFromDrop');
      want('dragged out, and later a drop: one undo takes the drop', undo(f), out);
      want('dragged out, and later a drop: the next gives the text back', undo(f), TEXT);
    }

    // Before the first fold: the same list is kept from the field's events (noteEarly), and read once it is folded.
    const early = (what, steps, exp) => {
      const f = field();
      for (const s of steps) { s(f); now += 100; }
      for (const e of exp) want(`${what}, undo`, undo(f), e);
    };
    const key = (c) => (f) => { toEnd(f); put(f, c); };
    early('paste, fold, letter', [paste(TEXT), shut, key('x')], [TEXT, '']);
    early('paste, letter, fold', [paste(TEXT), key('x'), shut], [TEXT, '']);
    early('letter, paste of one letter, letter, fold', [paste(TEXT), key('k'), paste('Q'), key('x'), shut], [`${TEXT}kQ`, `${TEXT}k`, TEXT, '']);
    // A pasted table, link or web page is written as one edit of the field, which the browser calls typing (editor.js writeMd).
    early('paste written as an edit, letter, fold', [(f) => put(f, TEXT), key('x'), shut], [TEXT, '']);
    early('drop, letter, fold', [paste(TEXT), (f) => put(f, 'one', 'insertFromDrop'), key('x'), shut], [`${TEXT}one`, TEXT, '']);
    early('drag, letter, fold', [paste(TEXT), (f) => { caret(f, END - 1, END); put(f, '', 'deleteByDrag'); caret(f, 0); put(f, 'e', 'insertFromDrop'); }, key('x'), shut], [`e${TEXT.slice(0, -1)}`, TEXT, '']);
    // A file opened into the view draws the field anew, so it is the text the field begins with.
    {
      const f = field(TEXT);
      put(f, 'x'); now += 100; shut(f);
      want('a file opened, letter, fold: one undo', undo(f), TEXT);
      want('a file opened, letter, fold: no undo left', undo(f), TEXT);
    }

    // Typing, as before.
    const run = (what, act, exp) => {
      const f = field(TEXT);
      shut(f); toEnd(f); now += 5000;
      act(f);
      for (const e of exp) want(`${what}, undo`, undo(f), e);
    };
    run('letters in a run', (f) => type(f, 'some words'), [TEXT]);
    run('a pause of 0.8 s', (f) => { type(f, 'ab'); now += 800; type(f, 'cd'); }, [`${TEXT}ab`, TEXT]);
    run('Enter and letters', (f) => type(f, 'ab\ncd'), [`${TEXT}ab`, TEXT]);
    run('a composed letter and letters', (f) => { put(f, 'é', 'insertCompositionText'); type(f, 'te'); }, [TEXT]);
    // One letter to the eye can be several code points, and a composition hands over as many letters as it holds.
    for (const [what, text, way] of [['a heart with its selector', '❤️', 'insertText'], ['a flag', '🇳🇴', 'insertText'], ['a thumb with a skin tone', '👍🏽', 'insertText'], ['a family', '👨‍👩‍👧', 'insertText'], ['e and its accent apart', 'e\u0301', 'insertText'],
      ['two letters composed', 'かん', 'insertCompositionText'], ["a letter composed in Safari", 'é', 'insertFromComposition'], ['two letters composed in Safari', 'かん', 'insertFromComposition']])
      run(`${what} and letters`, (f) => { put(f, text, way); type(f, 'te'); }, [TEXT]);
    run('a word at once and letters', (f) => { put(f, 'hello', 'insertText'); type(f, 'te'); }, [`${TEXT}hello`, TEXT]);
    run("Enter in a list, its mark, and letters", (f) => { type(f, '\n- a'); now += 5000; press(mdEnter)(f); type(f, 'bc'); }, [`${TEXT}\n- a`, TEXT]);
    run('letters over a marked part', (f) => { last(f, 1); type(f, 'xy'); }, [`${TEXT.slice(0, -1)}x`, TEXT]);
    early('letters, fold, letter', [...TEXT].map((c) => (f) => put(f, c, c === '\n' ? 'insertLineBreak' : 'insertText')).concat(shut, key('x')), ['# a\nb\nc\n# d', '# a\nb\nc', '# a\nb', '# a', '']);

    // The page's own steps, taken after a pause in a field: a paste is one by itself.
    const src = readFileSync(new URL('../../../app/src/editor.js', import.meta.url), 'utf8');
    const listener = (first, helper) => {
      const at = src.indexOf(first), from = helper && src.includes(helper) ? src.indexOf(helper) : at, end = src.indexOf('\n});\n', at);
      if (at < 0 || end < 0 || from > at) throw new Error(`editor.js has no listener beginning ${j(first)}`);
      return src.slice(from, end + 5);
    };
    // A step draws the panel anew, and there a Markdown field in focus is given the block's text (renderBlockPanel).
    const lines = src.split('\n'), first = lines.findIndex((l) => l.startsWith('  const mdField = ')), panel = lines.slice(first, first + 3).join('\n');
    if (first < 0 || !panel.includes('mdField.value = ') || !panel.includes('if (codeCommit) return;')) throw new Error('editor.js gives a Markdown field its text somewhere else now');
    // Revert Block puts the saved text back in the same Markdown field. Another fold must not replay the edit it replaced.
    const restore = new Function('blockPanel', 'document', 'b', 'codeCommit', 'fullOf', 'dropFolds', 'mdLines', 'paintMdBar', panel);
    for (const restored of [TEXT, TEXT + ' from the page']) {
      const f = field(TEXT);
      shut(f); caret(f, 0); paste('extra\n')(f);
      restore({ querySelector: () => f }, { activeElement: f }, { type: 'markdown', text: restored }, false, fullOf, fold.dropFolds, () => {}, () => {});
      want('the page restores its text', fullOf(f), restored);
      shut(f); toEnd(f); type(f, 'x');
      want('one undo takes only the new letter', undo(f), restored);
      want('another undo leaves every line in place', undo(f), restored);
      want('redo brings back only the new letter', redo(f), restored + 'x');
      want('another redo leaves the removed paste out', redo(f), restored + 'x');
    }
    const page = (what, code, content, block, key2) => {
      let on = null, timers = [], n = 0;
      const steps = [], b = { ...block, [key2]: '' }, model = b, t = { tagName: 'INPUT', value: '', dataset: { content }, isContentEditable: false, closest: () => t };
      const deps = { blockPanel: { addEventListener: (_, h) => { on = h; }, querySelector: () => t }, sel: {}, b, B: () => b, model, document: { activeElement: t }, STANDIN_FIELDS: '', rowsNow: () => 0, fullOf: (f) => f.value, quoteOf: () => ({}),
        cleanMessage: () => '', refitStandin: (_, change) => change(), embedHtmlIn: () => {}, renderSectionDom: () => {}, fitRows: () => {}, mdLines: () => {}, paintMdBar: () => {}, placeBlockPanel: () => {}, dropFolds: () => {},
        note: (before) => steps.push([JSON.parse(before)[key2], b[key2]]), clearTimeout: (id) => { timers = timers.filter((x) => x.id !== id); }, setTimeout: (go, ms) => { timers.push({ id: ++n, at: now + ms, go }); return n; } };
      const draw = new Function(...Object.keys(deps), `"use strict"; let codeBefore = null, codeIdle = 0, codeCommit = false, quoteBefore = null, standinIdle = 0;
        const redraw = () => {\n${panel}\n};
        const commit = (before) => { note(before); redraw(); };\n${code}\nreturn redraw;`)(...Object.values(deps));
      const wait = (ms) => { now += ms; const due = timers.filter((x) => x.at <= now); timers = timers.filter((x) => x.at > now); for (const x of due) x.go(); };
      const add = (text, inputType) => { t.value += text; on({ target: t, inputType, data: text }); wait(100); };
      add('a', 'insertText'); add('b', 'insertText'); add('one two', 'insertFromPaste'); add('x', 'insertText'); add('y', 'insertText'); wait(5000);
      want(`${what}: the page's steps for ab, a paste and xy`, j(steps), j([['', 'ab'], ['ab', 'abone two'], ['abone two', 'abone twoxy']]));
      want(`${what}: the field after ab, a paste and xy`, t.value, 'abone twoxy');
      // The page's own undo, with the field still in focus: a Markdown field shows the older text.
      if (content === 'markdown') { b[key2] = 'ab'; draw(); want(`${what}: the field after the page's undo`, t.value, 'ab'); }
    };
    const code = listener("blockPanel.addEventListener('input', (e) => {\n  const f = e.target.closest('textarea[data-content=\"code\"]", 'const codeStep = ');
    page('a Code block', code, 'code', { type: 'code' }, 'html');
    page('a Markdown block', code, 'markdown', { type: 'markdown' }, 'text');
    page('a Newsletter', listener("blockPanel.addEventListener('input', (e) => {\n  const t = e.target.closest(STANDIN_FIELDS)"), 'nlTitle', { standin: 'newsletter' }, 'nlTitle');
    if (rows < 150) say(`only ${rows} answers read`);
  } finally { Date.now = realNow; }
};
