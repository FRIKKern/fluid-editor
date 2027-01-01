// Revert Block and Revert Section take no focus on a press. Even the Mode list or source switch could keep
// the whole card from redrawing. The next key then wrote discarded text or a fold marker into the block.
// A stand-in field; the reverts, the field's own listener and what the panel does with a field in focus are editor.js's,
// cut out by their first line.
import { readFileSync } from 'node:fs';
import { revertBlock } from '../../../app/src/block-revert.js';
import { blockPanelHtml } from '../../../app/src/block-panel.js';
import { decodeHtmlEntities } from '../../../app/src/html-entities.js';
import { adoptFolds, dropFolds, foldRanges, foldsOf, foldUndo, fullOf, noteSelection, syncFolds, toggleFold, unfoldAll } from '../../../app/src/code-fold.js';

// HTML normalizes line endings and ignores one LF immediately after the opening textarea tag.
const valueOf = (html) => decodeHtmlEntities(html.match(/<textarea\b[^>]*>([\s\S]*?)<\/textarea>/)[1].replace(/\r\n?/g, '\n')).replace(/^\n/, '');

const src = readFileSync(new URL('../../../app/src/editor.js', import.meta.url), 'utf8');
const cut = (first, end) => {
  const at = src.indexOf(first), to = src.indexOf(end, at);
  if (at < 0 || to < 0) throw new Error(`code field restored: editor.js has nothing from ${JSON.stringify(first)} to ${JSON.stringify(end)}`);
  return src.slice(at, to);
};
const parts = {
  leave: cut('const leaveField = ', "\n// A step that changed a section out of the canvas's view"),
  caret: cut('const caretAtEnd = ', '\n'),
  revert: cut('function revertSection(sid) {', '\n// Reading order (reading-order.js)'),
  input: `${cut('const codeStep = ', '\n});\n')}\n});`,
  embed: cut('const embedHtmlIn = ', '\n'),
  keys: cut('const pageUndoIn = ', "\nblockPanel.addEventListener('keydown', (e) => { if (e.key === 'Enter'"),
  button: cut("undoButton.addEventListener('click'", "\nredoButton.addEventListener('click'"),
  panel: cut('  const mdField = ', '  const shape = '), // renderBlockPanel, up to where it draws the fields anew
  keep: cut('  const lookWas = ', '  const dShown = '),
  adopt: cut('  const lookNow = blockPanel.', '  paintCode(lookNow);'),
  foldedKey: cut("    if (!f || !foldsOf(f)) return;\n    if ((e.key === 'z'", "    if ((e.key === 'ArrowRight'"),
};
if (!parts.panel.includes('// keep a field being typed in')) throw new Error('code field restored: renderBlockPanel keeps a field in focus somewhere else now');

