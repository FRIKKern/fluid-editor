// Drive the editor's Preview transition and writer against the DOM shape left by paste.js splitInto.
// Stub rendering, focus, timers and native character insertion. No browser selection or layout runs here.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as preview from '../../../app/src/preview-return.js';

const source = readFileSync(new URL('../../../app/src/editor.js', import.meta.url), 'utf8');
const noop = () => {};
const text = data => ({ nodeType: 3, data, get length() { return this.data.length; }, childNodes: [] });
function element(tag, ...childNodes) {
  const node = {
    nodeType: 1, tag, childNodes, children: childNodes.filter(n => n.nodeType === 1),
    get innerHTML() { return this.childNodes.map(n => n.nodeType === 3 ? n.data : `<${n.tag}>${n.innerHTML}</${n.tag}>`).join(''); },
    contains(n) { for (; n; n = n.parentNode) if (n === this) return true; return false; },
    addEventListener(type, run) { this[type] = run; }, focus: noop, querySelectorAll: () => node.children,
  };
  for (const child of childNodes) child.parentNode = node;
  return node;
}

function transition(src, { bold = true, backwards = false, changed = false } = {}) {
  const suffix = bold ? '<strong>C</strong>' : '';
  const block = { id: 't', type: 'text', html: `<p>AB${suffix}</p>`, layout: { desktop: { area: [1, 1, 3, 4] } } };
  const model = { sections: [{ id: 's', blocks: [block] }] };
  const content = (...parts) => element('div', element('p', ...parts.map(text), ...(bold ? [element('strong', text('C'))] : [])));
  let ce = content('AB'), showing = false;
  const selection = {
    setBaseAndExtent(anchorNode, anchorOffset, focusNode, focusOffset) { Object.assign(this, { anchorNode, anchorOffset, focusNode, focusOffset }); },
    removeAllRanges() { this.setBaseAndExtent(null, 0, null, 0); }, addRange: noop,
  };
  const body = { classList: { contains: () => showing, toggle: (_, on) => { showing = on; } } };
  const redraw = { redraw: noop }, device = { preview: noop }, deferred = [];
  const deps = {
    model, B: () => block, S: () => model.sections[0], lay: b => b.layout.desktop, sectionEditable: () => true,
    keepPicked: preview.keep, givePicked: preview.give, textRange: preview.textRange, textPlace: preview.textPlace,
    blockEl: () => ({ classList: { add: noop }, querySelector: () => ce }), feEl: () => ({ style: {} }),
    renderSectionDom: () => { ce = content(block.html.match(/^<p>([^<]*)/)[1]); },
    document: { body }, frame: { focus: noop }, win: { getSelection: () => selection },
    doc: { body, documentElement: {}, querySelectorAll: () => [], dispatchEvent: noop, addEventListener: noop,
      removeEventListener: noop, createRange: () => ({ selectNodeContents: noop, collapse: noop }) },
    KeyboardEvent: class {}, setTimeout: (fn, ms) => { if (!ms) deferred.push(fn); }, TEXT_SAVE: 565,
    $: () => ({ setAttribute: noop }), layersPanel: { hidden: true }, txPreview: { end: noop },
    grid: redraw, hiddenShow: redraw, animMarks: redraw, removedNote: { drop: noop }, deskWidth: device, previewDevice: device, previewOutputs: device, previewLinks: { close: noop },
    measure: () => ({ rowMin: 1 }), textHeight: () => 1, contentRows: () => 1, smartPunctOn: () => false,
  };
  for (const name of `cancelPagePrint stopPageMotion playSiteAnim canvasKeys markCells syncDark pageStatus
    closeFloating closeSectionPanel animStopPreview syncAnimView startPageMotion lessMotion closeLinkPopover
    renderPanel renderTextBar placeToolbar onTextSelection onTextBeforeInput onPaste notePlainPaste
    growRows commitTextSteps joinOrStep autoLink typePlain updateUi`.split(/\s+/)) deps[name] = noop;
  const handlers = ['startTextEdit', 'onTextInput', 'finishTextEdit', 'setPreview'].map(name =>
    src.match(new RegExp(`^function ${name}\\([^]*?^}`, 'm'))[0]);
  const state = src.slice(src.indexOf('const selectionLeft ='), src.indexOf('function startTextEdit('));
  const handoff = src.slice(src.indexOf('let previewKept ='), src.indexOf('// A reload reopens the place'));
  const e = new Function(...Object.keys(deps), `"use strict";
    let editing, sel, designOpen, designTab, dlgTab, editSid, sectionTab, unsettled, previewScripts, saveConflict, page;
    const select = pick => { sel = pick; }, bp = 'desktop', rowsOfBlock = () => {}, redoStack = [];
    ${state}
    ${handlers.join('\n')}
    ${handoff}
    return { startTextEdit, finishTextEdit, setPreview, writer: () => editing };
  `)(...Object.values(deps));

  e.startTextEdit('s', 't');
  // Paste X between A and B. splitInto leaves three adjacent text nodes and collapses at child 2.
  const [p] = content('A', 'X', 'B').childNodes;
  ce.childNodes[0] = p;
  p.parentNode = ce;
  ce.children[0] = p;
  if (backwards) selection.setBaseAndExtent(p.children[0].childNodes[0], 1, p, 2);
  else selection.setBaseAndExtent(p, 2, p, 2);
  e.setPreview(true);
  assert.equal(block.html, `<p>AXB${suffix}</p>`, 'Preview must flush the last edit');
  assert.equal(e.writer(), null);
  if (changed) block.html = '<p>Changed</p>';
  e.setPreview(false);
  for (const fn of deferred) fn();
  if (changed) {
    assert.equal(e.writer(), null, 'a changed block must not reopen with stale offsets');
    return;
  }
  assert.ok(e.writer()?.ce === ce, 'Preview must restart the writer on the redrawn block');
  const [fresh] = ce.childNodes, merged = fresh.childNodes[0];
  assert.equal(selection.focusNode, merged, 'caret must return inside the merged text node');
  assert.equal(selection.focusOffset, 2);
  if (backwards) {
    assert.equal(selection.anchorNode, fresh.children[0].childNodes[0]);
    assert.equal(selection.anchorOffset, 1);
    return;
  }
  const saved = preview.textPlace(ce, selection);
  assert.equal(preview.textRange(ce, { ...saved, focus: { ...saved.focus, chars: 9 } }), null);
  assert.equal(preview.textRange(ce, { ...saved, anchor: { ...saved.anchor, path: [9] } }), null);
  const { anchorNode: node, anchorOffset: at } = selection;
  assert.equal(node, merged);
  assert.equal(at, 2);
  node.data = node.data.slice(0, at) + '!' + node.data.slice(at);
  selection.setBaseAndExtent(node, at + 1, node, at + 1);
  ce.input({ inputType: 'insertText', data: '!' });
  e.finishTextEdit();
  assert.equal(block.html, `<p>AX!B${suffix}</p>`, 'the next character must land immediately after the paste');
}

export default ({ errors }) => {
  try {
    transition(source);
    transition(source, { bold: false });
    transition(source, { backwards: true });
    transition(source, { changed: true });
    for (const [target, reason] of [
      ['selectionLeft.set(b.id,', /restart the writer|caret must return/],
      ['startTextEdit(sid, bid);', /restart the writer/],
      ['if (editing) finishTextEdit();', /flush the last edit/],
    ]) {
      const at = source.indexOf(target, target.startsWith('selectionLeft') ? source.indexOf('function finishTextEdit(') : source.indexOf('function setPreview('));
      assert.ok(at >= 0, `missing mutant target ${target}`);
      const mutant = source.slice(0, at) + ';' + source.slice(source.indexOf('\n', at));
      assert.throws(() => transition(mutant), reason, `survived removal of ${target}`);
    }
  } catch (err) { errors.push(`preview-writing: ${err.stack}`); }
};
