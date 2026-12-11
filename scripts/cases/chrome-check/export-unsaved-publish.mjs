// Export → Whole site → Publish and include while the open page, made in this browser, has unsaved changes (export-dialog.js,
// editor.js; ours, not read on the oracle). The dialog says Export saves them first; Export without them takes that line
// away and leaves the page unsaved and Not Published. Publish and include saves the page (Save goes dark), puts that version
// in the zip and marks it Published, and the result says both. A reload then opens the same version, Published, with no
// Restore bar: the zip, the mark and the page agree. A save the browser refuses (storage full) stops the export: no zip, the
// page stays Not Published, and the result says so. At 1440 and 390. Downloads are caught at the anchor's click, so no file
// lands on disk.
import { BASE } from '../../lib/base.mjs';

export default async ({ S, evalJs, goto, waitFor, viewport, pause, browser, cleanStart, add, capture }) => {
  const read = (js) => evalJs(S, `(() => { ${js} })()`);
  const click = (selector) => read(`const t = document.querySelector(${JSON.stringify(selector)}); t?.click(); return !!t;`);
  const page = (search) => waitFor(S, `window.fe && location.search === ${JSON.stringify(search)}`, 12);
  const makePage = (title, search) => {
    click('#pages-toggle');
    click('#page-list [data-new]');
    click('#page-list [data-starter="blank"]');
    browser(S, 'fill', '.pl-name', title);
    click('.pl-create');
    page(search);
  };
  // Downloads caught at the anchor's click: the name and bytes, never a file on disk.
  const catchDownloads = () => read(`window.__saved = []; window.__anchorClick ??= HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function () {
      if (!this.download) return window.__anchorClick.call(this);
      const row = { name: this.download, bytes: null }; window.__saved.push(row);
      fetch(this.href).then((r) => r.arrayBuffer()).then((b) => { row.bytes = new Uint8Array(b); });
    };
    for (const k of Object.keys(localStorage)) if (/export|site-address|url-mappings/.test(k)) localStorage.removeItem(k);
    return 1;`);
  const openExport = () => { click('#pages-toggle'); click('#page-list [data-export]'); waitFor(S, "!document.getElementById('export-dialog').hidden", 8); };
  const dialog = () => read(`const n = document.getElementById('export-unsaved'), inner = document.querySelector('#export-dialog .export-box');
    return JSON.stringify({ open: !document.getElementById('export-dialog').hidden, unsaved: !!n && !n.hidden, line: n?.textContent ?? null,
      include: document.getElementById('export-made-include')?.checked ?? null, fits: !!inner && inner.scrollWidth <= inner.clientWidth && inner.getBoundingClientRect().right <= innerWidth });`);
  // Press Export; Export anyway if the check asks; wait for the result line.
  const exportGo = () => {
    read("window.__saved = []; return 1");
    click('#export-go');
    waitFor(S, "!!document.querySelector('.export-check') || ['saved', 'failed', 'stopped'].includes(document.getElementById('export-result').dataset.state)", 30);
    click('.export-check [data-ec="go"]');
    waitFor(S, "['saved', 'failed', 'stopped'].includes(document.getElementById('export-result').dataset.state) && (window.__saved || []).every((s) => s.bytes)", 60);
  };
  const result = () => read(`const r = document.getElementById('export-result');
    return JSON.stringify({ state: r.dataset.state || 'idle', head: r.querySelector('.export-result-head')?.textContent ?? '', more: r.querySelector('.export-result-more')?.textContent ?? '',
      saved: (window.__saved || []).map((s) => s.name) });`);
  // The made page's file in the saved zip: its section ids, or null when the zip has no such file.
  const zipSections = (file) => read(`const b = window.__saved?.[0]?.bytes; if (!b) return JSON.stringify(null);
    const v = new DataView(b.buffer, b.byteOffset), dec = new TextDecoder();
    let at = 0;
    while (at + 30 <= b.length && v.getUint32(at, true) === 0x04034b50) {
      const size = v.getUint32(at + 18, true), n = v.getUint16(at + 26, true), x = v.getUint16(at + 28, true);
      const name = dec.decode(b.subarray(at + 30, at + 30 + n));
      if (name === ${JSON.stringify(file)}) {
        const doc = new DOMParser().parseFromString(dec.decode(b.subarray(at + 30 + n + x, at + 30 + n + x + size)), 'text/html');
        return JSON.stringify([...doc.querySelectorAll('section[data-section-id]')].map((s) => s.dataset.sectionId));
      }
      at += 30 + n + x + size;
    }
    return JSON.stringify(null);`);
  const state = () => read(`const m = JSON.parse(localStorage.getItem('fluid-editor:pages:v1') || '[]');
    return JSON.stringify({ sections: fe.model.sections.map((s) => s.id), dirty: fe.isDirty(), save: document.getElementById('save').disabled ? 'off' : 'on',
      status: document.getElementById('page-state').textContent, restore: !!document.querySelector('.draft-bar'), published: m.map((p) => [p.name, !!p.published]) });`);

  for (const [width, height] of [[1440, 900], [390, 844]]) {
    const row = (name, ok, detail) => add(`export unsaved made page (${width}): ${name}`, ok, JSON.stringify(detail));
    viewport(S, width, height);
    cleanStart(S, BASE);
    goto(S, `${BASE}/index.html`); page('');
    await pause(400);
    makePage('Our Bakery', '?page=our-bakery');
    catchDownloads();
    if (width === 390) read("fe.setBp('mobile'); return 1");
    // An edit the author has not saved: a new section, one undo step, kept as a draft as every edit is.
    const added = read('return fe.addSection()');
    const edited = state();

    // The dialog says Export saves the page first; Export without them takes the line away, Publish and include brings it back.
    openExport();
    const shown = dialog();
    click('#export-made-leave');
    const leaving = dialog();
    click('#export-made-include');
    const back = dialog();
    row('with unsaved changes the dialog says Export site saves them first, only with Publish and include', edited.dirty && edited.status === 'Page · Not Published'
      && shown.unsaved && shown.line === 'Our Bakery has changes you have not saved. Export site saves them first.' && shown.include && shown.fits
      && !leaving.unsaved && back.unsaved, { edited, shown, leaving, back });
    await capture?.(width, 'unsaved-dialog');

    // Export without them: the zip goes without the page; it stays unsaved and Not Published.
    click('#export-made-leave');
    exportGo();
    const without = { ...result(), now: state(), file: zipSections('our-bakery.html') };
    row('Export without them saves nothing and publishes nothing: the page stays unsaved and Not Published', without.state === 'saved' && without.file === null
      && without.now.dirty && without.now.save === 'on' && without.now.status === 'Page · Not Published' && JSON.stringify(without.now.published) === '[["our-bakery",false]]', without);

    // Publish and include: the page is saved first, the zip holds that version, and it is marked Published.
    openExport();
    exportGo();
    const done = { ...result(), now: state(), file: zipSections('our-bakery.html') };
    row('Publish and include saves the page first: Save goes dark and the page is Published', done.state === 'saved' && !done.now.dirty && done.now.save === 'off'
      && done.now.status === 'Page · Published' && JSON.stringify(done.now.published) === '[["our-bakery",true]]', done.now);
    row("the zip holds the saved version, and the result says it was saved first and is Published", Array.isArray(done.file) && done.file.includes(added)
      && JSON.stringify(done.file) === JSON.stringify(done.now.sections)
      && done.more.includes('Your changes to Our Bakery were saved first.') && done.more.includes('Our Bakery is marked Published.')
      && !/llms\.txt|sitemap|styles kept|KB \(/.test(`${done.head} ${done.more}`), done);
    await capture?.(width, 'unsaved-exported');

    // A reload opens the version the zip holds, Published, with no Restore bar.
    read('HTMLAnchorElement.prototype.click = window.__anchorClick; return 1');
    goto(S, `${BASE}/index.html?page=our-bakery`); page('?page=our-bakery');
    await pause(600);
    const reloaded = state();
    row('after a reload the page is the version in the zip, Published, with no Restore bar', JSON.stringify(reloaded.sections) === JSON.stringify(done.file)
      && reloaded.sections.includes(added) && !reloaded.dirty && reloaded.save === 'off' && !reloaded.restore && reloaded.status === 'Page · Published', { reloaded, zip: done.file });
    await capture?.(width, 'unsaved-reloaded');

    // A save the browser refuses: no zip, nothing marked Published, and the result says so.
    makePage('Book Swap', '?page=book-swap');
    catchDownloads();
    if (width === 390) read("fe.setBp('mobile'); return 1");
    read('fe.addSection(); return 1');
    openExport();
    read(`window.__setItem = Storage.prototype.setItem;
      Storage.prototype.setItem = function (k, v) { if (String(k).startsWith('fluid-editor:') && !/export|site-address|url-mappings/.test(k)) throw new DOMException('full', 'QuotaExceededError'); return window.__setItem.call(this, k, v); };
      return 1;`);
    exportGo();
    read('Storage.prototype.setItem = window.__setItem; return 1');
    const refused = { ...result(), now: state() };
    row('a save the browser refuses stops the export: no zip, still Not Published, and the result says so', refused.state === 'stopped' && !refused.saved.length
      && refused.head.startsWith('Not exported: your changes to Book Swap could not be saved in this browser, so nothing was exported or marked Published.')
      && refused.now.status === 'Page · Not Published' && refused.now.dirty
      && JSON.stringify(refused.now.published) === '[["our-bakery",true],["book-swap",false]]', refused);
    await capture?.(width, 'unsaved-refused');
    read('HTMLAnchorElement.prototype.click = window.__anchorClick; return 1');
  }
  read('localStorage.clear(); return 1');
};