function page(type, html, added = false) {
  const content = type === 'code' ? 'code' : 'embedHtml', selector = `textarea[data-content="${content}"]`;
  const body = {}, document = { activeElement: body };
  let control;
  let now = 0, timers = [], n = 0, field = null, hear = null, step = null, keydown, clickUndo;
  const newField = (text) => ({
    dataset: { content }, defaultValue: text, value: text, selectionStart: 0, selectionEnd: 0,
    setSelectionRange(a, b) { this.selectionStart = a; this.selectionEnd = b; },
    matches: (q) => q.split(',').some((x) => ['textarea', '[data-content]', selector, `#block-panel ${selector}`].includes(x.trim())),
    closest(q) { return this.matches(q) ? this : null; },
    focus() { document.activeElement = this; this.initial = this.value; },
    blur() { document.activeElement = body; if (this.initial !== this.value || foldsOf(this)) step(this); },
  });
  const block = { id: 'm', type, html, ...(type === 'embed' && { embedAs: 'code' }), layout: { desktop: { area: [1, 2, 3, 4] } } };
  const start = { sections: [{ id: 's', blocks: [block] }] }, saved = JSON.stringify(added ? { sections: [{ id: 's', blocks: [] }] } : start);
  const deps = {
    document, revertBlock, model0: start, bp: 'desktop', sel: { sid: 's', bid: 'm' }, editing: null, anyLocked: () => false,
    undoButton: { addEventListener: (_, h) => { clickUndo = h; }, focus() { document.activeElement = this; } },
    changes: { savedSection: () => JSON.parse(saved).sections[0] }, layerLabel: () => type,
    fullOf, foldsOf, adoptFolds, dropFolds, foldUndo, foldChanged: (f) => hear({ target: f }),
    removedNote: { show() {} },
    blockPanel: { dataset: { bid: 'm' }, contains: (x) => x === field || x === control || x === deps.blockPanel,
      matches: () => false,
      querySelector: (q) => (q === '.bp-code.is-look textarea' || field?.matches(q) ? field : null),
      addEventListener: (name, h) => { if (name === 'input') hear ??= h; if (name === 'keydown') keydown = h; } },
    anew: (text) => {
      if (document.activeElement === field || document.activeElement === control) document.activeElement = body;
      field = newField(valueOf(blockPanelHtml({}, 'Content', { kind: type, html: text, mode: 'html', as: 'code' }, type === 'embed' ? 'embed-data' : null)));
    },
    clearTimeout: (id) => { timers = timers.filter((x) => x.id !== id); }, setTimeout: (go, ms) => { timers.push({ id: ++n, at: now + ms, go }); return n; },
    ...Object.fromEntries(['renderSectionDom', 'fitRows', 'mdLines', 'paintMdBar', 'placeBlockPanel', 'rowsNow', 'note', 'finishTextEdit'].map((k) => [k, () => {}])),
  };
  const run = new Function(...Object.keys(deps), `"use strict";
    let model = model0, codeBefore = null, codeIdle = 0, codeCommit = false;
    const steps = [], S = (sid) => model.sections.find((s) => s.id === sid), B = (sid, bid) => S(sid).blocks.find((b) => b.id === bid);
    const draw = () => {
      blockPanel.hidden = !sel || sel.bid !== blockPanel.dataset.bid || !!sel.more?.length;
      if (blockPanel.hidden) return;
      const b = B(sel.sid, sel.bid);
      ${parts.panel}\n${parts.keep}\n anew(b.html);\n${parts.adopt}
    };
    const updateUi = () => {
      // Like renderPanel and the toolbar, read the selection at commit time, before renderAll can repair it.
      if (sel) for (const id of [sel.bid, ...(sel.more || [])]) {
        if (!B(sel.sid, id)) throw new Error('commit still has a removed block selected: ' + id);
      }
      draw();
    }, renderAll = updateUi;
    const commit = (before) => { if (JSON.stringify(model) === before) return; steps.push(before); updateUi(); };
    ${parts.caret}\n${parts.leave}\n${parts.revert}\n${parts.embed}\n${parts.input}\n${parts.keys}
    let undoClosedLink = null;
    const undo = () => { const held = leaveField(); model = JSON.parse(steps.pop()); draw(); backToField(held); };
    ${parts.button}
    draw();
    const foldedKey = (f, e) => { ${parts.foldedKey} };
    return { codeStep, revertSection, revertBlockAt, foldedKey, block: () => B('s', 'm'), html: () => B('s', 'm').html,
      blocks: () => S('s').blocks, selected: () => sel, cardOpen: () => !blockPanel.hidden,
      pick(bid, ...more) { sel = { sid: 's', bid, more }; updateUi(); } };`)(...Object.values(deps));
  step = run.codeStep;
  return {
    ...run, press: () => { field.focus(); field.setSelectionRange(field.value.length, field.value.length); }, leave: () => field.blur(),
    focus(name) {
      field.blur();
      const content = name === 'showSource' || name === 'codeMode';
      control = { dataset: content ? { content: name } : {}, matches: (q) => content && q.split(',').includes('[data-content]') };
      document.activeElement = name === 'panel' ? deps.blockPanel : control;
    },
    held: () => document.activeElement === field, shown: () => fullOf(field),
    onUndo: () => document.activeElement === deps.undoButton,
    fold: () => toggleFold(field, ...foldRanges(fullOf(field), 'html').get(0)),
    open: () => unfoldAll(field),
    pageUndo: () => { if (document.activeElement === field) field.blur(); clickUndo({ detail: 1 }); },
    // Check the real panel listener and that the old field (with its typing history) is gone.
    field: () => field, cmdZ: (shiftKey = false) => {
      let stopped = false;
      const e = { target: field, key: 'z', code: 'KeyZ', metaKey: true, shiftKey, preventDefault() {}, stopPropagation: () => { stopped = true; } };
      run.foldedKey(field, e);
      keydown(e);
      return stopped;
    },
    wait: () => { now += 5000; const due = timers.filter((x) => x.at <= now); timers = timers.filter((x) => x.at > now); for (const x of due) x.go(); },
    // A key goes to the field in focus, where its caret is.
    key: (c, inputType = c ? 'insertText' : 'deleteContentBackward') => {
      const f = document.activeElement;
      if (f !== field) return;
      noteSelection(f);
      const at = f.selectionStart - (c ? 0 : 1);
      f.value = f.value.slice(0, at) + c + f.value.slice(f.selectionEnd);
      f.setSelectionRange(at + c.length, at + c.length);
      syncFolds(f, inputType);
      hear({ target: f, inputType });
    },
  };
}

