// Node: drive the real print command and compare the frame's complete source with Print Site for one page.
// The undo-move harness runs editor functions with drawing stubbed. The frame, selection nodes and CSS fetch
// are stand-ins. Real focus, the native dialog and pagination need a browser.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bindPrintSite, printSiteHtml } from '../../../app/src/print-site.js';
import * as preview from '../../../app/src/preview-return.js';
import { editor } from './undo-move.mjs';

function returnToWriting() {
  const { keep, give, textRange } = preview;
  const sel = { sid: 's', bid: 'text' }, calls = [];
  const a = { length: 5 }, b = { length: 4 };
  const root = { innerHTML: '<p>Fresh<b>text</b></p>', childNodes: [{ childNodes: [a, { childNodes: [b] }] }] };
  const left = { html: root.innerHTML, anchor: [0, 1, 0], anchorOffset: 3, focus: [0, 0], focusOffset: 1 };
  const ed = { has: () => true, select: () => calls.push('block'), write: (sid, bid) => {
    const range = textRange(root, left);
    if (!range) return false;
    calls.push([sid, bid, ...range]);
    return true;
  } };
  const kept = keep({ sel, editing: { ...sel } });
  give(kept, ed);
  assert.deepEqual(calls.pop(), ['s', 'text', b, 3, a, 1], 'backwards range across formatting');
  left.focus = left.anchor;
  left.focusOffset = 3;
  give(kept, ed);
  assert.deepEqual(calls.pop(), ['s', 'text', b, 3, b, 3], 'collapsed caret');
  assert.equal(textRange(root, { ...left, focusOffset: 7 }), null);
  assert.equal(textRange(root, { ...left, anchor: [9] }), null);
  root.innerHTML = '<p>Changed</p>';
  give(kept, ed);
  assert.deepEqual(calls, ['block'], 'changed text falls back to selecting the block');
  calls.length = 0;
  give(kept, { ...ed, shown: () => false });
  give(kept, { ...ed, has: () => false });
  assert.deepEqual(calls, [], 'no writing into a hidden or removed block');
  root.innerHTML = left.html;
  for (const editing of [null, { ...sel, soft: true }, { ...sel, sid: 'another' }]) {
    calls.length = 0;
    give(keep({ sel, editing }), ed);
    assert.deepEqual(calls, ['block'], 'picking or leaving a block must not reopen writing');
  }
}

// Like undo-move, use the editor's actual handler without booting its canvas.
function printShortcut() {
  const source = readFileSync(new URL('../../../app/src/editor.js', import.meta.url), 'utf8');
  const handler = source.match(/^function onBarKey\([^]*?^}/m)[0];
  let inPreview = false;
  const clicks = [], doc = { body: { classList: { contains: name => inPreview && name === 'is-preview' } } };
  const key = new Function('document', '$', 'siteStyles', `return ${handler}`)(doc, id => ({ click: () => clicks.push(id) }), { hidden: true });
  const press = extra => {
    let held = false;
    key({ code: 'KeyP', preventDefault() { held = true; }, ...extra });
    return held;
  };
  assert.equal(press({ metaKey: true }), false);
  inPreview = true;
  assert.equal(press({}), false);
  assert.equal(press({ ctrlKey: true, altKey: true }), false);
  assert.equal(press({ metaKey: true }), true);
  assert.equal(press({ ctrlKey: true }), true);
  assert.equal(press({ metaKey: true, repeat: true }), true);
  assert.equal(press({ metaKey: true, shiftKey: true }), true);
  assert.deepEqual(clicks, ['print-page', 'print-page', 'preview']);
}

