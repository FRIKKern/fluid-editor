// The Export dialog (export-dialog.js; ours, not read on the oracle), the whole way through, by keyboard and by mouse:
// the Pages menu's Export… row opens it, its choices, Tab trap, Escape and focus return; Whole site with an address
// saves a real zip (read back here: its pages, llms.txt and a sitemap whose <loc>s stay on the address) and says so in
// plain words at the bottom of the window, never the file names inside; Whole site in one file by mouse; Cmd+K's export commands are live and two run
// with Enter; a failed export says so in an alert. Downloads are caught at the anchor's click, their bytes read back.
import { BASE } from '../../lib/base.mjs';

export default async ({ S, evalJs, goto, waitFor, viewport, pause, browser, cleanStart, add }) => {
  viewport(S, 1280, 800);
  cleanStart(S, BASE);
  goto(S, `${BASE}/index.html`);
  waitFor(S, '(() => !!window.fe)()', 20);
  await pause(600);
  // Each download's name and bytes, kept before saveFile revokes its blob address.
  evalJs(S, `(() => { fe.select(null); window.__saved = []; window.__anchorClick = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function () {
      if (!this.download) return window.__anchorClick.call(this);
      const row = { name: this.download, bytes: null }; window.__saved.push(row);
      fetch(this.href).then((r) => r.arrayBuffer()).then((b) => { row.bytes = new Uint8Array(b); });
    };
    for (const k of Object.keys(localStorage)) if (/export|site-address|url-mappings/.test(k)) localStorage.removeItem(k);
    return 1; })()`);
  const read = () => evalJs(S, `(() => { const $ = (id) => document.getElementById(id), d = $('export-dialog'), r = $('export-result');
    const box = d.querySelector('[role="dialog"]'), a = document.activeElement, rr = r.getBoundingClientRect();
    return JSON.stringify({ open: !d.hidden, modal: box.getAttribute('aria-modal'), label: $(box.getAttribute('aria-labelledby'))?.textContent,
      focus: a?.id || a?.dataset?.export !== undefined && 'export-row' || a?.className || a?.tagName,
      kind: d.querySelector('[aria-checked="true"]')?.dataset.exportKind, go: $('export-go').textContent, siteOpts: !$('export-site-options').hidden,
      state: r.dataset.state || 'idle', status: $('export-status').textContent, alert: $('export-alert').textContent, idle: r.classList.contains('is-idle'),
      shown: rr.width > 100 && rr.height > 20 && rr.bottom <= innerHeight && rr.top >= 0, saved: window.__saved.map((s) => s.name) }); })()`);
  const waitDone = () => waitFor(S, `(() => ['saved', 'failed', 'stopped'].includes(document.getElementById('export-result').dataset.state) && window.__saved.every((s) => s.bytes))()`, 60);

  // Keyboard: Pages button, Enter, End (Export…), Enter.
  evalJs(S, `(() => { document.getElementById('pages-toggle').focus(); return 1; })()`);
  browser(S, 'press', 'Enter'); await pause(200);
  browser(S, 'press', 'End'); await pause(100);
  const onRow = read();
  browser(S, 'press', 'Enter'); await pause(300);
  const opened = read();
  add('Export: the Pages menu ends with Export…, and Enter on it opens a modal dialog named Export, Whole site chosen and focused',
    onRow.focus === 'export-row' && opened.open && opened.modal === 'true' && opened.label === 'Export' && opened.kind === 'site'
      && opened.focus === 'export-pick-site' && opened.go === 'Export site' && opened.siteOpts, JSON.stringify({ onRow, opened }));

  // The choices are a radio group: ArrowDown moves the choice and the button's words; Whole site's options hide for others.
  browser(S, 'press', 'ArrowDown'); await pause(100);
  const one = read();
  browser(S, 'press', 'End'); await pause(100);
  const pageFile = read();
  browser(S, 'press', 'ArrowUp');
  const md = read();
  browser(S, 'press', 'Home'); await pause(100);
  const home = read();
  add('Export: arrows, Home and End move the choice; the primary button says what it saves; site options only for Whole site',
    one.kind === 'onefile' && one.focus === 'export-pick-onefile' && one.go === 'Export one file' && !one.siteOpts
      && pageFile.kind === 'pagefile' && pageFile.go === 'Download page file' && md.kind === 'md' && md.go === 'Export Markdown' && home.kind === 'site' && home.siteOpts, JSON.stringify({ one, pageFile, md, home }));

  // Tab goes round inside: the choice, address, folders, mappings, Cancel, Export, then the choice again; Shift+Tab back.
  const ring = [];
  for (let i = 0; i < 6; i++) { browser(S, 'press', 'Tab'); ring.push(read().focus); }
  browser(S, 'press', 'Shift+Tab');
  const backOne = read().focus;
  add('Export: Tab goes round the dialog and never leaves it; Shift+Tab goes back',
    JSON.stringify(ring) === JSON.stringify(['export-address', 'export-folders-each', 'export-mappings', 'ps-cancel', 'export-go', 'export-pick-site']) && backOne === 'export-go',
    JSON.stringify({ ring, backOne }));

  // Escape closes it and gives the focus back to the Pages button.
  browser(S, 'press', 'Escape'); await pause(200);
  const escaped = read();
  add('Export: Escape closes the dialog, saves nothing, and the focus goes back to the Pages button',
    !escaped.open && escaped.focus === 'pages-toggle' && escaped.state === 'idle' && !escaped.saved.length, JSON.stringify(escaped));

  // A bad address is named under its box and the dialog stays; a good one and Enter save the zip.
  browser(S, 'press', 'Enter'); await pause(200);
  browser(S, 'press', 'End'); browser(S, 'press', 'Enter'); await pause(300);
  browser(S, 'fill', '#export-address', 'ftp://example.com');
  browser(S, 'press', 'Enter'); await pause(200);
  const bad = evalJs(S, `(() => JSON.stringify({ open: !document.getElementById('export-dialog').hidden, invalid: document.getElementById('export-address').getAttribute('aria-invalid'), why: document.getElementById('export-address-why').textContent, focus: document.activeElement.id }))()`);
  add('Export: an address that is not http(s) is refused in words under the box, the dialog stays open on it',
    bad.open && bad.invalid === 'true' && /http:\/\/ or https:\/\//.test(bad.why) && bad.focus === 'export-address', JSON.stringify(bad));
  browser(S, 'fill', '#export-address', 'https://example.com/shop');
  // Both presses arrive in one turn, before the first can finish loading the page names.
  evalJs(S, `(() => {
    const address = document.getElementById('export-address');
    for (let i = 0; i < 2; i++) address.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    return 1;
  })()`);
  waitDone();
  const zipDone = read();
  add('Export: Whole site by keyboard closes the dialog and shows "Saved your-site-title.zip · 6 pages" and "a page list for search engines" in a status line, no file names, the focus back on Pages',
    !zipDone.open && zipDone.state === 'saved' && !zipDone.idle && zipDone.shown && /^Saved your-site-title\.zip · \d+ pages(?!,)/.test(zipDone.status)
      && zipDone.status.includes('a page list for search engines') && !/llms\.txt|sitemap|styles kept/.test(zipDone.status)
      && !zipDone.alert && zipDone.focus === 'pages-toggle' && JSON.stringify(zipDone.saved) === '["your-site-title.zip"]', JSON.stringify(zipDone));
  add('Export: two Enter presses while loading page names save one zip',
    zipDone.saved.length === 1, JSON.stringify(zipDone.saved));

  // The zip itself: stored entries read back; pages, llms.txt, sitemap.xml; every <loc> on the address; no link leaves the root.
  const zip = evalJs(S, `(() => { const b = window.__saved[0].bytes, v = new DataView(b.buffer), dec = new TextDecoder(), files = {};
    let at = 0;
    while (at + 30 <= b.length && v.getUint32(at, true) === 0x04034b50) {
      const size = v.getUint32(at + 18, true), n = v.getUint16(at + 26, true), x = v.getUint16(at + 28, true);
      files[dec.decode(b.subarray(at + 30, at + 30 + n))] = b.subarray(at + 30 + n + x, at + 30 + n + x + size); at += 30 + n + x + size;
    }
    const text = (n) => (files[n] ? dec.decode(files[n]) : '');
    const locs = [...text('sitemap.xml').matchAll(/<loc>([^<]*)<\\/loc>/g)].map((m) => m[1]);
    const html = Object.keys(files).filter((n) => n.endsWith('.html'));
    const escapes = html.flatMap((n) => [...text(n).matchAll(/\\s(?:href|src)="(\\.\\.\\/[^"]*)"/g)].map((m) => n + ' ' + m[1]));
    return JSON.stringify({ pk: b[0] === 0x50 && b[1] === 0x4b, names: Object.keys(files), locs, escapes, llms: text('llms.txt').slice(0, 40) }); })()`);
  add('Export: the saved file is a real zip with index.html, llms.txt, robots.txt and sitemap.xml, every <loc> on https://example.com/shop and no link above the root',
    zip.pk && ['index.html', 'llms.txt', 'robots.txt', 'sitemap.xml'].every((n) => zip.names.includes(n)) && zip.locs.length > 3
      && zip.locs.every((l) => l.startsWith('https://example.com/shop/')) && !zip.escapes.length && zip.llms.startsWith('# '), JSON.stringify(zip));

  // Mouse: Pages, Export…, Whole site in one file, Export one file.
  browser(S, 'click', '#pages-toggle'); await pause(200);
  evalJs(S, `(() => { document.querySelector('#page-list [data-export]').scrollIntoView({ block: 'nearest' }); return 1; })()`); // the list scrolls in a short window
  browser(S, 'click', '#page-list [data-export]'); await pause(300);
  browser(S, 'click', '#export-pick-onefile'); await pause(100);
  const pickedOne = read();
  browser(S, 'click', '#export-go');
  waitDone();
  const oneDone = read();
  const oneHead = evalJs(S, `(() => new TextDecoder().decode(window.__saved.at(-1).bytes.subarray(0, 15)))()`);
  add('Export: by mouse, Whole site in one file saves your-site-title.html and says "Saved your-site-title.html · 5 pages in one file"',
    pickedOne.kind === 'onefile' && pickedOne.go === 'Export one file' && oneDone.state === 'saved' && /^Saved your-site-title\.html · \d+ pages in one file/.test(oneDone.status)
      && oneDone.saved.at(-1) === 'your-site-title.html' && /^<!doctype html/i.test(oneHead), JSON.stringify({ pickedOne, oneDone, oneHead }));

  // Dismiss empties the line; its regions stay in the page for the next one.
  browser(S, 'click', '#export-result-close'); await pause(100);
  const dismissed = read();
  add('Export: Dismiss hides the result line; its status region stays in the page, empty',
    dismissed.idle && dismissed.state === 'idle' && !dismissed.status && evalJs(S, `(() => !!document.querySelector('#export-result #export-status[role="status"]'))()`), JSON.stringify(dismissed));

  // Cmd+K: the export commands are live (none greyed) with the dialog closed; Enter on one opens the dialog on it with
  // the primary button focused, and Enter saves.
  evalJs(S, `(() => { document.getElementById('pages-toggle').focus(); return 1; })()`);
  browser(S, 'press', 'Meta+k');
  browser(S, 'fill', '.af-input', 'export');
  await pause(100);
  const rows = evalJs(S, `(() => JSON.stringify([...document.querySelectorAll('.af-box:not([hidden]) .af-row')].map((r) => [r.querySelector('.af-name').textContent, r.getAttribute('aria-disabled') === 'true'])))()`);
  browser(S, 'fill', '.af-input', 'export markdown');
  browser(S, 'press', 'Enter'); await pause(300);
  const fromK = read();
  browser(S, 'press', 'Meta+k');
  const modalKeys = evalJs(S, `(() => JSON.stringify({
    finderHidden: document.querySelector('.af-box').hidden,
    focusInside: document.getElementById('export-dialog').contains(document.activeElement)
  }))()`);
  add('Export: Cmd+K leaves Find an action hidden and focus inside the open dialog',
    modalKeys.finderHidden && modalKeys.focusInside, JSON.stringify(modalKeys));
  // Recover focus if the assertion fails so the later export rows can still run.
  if (!modalKeys.finderHidden) browser(S, 'press', 'Escape');
  evalJs(S, `(() => { document.getElementById('export-go').focus(); return 1; })()`);
  browser(S, 'press', 'Enter');
  waitDone();
  const mdDone = read();
  const names = rows.map(([n]) => n);
  add('Cmd+K "export": Export Site, Export Site as One File, Export HTML, Export Markdown and Download page file, none greyed',
    ['Export Site', 'Export Site as One File', 'Export HTML', 'Export Markdown', 'Download page file'].every((n) => names.includes(n)) && rows.every(([, off]) => !off), JSON.stringify(rows));
  add('Cmd+K: Export Markdown opens the dialog on it, Enter saves how-fluid-engine-works.md and says so',
    fromK.open && fromK.kind === 'md' && fromK.focus === 'export-go' && fromK.go === 'Export Markdown'
      && mdDone.state === 'saved' && mdDone.status.startsWith('Saved how-fluid-engine-works.md') && mdDone.saved.at(-1) === 'how-fluid-engine-works.md',
    JSON.stringify({ fromK, mdDone }));

  // At phone width, drive only the result timer by hand, leaving the browser's other timers alone.
  viewport(S, 375, 800);
  evalJs(S, `(() => {
    const set = window.setTimeout, clear = window.clearTimeout, pending = new Map();
    let id = 0;
    window.setTimeout = function (fn, ms, ...args) {
      if (ms !== 10000) return set(fn, ms, ...args);
      pending.set(--id, () => fn(...args));
      return id;
    };
    window.clearTimeout = (id) => pending.delete(id) || clear(id);
    window.__exportClock = { pending, restore() { window.setTimeout = set; window.clearTimeout = clear; } };
    return 1;
  })()`);

  // Cmd+K's Export HTML the same way: this page as its own .html file.
  browser(S, 'press', 'Meta+k');
  browser(S, 'fill', '.af-input', 'export html');
  browser(S, 'press', 'Enter'); await pause(300);
  const htmlK = read();
  browser(S, 'press', 'Enter');
  waitDone();
  const htmlDone = read();
  const htmlHead = evalJs(S, `(() => new TextDecoder().decode(window.__saved.at(-1).bytes.subarray(0, 15)))()`);
  add('Cmd+K: Export HTML opens the dialog on it, Enter saves how-fluid-engine-works.html and says so',
    htmlK.open && htmlK.kind === 'html' && htmlK.focus === 'export-go' && htmlDone.state === 'saved' && htmlDone.status.startsWith('Saved how-fluid-engine-works.html')
      && htmlDone.saved.at(-1) === 'how-fluid-engine-works.html' && /^<!doctype html/i.test(htmlHead), JSON.stringify({ htmlK, htmlDone, htmlHead }));
  const expired = evalJs(S, `(() => {
    const { pending } = window.__exportClock, timers = pending.size;
    for (const fn of [...pending.values()]) fn();
    return JSON.stringify({ timers, width: innerWidth });
  })()`);
  const afterTimer = read();
  add('Export: at 375 px, Saved clears when its 10 second timer fires',
    expired.width === 375 && htmlDone.shown && expired.timers === 1 && afterTimer.idle && !afterTimer.status,
    JSON.stringify({ expired, htmlDone, afterTimer }));

  // A failure says so in plain words, as an alert: the site's CSS cannot be read.
  evalJs(S, `(() => { window.__fetch = window.fetch; window.fetch = (u, ...r) => (String(u).includes('site.css') ? Promise.reject(new Error('The site styles could not be read')) : window.__fetch(u, ...r)); return 1; })()`);
  browser(S, 'press', 'Meta+k');
  browser(S, 'fill', '.af-input', 'export site as one file');
  browser(S, 'press', 'Enter'); await pause(300);
  browser(S, 'press', 'Enter');
  waitDone();
  const failed = read();
  const failureTimers = evalJs(S, `(() => {
    const { pending, restore } = window.__exportClock;
    const timers = pending.size;
    restore();
    window.fetch = window.__fetch;
    HTMLAnchorElement.prototype.click = window.__anchorClick;
    document.getElementById('export-result-close').click();
    for (const k of Object.keys(localStorage)) if (/export|site-address|url-mappings/.test(k)) localStorage.removeItem(k);
    return timers;
  })()`);
  add('Export: a failed export shows "Export failed: The site styles could not be read. Nothing was saved." in an alert, not colour alone',
    failed.state === 'failed' && failed.alert === 'Export failed: The site styles could not be read. Nothing was saved.' && !failed.status && failed.shown
      && failed.saved.length === 4, JSON.stringify(failed));
  add('Export: a failure has no dismissal timer and stays until Dismiss',
    failureTimers === 0 && failed.state === 'failed' && read().idle, JSON.stringify({ failureTimers, failed }));
};
