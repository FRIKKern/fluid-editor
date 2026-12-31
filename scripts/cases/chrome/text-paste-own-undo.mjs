// scripts/cases/chrome/text-paste-own-undo.mjs: in a Text block a paste is one undo step by itself, as in the other fields.
// A paste soon after a letter joined the typing (a change joins the one before it unless a second has passed), so one
// Cmd+Z took the words before the paste, the paste and the words after it. That rule was read on the oracle for typing
// and presses on the bar (TEXTUNDO.json, CAP-E4BURST.json) and stays for those; a paste was not read, so its step is ours.
// editor.js's own functions, cut out by name. The text is a string here: no browser, no selection, no layout.
import { readFileSync } from 'node:fs';

const j = (v) => JSON.stringify(v), noop = () => {};

export default ({ errors }) => {
  const say = (what) => errors.push(`text paste own undo: ${what}`);
  const src = readFileSync(new URL('../../../app/src/editor.js', import.meta.url), 'utf8');
  const cut = (what, re) => { const m = re.exec(src); if (!m) throw new Error(`editor.js has no ${what}`); return m[0]; };
  const code = ['onPaste', 'joinOrStep', 'textSnap', 'textStep', 'showTextStep', 'textOnly', 'textUndo', 'textRedo', 'onTextInput', 'commitTextSteps'].map((n) => cut(n, new RegExp(`^function ${n}\\([^]*?^}`, 'm')))
    .concat(cut('TYPING_PAUSE', /^const TYPING_PAUSE = .*$/m), cut('hasText', /^const hasText = .*$/m)).join('\n');
  let rows = 0;
  const want = (what, got, exp) => { rows++; if (got !== exp) say(`${what}: got ${j(got)}, want ${j(exp)}`); };

  // One edit of a Text block that reads 'T'.
  const open = () => {
    let now = 5000;
    const area = [1, 1, 3, 4], b = { id: 't', type: 'text', html: 'T', layout: { desktop: { area } } }, model = { sections: [{ id: 's', rows: 2, blocks: [b] }] };
    const ce = { innerHTML: 'T', get textContent() { return this.innerHTML; }, querySelectorAll: () => [] };
    const node = { querySelector: () => null, style: {} }, range = { selectNodeContents: noop, collapse: noop }, selection = { removeAllRanges: noop, addRange: noop };
    const before = j(model), undoStack = [], redoStack = [];
    const deps = {
      model, undoStack, redoStack, bp: 'desktop', B: () => b, S: () => model.sections[0], lay: (o) => o.layout.desktop, performance: { now: () => now },
      win: { getSelection: () => selection }, doc: { createRange: () => range }, linkPaste: () => null, plainPaste: () => false,
      cleanPaste: (_, html, plain) => (plain ? [plain] : []), insertPaste: (_, root, sel, nodes) => { if (nodes.length) root.innerHTML = selection.over ? root.innerHTML.replace(selection.over, nodes[0]) : root.innerHTML + nodes[0]; },
      setRawHtml: (el, html) => { el.innerHTML = html; }, contentRows: () => 2, textHeight: () => 1, moveWithText: () => [], blockEl: () => node, feEl: () => node, fmt: {}, textRises: new Map(), smartPunctOn: () => false, autoList: () => null,
      same: (x, y) => j(x) === j(y), setTimeout: () => 0, clearTimeout: noop, TEXT_SAVE: 565, commit: (snap) => { undoStack.push(snap); }, unsettled: null, stepsMade: 0,
    };
    for (const n of 'growRows drawRows setArea orderBlocksDom renderTextBar updateUi autoLink typePlain textFall noteTextRise textStepSel finishTextEdit textOnOtherStep undo redo'.split(' ')) deps[n] = noop;
    // As startTextEdit begins an edit.
    const ed = { sid: 's', bid: 't', before, ce, m: {}, area: [...area], need: 2, height0: 1, prevHeight: 1, marks: [before], atMark: true, prevHtml: 'T', prevArea: [...area], lastInput: 0 };
    const e = new Function('editing', 'holdUndone', ...Object.keys(deps), `"use strict";\n${code}\nreturn { onPaste, joinOrStep, onTextInput, textUndo, textRedo, commitTextSteps };`)(ed, null, ...Object.values(deps));
    const t = {
      type: (text, gap = 100) => { for (const c of text) { ce.innerHTML += c; e.onTextInput({ inputType: 'insertText', data: c }); now += gap; } },
      paste: (text, { over = null, gap = 100 } = {}) => { selection.over = over; e.onPaste({ preventDefault: noop, clipboardData: { getData: (type) => (type === 'text/plain' ? text : '') } }); selection.over = null; now += gap; },
      press: (mark) => { ce.innerHTML += mark; e.joinOrStep(ed); e.onTextInput(); now += 100; }, // the bar's Bold and the like
      wait: (ms) => { now += ms; },
      // The section laid out while the text is open (textSave): the block gave a row back.
      laid: () => { ed.area[2]--; ed.prevArea = [...ed.area]; b.layout.desktop.area = [...ed.area]; },
      undo: () => { e.textUndo(ed); return ce.innerHTML; }, redo: () => { e.textRedo(ed); return ce.innerHTML; }, text: () => ce.innerHTML,
      close: () => { b.html = ce.innerHTML; b.layout.desktop.area = ed.area; e.commitTextSteps(ed, 1); return undoStack.map((snap) => JSON.parse(snap).sections[0].blocks[0].html); },
    };
    return t;
  };
  // act on the text, then each Cmd+Z in turn, each Cmd+Shift+Z back, and the page's steps once the edit closes.
  const row = (what, act, ...undone) => {
    const t = open();
    act(t);
    const all = t.text();
    undone.forEach((exp, k) => want(`${what}: Cmd+Z ${k + 1}`, t.undo(), exp));
    want(`${what}: no Cmd+Z left`, t.undo(), 'T');
    [...undone.slice(0, -1).reverse(), all].forEach((exp, k) => want(`${what}: Cmd+Shift+Z ${k + 1}`, t.redo(), exp));
    const u = open();
    act(u);
    want(`${what}: the page's steps after the edit`, j(u.close()), j([...undone].reverse()));
  };
  row('letters, a paste, letters', (t) => { t.type('ab'); t.paste(' one two '); t.type('xy'); }, 'Tab one two ', 'Tab', 'T');
  row('all at once', (t) => { t.type('ab', 0); t.paste('P', { gap: 0 }); t.type('xy', 0); }, 'TabP', 'Tab', 'T');
  row('a paste, 0.99 s between', (t) => { t.type('ab', 990); t.paste('P', { gap: 990 }); t.type('xy', 990); }, 'TabP', 'Tab', 'T');
  row('a paste after a pause, and a pause after it', (t) => { t.type('ab'); t.wait(2000); t.paste('P'); t.wait(2000); t.type('xy'); }, 'TabP', 'Tab', 'T');
  row('a paste first in the edit', (t) => { t.paste('P'); t.type('xy'); }, 'TP', 'T');
  row('a paste alone', (t) => t.paste('P'), 'T');
  row('letters, then a paste', (t) => { t.type('ab'); t.paste('P'); }, 'Tab', 'T');
  row('two pastes', (t) => { t.paste('P'); t.paste('Q'); }, 'TP', 'T');
  row('a paste of one letter', (t) => { t.type('a'); t.paste('Q'); t.type('x'); }, 'TaQ', 'Ta', 'T');
  row('a paste over a marked part', (t) => { t.type('abc'); t.paste('P', { over: 'b' }); t.type('x'); }, 'TaPc', 'Tabc', 'T');
  row('a press on the bar, a paste, a press', (t) => { t.press('<b>'); t.paste('P'); t.press('<i>'); }, 'T<b>P', 'T<b>', 'T');
  row('a paste, the section laid out, letters', (t) => { t.type('a'); t.paste('P'); t.wait(600); t.laid(); t.type('x'); }, 'TaP', 'Ta', 'T');
  // After a Cmd+Z: what is pasted then is a step of its own too.
  row('letters, a paste, Cmd+Z, a paste, a letter', (t) => { t.type('ab'); t.paste('P'); t.undo(); t.paste('Q'); t.type('x'); }, 'TabQ', 'Tab', 'T');
  row('a paste, Cmd+Z, Cmd+Shift+Z, a letter', (t) => { t.paste('P'); t.undo(); t.redo(); t.type('x'); }, 'TP', 'T');
  // Nothing to paste (a picture, say) changes nothing, and the run goes on.
  row('a paste with no text in it', (t) => { t.type('ab'); t.paste(''); t.type('cd'); }, 'T');
  // As the oracle has it for typing and the bar.
  row('letters in a run', (t) => t.type('some words'), 'T');
  row('letters 0.9 s apart', (t) => t.type('abc', 900), 'T');
  row('letters 1.1 s apart', (t) => t.type('ab', 1100), 'Ta', 'T');
  row('Bold then Italic within a second', (t) => { t.press('<b>'); t.press('<i>'); }, 'T');
  row('Bold then Italic after a second', (t) => { t.press('<b>'); t.wait(1100); t.press('<i>'); }, 'T<b>', 'T');
  if (rows < 110) say(`only ${rows} answers read`);
};