async function printCurrent() {
  const css = readFileSync(new URL('../../../app/src/site.css', import.meta.url), 'utf8');
  const text = { id: 'text', type: 'text', html: '<p>Old words</p>',
    layout: { desktop: { area: [3, 3, 7, 17], z: 1 }, mobile: { area: [1, 2, 5, 10], z: 1 } } };
  const section = { id: 's', rows: { desktop: 12, mobile: 12 }, gap: 11, rowGap: 11, blocks: [text] };
  const draft = { ...section, id: 'draft', hidden: true, blocks: [{ ...text, id: 'omit', html: '<p>Private draft</p>' }] };
  const e = editor({ title: 'News', sections: [section, draft] }), snapshot = () => JSON.stringify(e.model());
  const button = () => ({ style: {}, setAttribute() {}, removeAttribute() {}, focus() {},
    addEventListener(type, run) { this[type] = run; } });
  const page = button(), site = button(), frames = [], failures = [];
  const doc = {
    getElementById: id => ({ 'print-page': page, 'print-site': site })[id],
    querySelector: () => frames.find(f => f.isConnected),
    createElement: () => ({ ...button(), contentDocument: { images: [], defaultView: { setTimeout() {} } },
      contentWindow: { ...button(), prints: 0, print() { this.prints++; } }, remove() { this.isConnected = false; } }),
    body: { append(f) { f.isConnected = true; frames.push(f); } },
  };
  const before = { document: globalThis.document, fetch: globalThis.fetch };
  try {
    globalThis.document = doc;
    globalThis.fetch = async url => { assert.equal(url, 'src/site.css'); return new Response(css); };
    const leave = bindPrintSite({ read: e.model, told() {}, failed: t => failures.push(t) });
    assert.equal(typeof page.click, 'function', 'Preview needs its own Print page command');
    const html = readFileSync(new URL('../../../app/index.html', import.meta.url), 'utf8');
    assert.match(html, /<button id="print-page"[^>]*>Print page<\/button>/);
    // Changes after binding, before pressing Print. The page has not been saved.
    const initial = snapshot(), pick = { sid: 's', bid: 'text' }, words = '<p>Fresh <strong>words</strong></p>';
    e.select(pick);
    e.edit({ ...pick, before: initial, marks: [], area: text.layout.desktop.area, ce: { innerHTML: words, contains: () => false } });
    const written = snapshot();
    e.openPosition('s', ['text']);
    assert.deepEqual(text.layout.desktop.area, [3, 4, 7, 18]);
    const placed = snapshot();
    await page.click();
    await page.click(); // while the first frame is still loading
    assert.equal(frames.length, 1, 'a second press must not replace the pending print');
    const [frame] = frames;
    assert.ok(frame.srcdoc === printSiteHtml([e.model()], css), 'the frame must contain the current one-page print render');
    assert.ok(frame.srcdoc.includes(words) && !frame.srcdoc.includes('Private draft'));
    assert.equal(frame.contentWindow.prints, 0);
    await frame.load();
    assert.equal(frame.contentWindow.prints, 1);
    frame.contentWindow.afterprint();
    assert.equal(frame.isConnected, false);
    assert.equal(snapshot(), placed);
    assert.equal(e.undoStack.length, 2);
    e.undo(); assert.equal(snapshot(), written);
    e.undo(); assert.equal(snapshot(), initial);
    e.redo(); e.redo(); assert.equal(snapshot(), placed);
    await page.click();
    leave();
    await frames[1].load();
    assert.equal(frames[1].contentWindow.prints, 0, 'leaving Preview cancels a pending print');
    assert.deepEqual(failures, []);
    const pending = page.click();
    leave();
    await pending;
    assert.equal(frames.length, 2, 'leaving before styles arrive prevents a late print');
    globalThis.fetch = async () => new Response('', { status: 503 });
    await page.click();
    assert.equal(frames.length, 2);
    assert.equal(failures.length, 1, 'stylesheet failure is reported instead of printing unstyled pages');
  } finally {
    globalThis.fetch = before.fetch;
    if (before.document === undefined) delete globalThis.document; else globalThis.document = before.document;
  }
}

export default async ({ errors }) => {
  for (const check of [returnToWriting, printShortcut, printCurrent]) {
    try { await check(); } catch (err) { errors.push(`preview-print: ${check.name}: ${err.stack}`); }
  }
};
