// Node: drive the real print command and compare the frame's complete source with Print Site for one page.
// The undo-move harness runs editor functions with drawing stubbed. The frame, selection nodes and CSS fetch
// are stand-ins. Real focus, the native dialog and pagination need a browser.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bindPrintSite, printSiteHtml } from '../../../app/src/print-site.js';
import { keep, give } from '../../../app/src/preview-return.js';
import { keepAddress } from '../../../app/src/export-sitemap.js';
import { keepFolders } from '../../../app/src/export-folders.js';
import { keyFor } from '../../../app/src/model-key.js';
import { sitePages, keepMade } from '../../../app/src/page-list.js';
import { editor } from './undo-move.mjs';

function returnToBlock() {
  const sel = { sid: 's', bid: 'text' }, calls = [];
  const ed = { has: () => true, select: () => calls.push('block'), write: () => calls.push('write') };
  const kept = keep({ sel, editing: { ...sel } });
  give(kept, { ...ed, shown: () => false });
  give(kept, { ...ed, has: () => false });
  assert.deepEqual(calls, [], 'no writing into a hidden or removed block');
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
  const button = () => ({ style: {}, setAttribute(k, v) { this[k] = v; }, removeAttribute(k) { delete this[k]; }, focus() {},
    addEventListener(type, run) { this[type] = run; } });
  const page = button(), site = button(), frames = [], failures = [];
  const doc = {
    getElementById: id => ({ 'print-page': page, 'print-site': site, 'page-file-note': {} })[id],
    querySelector: () => frames.find(f => f.isConnected),
    createElement: () => ({ ...button(), contentDocument: { images: [], defaultView: { setTimeout() {} } },
      contentWindow: { ...button(), prints: 0, print() { this.prints++; } }, remove() { this.isConnected = false; } }),
    body: { append(f) { f.isConnected = true; frames.push(f); } },
  };
  const storage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage'), saved = new Map();
  const before = { document: globalThis.document, fetch: globalThis.fetch };
  try {
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
      getItem: k => saved.get(k) ?? null, setItem: (k, v) => saved.set(k, v), removeItem: k => saved.delete(k),
    } });
    globalThis.document = doc;
    globalThis.fetch = async url => { assert.equal(url, 'src/site.css'); return new Response(css); };
    const leave = bindPrintSite({ read: e.model, current: 'about', told() {}, failed: t => failures.push(t) });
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
    globalThis.fetch = async () => new Response(css);
    // Another published page already owns News. Use the same disambiguated folder as Print Site.
    for (const { name } of sitePages()) saved.set(keyFor(name), JSON.stringify({ title: name || 'News', sections: [] }));
    keepAddress('https://example.com/');
    keepFolders(true);
    await page.click();
    const published = frames.at(-1);
    assert.ok(published.srcdoc === printSiteHtml([e.model()], css, e.model(), {
      address: 'https://example.com', folders: true, names: ['news-2/index.html'],
    }), 'published Preview must use the site archive name and address');
    await site.click();
    const whole = frames.at(-1);
    assert.ok(whole.srcdoc.includes('Scan to open this page: https://example.com/news-2/'));
    assert.equal(published.isConnected, false);
    assert.equal(page.textContent, 'Print page', 'Print Site must release the displaced page command');
    assert.equal(page['aria-disabled'], undefined);
    await published.load();
    assert.equal(published.contentWindow.prints, 0);
    // Release the old site's last image while the replacement page is still waiting for CSS.
    const image = button();
    whole.contentDocument.images.push(image);
    const loadingSite = whole.load();
    assert.equal(typeof image.load, 'function', 'site must be waiting on an image');
    let releasePage;
    globalThis.fetch = () => new Promise(resolve => { releasePage = () => resolve(new Response(css)); });
    const nextPage = page.click();
    assert.equal(typeof releasePage, 'function', 'page styles must be pending');
    image.load();
    await loadingSite;
    assert.equal(whole.contentWindow.prints, 0, 'stale site printed while page styles were pending');
    assert.equal(whole.isConnected, false, 'detach the site as soon as the page command starts');
    assert.equal(frames.at(-1), whole, 'no replacement frame before styles arrive');
    globalThis.fetch = async () => new Response(css);
    releasePage();
    await nextPage;
    const replacement = frames.at(-1);
    assert.notEqual(replacement, whole);
    assert.equal(replacement.srcdoc, published.srcdoc);
    await replacement.load();
    assert.deepEqual([whole.contentWindow.prints, replacement.contentWindow.prints], [0, 1]);
    replacement.contentWindow.afterprint();

    // Reattaching a superseded frame during focus must not revive its permission to print.
    await site.click();
    const displaced = frames.at(-1);
    let duringFocus;
    displaced.contentWindow.focus = () => {
      duringFocus = page.click();
      doc.body.append(displaced);
    };
    await displaced.load();
    assert.ok(duringFocus, 'the old site reached focus');
    assert.equal(displaced.contentWindow.prints, 0, 'recheck job identity after focus');
    displaced.remove();
    await duringFocus;
    leave();

    let release;
    globalThis.fetch = () => new Promise(resolve => { release = () => resolve(new Response(css)); });
    const lateSite = site.click();
    globalThis.fetch = async () => new Response(css);
    await page.click();
    const retried = frames.at(-1);
    assert.notEqual(retried, whole);
    release();
    await lateSite;
    assert.equal(frames.at(-1), retried, 'a late site job cannot displace the newer page print');
    leave();
    keepMade([{ name: 'draft', title: 'News' }], globalThis.localStorage);
    bindPrintSite({ read: e.model, current: 'draft', told() {}, failed: t => failures.push(t) });
    await page.click();
    assert.ok(frames.at(-1).srcdoc === printSiteHtml([e.model()], css), 'an unpublished page has no public QR code');
    assert.equal(failures.length, 1);
  } finally {
    if (storage) Object.defineProperty(globalThis, 'localStorage', storage); else delete globalThis.localStorage;
    globalThis.fetch = before.fetch;
    if (before.document === undefined) delete globalThis.document; else globalThis.document = before.document;
  }
}

export default async ({ errors }) => {
  for (const check of [returnToBlock, printShortcut, printCurrent]) {
    try { await check(); } catch (err) { errors.push(`preview-print: ${check.name}: ${err.stack}`); }
  }
};