export default ({ errors }) => {
  const text = '\n\nWords & <notes>';
  if (valueOf(blockPanelHtml({}, 'Content', { kind: 'markdown', text })) !== text) errors.push('Markdown: lost a leading line break or changed the text');
  // The saved Code block can be selected alone with its card open, or in a group with new blocks in either order.
  for (const ids of [['a'], ['a', 'b'], ['a', 'm'], ['m', 'a'], ['m']]) {
    const p = page('code', 'Saved');
    p.blocks().push({ id: 'a', type: 'shape' }, { id: 'b', type: 'text' });
    p.press(); p.key('Q'); p.wait();
    const keep = ids.length === 1 && ids[0] === 'm';
    if (!keep) p.pick(...ids);
    p.revertSection('s');
    if (p.blocks().length !== 1 || p.block()?.html !== 'Saved' || (keep ? p.selected()?.bid !== 'm' : p.selected() !== null))
      errors.push(`Revert Section with ${ids} selected: expected only the saved Code block and no selection containing a removed block`);
    if (keep && (!p.cardOpen() || !p.held() || p.shown() !== 'Saved')) errors.push('Revert Section: the surviving Code card should stay open with the saved text and focus');
  }
  const actions = [['Revert Block', (p) => p.revertBlockAt('s', 'm')], ['Revert Section', (p) => p.revertSection('s')]];
  for (const type of ['code', 'embed']) for (const [name, act] of actions) {
    const added = page(type, 'New', true);
    added.press(); act(added);
    if (added.block() || added.selected() || added.cardOpen() || !added.onUndo()) errors.push(`${type}: ${name} of a new block should close the card and leave focus on Undo`);
    // more: a letter typed right before the press, so its own undo step is not taken yet.
    for (const more of ['', 'Z']) {
      const saved = more ? '\nWords' : 'Words', p = page(type, saved);
      const want = (what, text, focus = true) => {
        const got = [p.shown(), p.html(), p.held()], exp = [text, text, focus];
        if (JSON.stringify(got) !== JSON.stringify(exp)) errors.push(`${type}: ${name}${more && ' while typing'}, ${what}: field, block and focus ${JSON.stringify(got)}, want ${JSON.stringify(exp)}`);
      };
      p.press(); p.key('Q'); p.wait(); if (more) p.key(more);
      want('before the press', `${saved}Q${more}`);
      const old = p.field();
      act(p); want('the saved text in the field', saved);
      if (!p.cmdZ() || p.field() === old) errors.push(`${type}: ${name}, Cmd+Z must stay in a fresh field`);
      if (more) {
        p.key('R'); p.wait(); want('the next key adds to it', saved + 'R');
        p.pageUndo(); want('page Undo takes the key', saved, false);
      }
      p.pageUndo(); want('page Undo takes the revert', `${saved}Q${more}`, false);
    }
    // With the focus somewhere else the press gives it to no field.
    const p = page(type, 'Words');
    p.press(); p.key('Q'); p.leave(); act(p);
    if (p.held() || p.shown() !== 'Words' || p.html() !== 'Words') errors.push(`${type}: ${name} with the field left: ${JSON.stringify([p.shown(), p.html(), p.held()])}`);
    // Keep a setting changed so Revert is offered even after the last letter matches again.
    const saved = '<div>\nHei\n</div>ABC', setting = type === 'code' ? 'showSource' : 'description';
    const start = () => {
      const q = page(type, saved);
      q.block()[setting] = type === 'code' ? true : 'Example';
      q.press();
      return q;
    };
    const check = (q, when, text = saved) => {
      if (q.shown() !== text || q.html() !== text) errors.push(`${type}: ${name}, ${when}: ${JSON.stringify([q.shown(), q.html()])}, want ${text}`);
    };
    // The card itself can hold focus. The phone menu button and the Undo for a guessed mode are temporary.
    const controls = type === 'code' ? ['showSource', 'codeMode', 'guessUndo'] : ['back'];
    for (const control of [...controls, 'panel', 'phone', 'content', 'expand', 'fold']) {
      const q = start(), old = q.field();
      q.fold(); q.key('Q'); q.wait(); q.focus(control);
      act(q);
      if (!q.held() || old === q.field() || q.field().value !== saved) errors.push(`${type}: ${name} from ${control}, expected a fresh field with focus and all lines visible`);
      q.key('R'); q.wait(); check(q, `next key from ${control}`, saved + 'R');
      q.pageUndo(); check(q, `undo next key from ${control}`);
      q.pageUndo(); check(q, `undo revert from ${control}`, saved + 'Q');
    }
    const typed = start();
    typed.fold(); typed.key(''); typed.key('C'); typed.wait();
    act(typed); typed.cmdZ(); check(typed, 'undo after retyping C');
    typed.cmdZ(); check(typed, 'undo twice');
    typed.cmdZ(true); check(typed, 'redo after two undos');
    typed.key('R'); check(typed, 'type after undo', saved + 'R');

    const paste = start();
    paste.fold(); paste.key(''); paste.key('C', 'insertFromPaste'); paste.open(); paste.leave();
    act(paste); paste.press(); paste.cmdZ(); check(paste, 'undo after pasting C, unfolding and leaving');

    const redo = start();
    redo.key('Q'); redo.fold(); redo.cmdZ(); check(redo, 'undo typing from before the fold');
    act(redo); redo.cmdZ(true); check(redo, 'redo immediately after revert');

    const next = start();
    next.fold(); next.key(''); next.key('C'); act(next);
    next.fold(); next.key('R'); next.cmdZ(); check(next, 'undo only the new letter');
    next.cmdZ(); check(next, 'second undo stops at revert');

    const quick = start();
    quick.key(''); quick.key('C'); act(quick); quick.key('R'); quick.wait();
    quick.pageUndo(); check(quick, 'undo new letter before idle');
    if (quick.block()[setting]) errors.push(`${type}: ${name}, undo of new letter also undid the revert`);
    quick.pageUndo();
    if (!quick.block()[setting]) errors.push(`${type}: ${name}, second page Undo missed the revert`);
  }
};
