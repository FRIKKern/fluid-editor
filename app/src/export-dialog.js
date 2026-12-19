// Export (ours, not read on the oracle): one dialog for every export an author makes, opened from the Pages menu's
// Export… row (page-list.js) or from Find an action (Cmd+K, action-find.js). Its markup is in index.html (#export-dialog),
// so Find an action finds its choices while it is closed, as it finds the View menu's (#2045's usable()).
//   What to export: a radio group. Whole site (a .zip of every page, with a Markdown copy of each and llms.txt),
//   Whole site in one file (export-onefile.js), This page as HTML, This page as Markdown and Page file. ArrowDown/ArrowRight and
//   ArrowUp/ArrowLeft move the choice round (it follows the focus), Home and End go to the ends; only the chosen one is in
//   the Tab order.
//   Whole site's options, shown only for it: the site address (sitemap.xml, robots.txt and feed.xml come with one;
//   export-sitemap.js), each page in its own folder (export-folders.js; the developer menu's Folders box is the same
//   setting) and URL Mappings (url-mappings.js). A bad address or mapping is named under its box and the dialog stays.
//   Above them, only when the Pages menu holds pages made in this browser and not yet published (page-list.js
//   unpublishedPages), those pages by name and two radios: Publish and include (the default: they go in the zip, links
//   to them working, and are marked Published once it is saved) or Export without them (the zip leaves them out, and
//   the result says so). With none, the dialog is as it was.
//   Above those, only when the zip takes the open page, made here, and it has unsaved changes (unsaved(include)): a line
//   saying Export saves them first. Export then saves the page (the Save button's path) before it writes the zip, so the
//   zip, the Published mark and what a reload shows are one version. A save that does not go through stops the export:
//   nothing is written or marked Published, and the result says so with a way on.
//   The words are an author's: what each export is for and what it holds, not the file names inside it.
//   One primary button whose words say what it saves (Export site, Export one file, Export HTML, Export Markdown), and Cancel.
// The dialog is modal (aria-modal, labelled by its heading): Tab and Shift+Tab go round inside it, Escape or a press on the
// shade cancels, and the focus goes back to what opened it (the Pages button when the Pages menu did). A choice picked from
// Find an action opens the dialog on it with the focus on the primary button, so Enter saves.
// After Export the dialog closes and the result shows in words at the bottom of the window (#export-result): a status
// while it works ('Exporting the site…', only once the export check has let it go ahead, export-check.js), then
// 'Saved how-fluid-engine-works.zip · 6 pages' (and '· left out Garden Club, made in this browser and not published' when
// the zip goes without one) with what the zip holds in plain words under it (siteMoreLine; the editor's longer note with
// sizes, fonts and pictures goes to its notes), 'Not exported: …' when the export was cancelled or a save first failed, or
// 'Export failed: …. Nothing was saved.' as an alert. Each starts with a mark and a word
// (Saved, Export failed, Not exported), never with colour alone. Saved clears after 10 s; other results stay until Dismiss or the next export.
// The writing itself is the developer menu's (export-site.js writeSiteZip, export-onefile.js writeOneFile, editor.js
// for this page), so the links, attributes and sitemap addresses are made exactly as there.
import { siteAddress, keptAddress, keepAddress } from './export-sitemap.js';
import { parseUrlMappings, keptMappings, keepMappings } from './url-mappings.js';
import { keptFolders, keepFolders } from './export-folders.js';

// [kind, the choice's name, what it saves, the primary button's words, the status while it works]
export const EXPORT_KINDS = [
  ['site', 'Whole site', 'Every page in a .zip, ready to put on your web host', 'Export site', 'Exporting the site…'],
  ['onefile', 'Whole site in one file', 'One .html file that holds every page, to open or send', 'Export one file', 'Exporting the site as one file…'],
  ['html', 'This page as HTML', 'One .html file of the page you are editing', 'Export HTML', 'Exporting this page…'],
  ['md', 'This page as Markdown', 'Its words and pictures as a .md file', 'Export Markdown', 'Exporting this page as Markdown…'],
  ['pagefile', 'Page file (.json)', 'An editable copy you can open again later', 'Download page file', 'Preparing the page file…'],
];
const KIND = Object.fromEntries(EXPORT_KINDS.map(([k, ...rest]) => [k, rest]));

