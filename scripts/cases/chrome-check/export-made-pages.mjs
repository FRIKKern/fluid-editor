// Export → Whole site with pages made in this browser (export-dialog.js, export-site.js, page-list.js; ours, not read on the
// oracle). With no made page the dialog is as it was. Two made pages (Garden Club, Book Swap), the demo linking to both and
// to /pricing (no such page, so the Before you export check always asks): the dialog names them with Publish and include
// (checked) and Export without them, one Tab stop between them with arrows inside; the working status shows only once
// the check's Export anyway is pressed; Export without them saves a zip without them and the result says so; an export
// that fails partway shows the plain failure and leaves them Not Published; Publish and include saves a zip holding them,
// the demo's link to Garden Club naming garden-club.html, which is in the zip, and marks them Published, so the dialog
// is as it was again. At 1440 and 390 (the shell is light only). Downloads are caught at the anchor's click.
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
  const area = (a) => ({ area: a, justify: 'center', align: 'center' });
  const button = (id, label, href, row) => ({ id, type: 'button', label, href, layout: { desktop: area([row, 3, row + 2, 9]), mobile: area([row, 2, row + 2, 8]) } });
  const fixture = {
    version: 1, title: 'How Fluid Engine works', header: { title: 'Your Site Title', nav: [{ label: 'About' }] },
    sections: [{ id: 's', theme: '', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 10, mobile: 10 }, blocks: [
      button('b', 'Garden Club', '/garden-club', 1), button('c', 'Book Swap', '/book-swap', 4), button('d', 'Pricing', '/pricing', 7),
    ] }],
  };
  // The dialog as a keyboard and a screen reader meet it.
  const dialog = () => read(`const $ = (id) => document.getElementById(id), box = $('export-made'), a = document.activeElement;
    const inner = document.querySelector('#export-dialog .export-box');
    return JSON.stringify({ open: !$('export-dialog').hidden, made: !!box && !box.hidden, list: $('export-made-list')?.textContent ?? null,
      legend: box?.querySelector('legend')?.textContent ?? null, include: $('export-made-include')?.checked ?? null, leave: $('export-made-leave')?.checked ?? null,
      focus: a?.id || a?.className || a?.tagName, fits: !!inner && inner.scrollWidth <= inner.clientWidth && inner.getBoundingClientRect().right <= innerWidth });`);
  const tabRing = (n) => { const out = []; for (let i = 0; i < n; i++) { browser(S, 'press', 'Tab'); out.push(dialog().focus); } return out; };
  const openExport = () => { click('#pages-toggle'); click('#page-list [data-export]'); waitFor(S, "!document.getElementById('export-dialog').hidden", 8); };
  // The states the result line took, the last export's result cleared (idle) left out.
  const states = () => read(`return JSON.stringify((window.__states || []).filter((s) => s.state !== 'idle'));`);
  const result = () => read(`const r = document.getElementById('export-result');
    return JSON.stringify({ state: r.dataset.state || 'idle', head: r.querySelector('.export-result-head')?.textContent ?? '', more: r.querySelector('.export-result-more')?.textContent ?? '',
      alert: document.getElementById('export-alert').textContent, saved: window.__saved.map((s) => s.name) });`);
  // Press Export: record every state the result line takes and whether the check's dialog was open then.
  const exportGo = () => {
    read(`window.__saved = []; window.__states = []; const r = document.getElementById('export-result');
      window.__watch?.disconnect();
      window.__watch = new MutationObserver(() => window.__states.push({ state: r.dataset.state || 'idle', check: !!document.querySelector('.export-check') }));
      window.__watch.observe(r, { attributes: true, attributeFilter: ['data-state'] }); return 1;`);
    click('#export-go');
    waitFor(S, "!!document.querySelector('.export-check') || ['saved', 'failed', 'stopped'].includes(document.getElementById('export-result').dataset.state)", 30);
  };
  const waitDone = () => waitFor(S, "['saved', 'failed', 'stopped'].includes(document.getElementById('export-result').dataset.state) && window.__saved.every((s) => s.bytes)", 60);
  // The saved zip's stored entries: names, and the demo page's links by block id.
  const zip = () => read(`const b = window.__saved[0]?.bytes; if (!b) return JSON.stringify({ files: [] });
    const v = new DataView(b.buffer, b.byteOffset), dec = new TextDecoder(), files = {};
    let at = 0;
    while (at + 30 <= b.length && v.getUint32(at, true) === 0x04034b50) {
      const size = v.getUint32(at + 18, true), n = v.getUint16(at + 26, true), x = v.getUint16(at + 28, true);
      const name = dec.decode(b.subarray(at + 30, at + 30 + n)); files[name] = dec.decode(b.subarray(at + 30 + n + x, at + 30 + n + x + size)); at += 30 + n + x + size;
    }
    const demo = Object.keys(files).find((k) => /how-fluid-engine-works/.test(k) && k.endsWith('.html'));
    const doc = new DOMParser().parseFromString(files[demo] || '', 'text/html');
    const href = (id) => doc.querySelector('.fe-block[data-block-id="' + id + '"] a')?.getAttribute('href') ?? null;
    return JSON.stringify({ files: Object.keys(files), demo, garden: href('b'), swap: href('c'), gardenTitle: /<title>[^<]*Garden Club/.test(files['garden-club.html'] || '') });`);
  const status = () => read(`const m = JSON.parse(localStorage.getItem('fluid-editor:pages:v1') || '[]'); return JSON.stringify(m.map((p) => [p.name, !!p.published]));`);

  for (const [width, height] of [[1440, 900], [390, 812]]) {
    const row = (name, ok, detail) => add(`export made pages (${width}): ${name}`, ok, JSON.stringify(detail));
    viewport(S, width, height);
    cleanStart(S, BASE);
    goto(S, `${BASE}/index.html`); page('');
    await pause(400);
    read(`fe.select(null); window.__saved = []; window.__anchorClick = HTMLAnchorElement.prototype.click;
      HTMLAnchorElement.prototype.click = function () {
        if (!this.download) return window.__anchorClick.call(this);
        const row = { name: this.download, bytes: null }; window.__saved.push(row);
        fetch(this.href).then((r) => r.arrayBuffer()).then((b) => { row.bytes = new Uint8Array(b); });
      };
      for (const k of Object.keys(localStorage)) if (/export|site-address|url-mappings/.test(k)) localStorage.removeItem(k);
      return 1;`);

    // Empty state: no made page, the dialog as it was (the same Tab ring as export-dialog.mjs reads).
    openExport();
    const empty = dialog(), emptyRing = tabRing(6);
    row('no made page: no made-pages choice, the Tab ring is unchanged', !empty.made && empty.focus === 'export-pick-site'
      && emptyRing.join() === 'export-address,export-folders-each,export-mappings,ps-cancel,export-go,export-pick-site', { empty, emptyRing });
    await capture?.(width, 'empty');
    browser(S, 'press', 'Escape');

    makePage('Garden Club', '?page=garden-club');
    const before = read("return document.getElementById('page-state').textContent");
    makePage('Book Swap', '?page=book-swap');
    click('#pages-toggle'); click('#page-list [data-page=""]'); page('');
    if (width === 390) read("fe.setBp('mobile'); return 1");
    read(`fe.load(${JSON.stringify(fixture)}); fe.select(null); window.__saved = []; window.__anchorClick ??= HTMLAnchorElement.prototype.click;
      HTMLAnchorElement.prototype.click = function () {
        if (!this.download) return window.__anchorClick.call(this);
        const row = { name: this.download, bytes: null }; window.__saved.push(row);
        fetch(this.href).then((r) => r.arrayBuffer()).then((b) => { row.bytes = new Uint8Array(b); });
      };
      for (const k of Object.keys(localStorage)) if (/export|site-address|url-mappings/.test(k)) localStorage.removeItem(k);
      return 1;`);

    // The dialog names the made pages; Publish and include is checked; one Tab stop for the pair, arrows move inside.
    openExport();
    const shown = dialog();
    row('the dialog lists the made pages not yet published, Publish and include checked', before === 'Page · Not Published' && shown.made
      && shown.legend === 'Made in this browser, not published' && shown.list === 'Garden Club, Book Swap' && shown.include && !shown.leave && shown.fits, { before, shown });
    const ring = tabRing(7);
    row('Tab order: the choice, Publish and include, address, folders, mappings, Cancel, Export, round again',
      ring.join() === 'export-made-include,export-address,export-folders-each,export-mappings,ps-cancel,export-go,export-pick-site', ring);
    browser(S, 'press', 'Tab');
    browser(S, 'press', 'ArrowDown');
    const moved = dialog();
    browser(S, 'press', 'Tab'); browser(S, 'press', 'Shift+Tab');
    const backTo = dialog();
    row('ArrowDown picks Export without them; Shift+Tab comes back to the checked one', moved.leave && !moved.include && moved.focus === 'export-made-leave'
      && backTo.focus === 'export-made-leave', { moved, backTo });
    await capture?.(width, 'dialog');

    // Export without them: the check asks (the /pricing link, and Book Swap left out); no working status while it asks.
    exportGo();
    const asking = { ...result(), rows: read("return JSON.stringify([...document.querySelectorAll('.export-check .ec-what')].map((r) => r.textContent))"), states: states() };
    row('Export without them: the check names the links to left-out pages, and no working status shows while it asks',
      asking.state === 'idle' && !asking.states.some((s) => s.state === 'busy')
        && asking.rows.some((r) => r.includes('/garden-club goes to Garden Club, made in this browser and not published. This export leaves it out.'))
        && asking.rows.some((r) => r.includes('/pricing is not a page')), asking);
    await capture?.(width, 'check-asking');
    click('.export-check [data-ec="go"]');
    waitDone();
    const without = { ...result(), states: states(), zip: zip(), status: status() };
    row('the working status shows only after Export anyway', without.states[0]?.state === 'busy' && !without.states[0].check
      && without.states.at(-1)?.state === 'saved', without.states);
    row('the result names the pages left out, and the zip goes without them',
      without.head.endsWith('· left out Garden Club and Book Swap, made in this browser and not published') && /^Holds How Fluid Engine works, .* and Page Not Found\./.test(without.more) && !without.more.includes('left out')
        && !without.zip.files.includes('garden-club.html') && !without.zip.files.includes('book-swap.html') && without.zip.files.length > 0
        && JSON.stringify(without.status) === '[["garden-club",false],["book-swap",false]]', without);
    await capture?.(width, 'saved-without');

    // Error state: an export that fails partway (the zip made, its save refused) shows the plain failure; nothing is published.
    openExport();
    read(`window.__createUrl = URL.createObjectURL; URL.createObjectURL = () => { throw new Error('The disk is full'); }; return 1;`);
    exportGo();
    click('.export-check [data-ec="go"]');
    waitFor(S, "['saved', 'failed', 'stopped'].includes(document.getElementById('export-result').dataset.state)", 60);
    read('URL.createObjectURL = window.__createUrl; return 1;');
    const failed = { ...result(), status: status() };
    row('an export that fails partway says so plainly and leaves the made pages Not Published', failed.state === 'failed'
      && failed.alert === 'Export failed: The disk is full. Nothing was saved.' && JSON.stringify(failed.status) === '[["garden-club",false],["book-swap",false]]', failed);
    await capture?.(width, 'failed');

    // Publish and include: the zip holds both pages, the link to Garden Club names its file, and they are marked Published.
    openExport();
    const again = dialog();
    exportGo();
    const asked = { ...result(), rows: read("return JSON.stringify([...document.querySelectorAll('.export-check .ec-what')].map((r) => r.textContent))"), states: states() };
    click('.export-check [data-ec="go"]');
    waitDone();
    const included = { ...result(), states: states(), zip: zip(), status: status() };
    row('Publish and include: the check asks only about /pricing, and the status waits for Export anyway', again.made && again.include
      && asked.state === 'idle' && asked.rows.length === 1 && asked.rows[0].includes('/pricing') && included.states[0]?.state === 'busy' && !included.states[0].check, { again, asked, states: included.states });
    row('the zip holds the made pages and the link to Garden Club resolves to a file in it',
      included.zip.files.includes('garden-club.html') && included.zip.files.includes('book-swap.html') && included.zip.gardenTitle
        && included.zip.garden === 'garden-club.html' && included.zip.swap === 'book-swap.html' && included.zip.files.includes(included.zip.garden), included.zip);
    row('the result names what the zip holds and that the made pages are Published, in plain words', included.state === 'saved' && /· 8 pages$/.test(included.head)
      && !included.head.includes('left out') && /^Holds How Fluid Engine works, About, Contact, Home, Services, Garden Club, Book Swap and Page Not Found\./.test(included.more)
      && included.more.includes('Garden Club and Book Swap are marked Published.') && !/llms\.txt|styles kept|KB \(/.test(included.more)
      && JSON.stringify(included.status) === '[["garden-club",true],["book-swap",true]]', included);
    await capture?.(width, 'saved-included');

    // Published now: the dialog is as it was, and Garden Club's status line reads Published.
    openExport();
    const after = dialog();
    browser(S, 'press', 'Escape');
    row('once published, the dialog has no made-pages choice', after.open && !after.made, after);
    read('HTMLAnchorElement.prototype.click = window.__anchorClick; return 1');
    click('#save'); waitFor(S, '!fe.isDirty()', 12);
    click('#pages-toggle'); click('#page-list [data-page="garden-club"]'); page('?page=garden-club');
    const published = read("return document.getElementById('page-state').textContent");
    row("a published made page's status line reads Page · Published", published === 'Page · Published', published);
  }
  read('localStorage.clear(); return 1');
};