// 'A', 'A and B', 'A, B and C'.
const andList = (t) => (t.length > 1 ? `${t.slice(0, -1).join(', ')} and ${t.at(-1)}` : t[0] || '');
// 'left out Garden Club and Our Team, made in this browser and not published': the made pages a zip goes without.
export const leftOutLine = (titles) => titles.length ? `left out ${andList(titles)}, made in this browser and not published` : '';
// What was saved, in one line: 'Saved how-fluid-engine-works.zip · 6 pages', and the made pages the zip went without:
// '· left out Garden Club, made in this browser and not published' (export-site.js leftOutLine). What else the zip holds
// is said in words under it (siteMoreLine), never as file names.
// got: { name, pages, leftOut } as the writers give it; kind as EXPORT_KINDS names it.
export function savedLine(kind, got) {
  const n = (k) => `${k} page${k === 1 ? '' : 's'}`;
  const parts = kind === 'site' ? [n(got.pages)] : kind === 'onefile' ? [`${n(got.pages)} in one file`] : [];
  const more = parts.filter(Boolean).join(', ');
  const left = kind === 'site' ? leftOutLine(got.leftOut || []) : '';
  return `Saved ${got.name}${more ? ` · ${more}` : ''}${left ? ` · ${left}` : ''}`;
}
// What a site zip holds, by page title: 'Holds How Fluid Engine works, About, … and Page Not Found.' ('' with no titles).
export function holdsLine(got) {
  const t = got?.titles || [];
  return t.length ? `Holds ${andList(t)}.` : '';
}
// A size as an author reads it: '24 KB', '1.3 MB'.
export const sizeWords = (bytes) => (bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024)).toLocaleString('en-US')} KB`
  : `${(bytes / 1024 / 1024).toLocaleString('en-US', { maximumFractionDigits: 1 })} MB`);
// Under a site zip's Saved line, in plain words: the pages it holds, the extras it carries, its size, then what the
// export did to the pages made here. got: writeSiteZip's { titles, copies, sitemap, feed, bytes } and the editor's
// { savedFirst, published, notKept }: the title saved first, the titles marked Published, true when the browser would
// not keep that mark.
// 'Holds How Fluid Engine works, About and Page Not Found. Also inside: a text copy of each page, a page list for search
//  engines and a feed for readers. 1.3 MB in all. Your changes to Our Bakery were saved first. Our Bakery is marked Published.'
export function siteMoreLine(got) {
  const extras = [got.copies && 'a text copy of each page', got.sitemap && 'a page list for search engines', got.feed && 'a feed for readers'].filter(Boolean);
  const pub = got.published || [];
  return [holdsLine(got), extras.length && `Also inside: ${andList(extras)}.`, got.bytes && `${sizeWords(got.bytes)} in all.`,
    got.savedFirst && `Your changes to ${got.savedFirst} were saved first.`,
    pub.length && (got.notKept ? `This browser would not keep ${andList(pub)} marked Published, so ${pub.length > 1 ? 'they stay' : 'it stays'} Not Published.`
      : `${andList(pub)} ${pub.length > 1 ? 'are' : 'is'} marked Published.`)].filter(Boolean).join(' ');
}
// The line in the dialog when Export saves the open page first: 'Our Bakery has changes you have not saved. Export site saves them first.'
export const unsavedLine = (title) => `${title} has changes you have not saved. Export site saves them first.`;

// A fetch the browser could not make (offline, or the server gone): a TypeError whose words are the browser's own,
// 'Failed to fetch' (Chrome), 'NetworkError when attempting to fetch resource.' (Firefox), 'Load failed' (Safari).
const OFFLINE = /^(?:Failed to fetch|NetworkError when attempting to fetch resource|Load failed)\b/i;
export const NO_SERVER = "the editor couldn't reach the server. Check your connection and export again";
// A failure in plain words: 'Export failed: <why>. Nothing was saved.' The why is the error's own message, its first line,
// without a trailing stop; none at all reads 'something went wrong'. A fetch the browser could not make says the
// server could not be reached and what to do, never the browser's own words.
// The trailing stops and spaces are cut by a walk back from the end, not /[.\s]+$/, which V8 retries at every stop or
// space of a run that does not end the line: time grew with the square of the run.
const STOP = /[.\s]/;
const dropStops = (t) => { let end = t.length; while (end > 0 && STOP.test(t[end - 1])) end--; return t.slice(0, end); };
export function failedLine(err) {
  const why = dropStops(String(err?.message || err || '').split('\n')[0].trim());
  const offline = err instanceof TypeError && OFFLINE.test(why);
  return `Export failed: ${offline ? NO_SERVER : why || 'something went wrong'}. Nothing was saved.`;
}

// The focusable controls of the dialog in Tab order, shown ones only: the chosen radio, then the rest. Of a group of
// native radios (the made pages' choice) only the checked one is a Tab stop; arrows move within it, as a browser does.
const focusables = (box) => [...box.querySelectorAll('button, input, textarea')]
  .filter((e) => !e.disabled && !e.closest('[hidden]') && e.tabIndex >= 0 && e.getClientRects().length > 0 && !(e.type === 'radio' && !e.checked));

// The result line at the bottom of the window. Its status and alert regions are always in the page (only clipped while
// idle), so a screen reader hears each new line.
export function bindExportResult(root = document.getElementById('export-result')) {
  const status = root.querySelector('#export-status'), alert = root.querySelector('#export-alert');
  const close = root.querySelector('#export-result-close');
  let savedTimer;
  const show = (kind, head, more = '') => {
    clearTimeout(savedTimer);
    root.classList.remove('is-idle');
    root.dataset.state = kind;
    close.hidden = kind === 'busy';
    root.setAttribute('aria-busy', String(kind === 'busy'));
    const into = kind === 'failed' ? alert : status, other = into === alert ? status : alert;
    other.textContent = '';
    into.innerHTML = '';
    const line = document.createElement('span');
    line.className = 'export-result-head';
    line.textContent = head;
    into.append(line);
    if (more) { const m = document.createElement('span'); m.className = 'export-result-more'; m.textContent = more; into.append(m); }
    if (kind === 'saved') savedTimer = setTimeout(hide, 10000);
  };
  const hide = () => {
    clearTimeout(savedTimer);
    const had = root.contains(document.activeElement);
    root.classList.add('is-idle');
    delete root.dataset.state;
    status.textContent = ''; alert.textContent = '';
    close.hidden = true;
    if (had) document.getElementById('pages-toggle')?.focus();
  };
  close.addEventListener('click', hide);
  root.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); hide(); } });
  return { busy: (t) => show('busy', t), saved: (t, more) => show('saved', t, more), stopped: (t) => show('stopped', t), failed: (t) => show('failed', t), hide };
}

// write: { site({ folders, address, mappings, include }, back, start), onefile(back, start), html(back, start), md(back, start),
// pagefile(back, start) }, each giving what it saved ({ name, pages, … , text }) or null when the export check was cancelled.
// Each calls start() once the check has let it go ahead (after the author's Export anyway when the check asked), and the
// working status shows only then. names(folders, include): the site's page files, which the mappings are checked against.
// made(): the made pages not yet published, [{ name, title }]. unsaved(include): the open page's title when a zip taking
// include takes it, it is made here and it has unsaved changes (write.site saves it first), else null. A write may give
// { stopped } instead: the Not exported line to show. told(text): the editor's own note. fallback: where the focus goes
// back when what opened the dialog is gone (the Pages button).
export function bindExportDialog({ write, names, made = () => [], unsaved = () => null, told, fallback, host = document.getElementById('export-dialog'), result = bindExportResult() }) {
  const box = host.querySelector('[role="dialog"]');
  const picks = [...host.querySelectorAll('[data-export-kind]')];
  const go = host.querySelector('#export-go'), siteBox = host.querySelector('#export-site-options');
  const address = host.querySelector('#export-address'), addressWhy = host.querySelector('#export-address-why'), addressTip = addressWhy.textContent;
  const folders = host.querySelector('#export-folders-each');
  const maps = host.querySelector('#export-mappings'), mapsWhy = host.querySelector('#export-mappings-why'), mapsTip = mapsWhy.textContent;
  const madeBox = host.querySelector('#export-made'), madeList = host.querySelector('#export-made-list');
  const madeInclude = host.querySelector('#export-made-include'), madeLeave = host.querySelector('#export-made-leave');
  const unsavedNote = host.querySelector('#export-unsaved');
  let kind = 'site', back = null, pages = [], working = false, unpublished = [];
  // The made pages the zip takes: all of them with Publish and include, none with Export without them.
  const included = () => (unpublished.length && madeInclude.checked ? unpublished.map((p) => p.name) : []);
  // The line saying Export saves the open page first, shown only while the zip would take it.
  const showUnsaved = () => {
    let title = null;
    try { title = unsaved(included()); } catch { title = null; }
    unsavedNote.hidden = !title;
    unsavedNote.textContent = title ? unsavedLine(title) : '';
  };

  const choose = (k, focus) => {
    kind = k;
    for (const b of picks) {
      const on = b.dataset.exportKind === k;
      b.setAttribute('aria-checked', String(on));
      b.tabIndex = on ? 0 : -1;
      if (on && focus) b.focus();
    }
    siteBox.hidden = k !== 'site';
    go.textContent = KIND[k][2];
  };
  const loadNames = async (inFolders = folders.checked, include = included()) => {
    let files;
    try { files = await names(inFolders, include); } catch { files = []; }
    if (folders.checked === inFolders && included().join() === include.join()) {
      pages = files;
      if (maps.value) checkMaps();
    }
    return files;
  };
  const checkMaps = (files = pages) => {
    const got = parseUrlMappings(maps.value, files);
    mapsWhy.textContent = got.errors.length ? got.errors.join('; ') : mapsTip;
    if (got.errors.length) maps.setAttribute('aria-invalid', 'true'); else maps.removeAttribute('aria-invalid');
    return got;
  };
  const open = ({ pick, from } = {}) => {
    if (working || document.querySelector('.page-settings')) return; // another dialog (Page Settings and the like) is open
    if (!host.hidden) { if (pick) { choose(pick, false); go.focus(); } return; }
    const at = from || document.activeElement;
    back = at && at !== document.body && at.isConnected ? at : null;
    address.value = keptAddress(); address.removeAttribute('aria-invalid'); addressWhy.textContent = addressTip;
    maps.value = keptMappings(); maps.removeAttribute('aria-invalid'); mapsWhy.textContent = mapsTip;
    folders.checked = keptFolders();
    try { unpublished = made() || []; } catch { unpublished = []; }
    madeBox.hidden = !unpublished.length;
    madeList.textContent = unpublished.map((p) => p.title).join(', ');
    madeInclude.checked = true; madeLeave.checked = false;
    showUnsaved();
    host.hidden = false;
    choose(pick || kind, !pick);
    if (pick) go.focus();
    loadNames();
  };
  const giveBack = () => {
    const to = back && back.isConnected && !back.closest('[hidden]') && back.getClientRects().length ? back : fallback?.();
    back = null;
    to?.focus?.({ preventScroll: true });
  };
  const close = () => { if (host.hidden) return; host.hidden = true; giveBack(); };

  const run = async () => {
    if (working) return;
    working = true;
    const doing = kind, opener = back;
    try {
      let opts = {};
      if (doing === 'site') {
        const url = address.value, inFolders = folders.checked, include = included();
        const a = siteAddress(url);
        if (a === null) {
          addressWhy.textContent = 'Use an address starting with http:// or https://';
          address.setAttribute('aria-invalid', 'true');
          address.focus();
          return;
        }
        const files = await loadNames(inFolders, include);
        if (host.hidden || kind !== doing || address.value !== url || folders.checked !== inFolders || included().join() !== include.join()) return;
        const { mappings, errors } = checkMaps(files);
        if (errors.length) { maps.focus(); return; }
        keepAddress(a); keepMappings(maps.value); keepFolders(inFolders);
        const dev = document.getElementById('export-folders'); // the developer menu's checkbox, the same setting
        if (dev) dev.checked = inFolders;
        opts = { folders: inFolders, address: a, mappings, include };
      }
      close();
      // The working status waits for the export check: while its Before you export dialog asks, nothing is exporting yet,
      // and the last export's result is gone so it is not read as this one's.
      result.hide();
      const start = () => result.busy(KIND[doing][3]);
      const got = doing === 'site' ? await write.site(opts, opener, start) : await write[doing](opener, start);
      if (!got) { result.stopped('Not exported: the export was cancelled. Nothing was saved.'); return; }
      if (got.stopped) { result.stopped(got.stopped); return; }
      result.saved(savedLine(doing, got), doing === 'site' ? siteMoreLine(got) : got.more || '');
      if (got.text) told?.(got.text);
    } catch (err) {
      const line = failedLine(err);
      result.failed(line);
      told?.(line);
    } finally { working = false; }
  };

  // A choice pressed while the dialog is closed (Find an action presses its button) opens the dialog on it.
  host.addEventListener('click', (e) => {
    const pick = e.target.closest('[data-export-kind]');
    if (pick) { if (host.hidden) open({ pick: pick.dataset.exportKind }); else choose(pick.dataset.exportKind, true); return; }
    if (e.target.closest('[data-export-cancel]')) { close(); return; }
    if (e.target.closest('#export-go')) run();
  });
  folders.addEventListener('change', () => loadNames());
  madeBox.addEventListener('change', () => { showUnsaved(); loadNames(); });
  maps.addEventListener('input', () => checkMaps());
  address.addEventListener('input', () => { if (address.hasAttribute('aria-invalid')) { address.removeAttribute('aria-invalid'); addressWhy.textContent = addressTip; } });
  host.addEventListener('keydown', (e) => {
    e.stopPropagation(); // the dialog's keys are its own, not the editor's
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    const on = picks.indexOf(document.activeElement);
    if (on >= 0 && ['ArrowDown', 'ArrowRight', 'ArrowUp', 'ArrowLeft', 'Home', 'End'].includes(e.key)) {
      e.preventDefault();
      const n = picks.length;
      const to = e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : (on + (e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : -1) + n) % n;
      choose(picks[to].dataset.exportKind, true);
      return;
    }
    if (e.key === 'Enter' && e.target === address) { e.preventDefault(); run(); return; }
    if (e.key !== 'Tab') return;
    const all = focusables(box), at = all.indexOf(document.activeElement);
    e.preventDefault();
    all[e.shiftKey ? (at <= 0 ? all.length - 1 : at - 1) : (at + 1) % all.length]?.focus();
  });
  return { open, close, isOpen: () => !host.hidden, result };
}
