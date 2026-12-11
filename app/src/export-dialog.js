// Export (ours, not read on the oracle): one dialog for every export an author makes, opened from the Pages menu's
// Export… row (page-list.js) or from Find an action (Cmd+K, action-find.js). Its markup is in index.html (#export-dialog),
// so Find an action finds its choices while it is closed, as it finds the View menu's (#2045's usable()).
//   What to export: a radio group. Whole site (a .zip of every page with Markdown copies and llms.txt),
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
//   One primary button whose words say what it saves (Export site, Export one file, Export HTML, Export Markdown), and Cancel.
// The dialog is modal (aria-modal, labelled by its heading): Tab and Shift+Tab go round inside it, Escape or a press on the
// shade cancels, and the focus goes back to what opened it (the Pages button when the Pages menu did). A choice picked from
// Find an action opens the dialog on it with the focus on the primary button, so Enter saves.
// After Export the dialog closes and the result shows in words at the bottom of the window (#export-result): a status
// while it works ('Exporting the site…', only once the export check has let it go ahead, export-check.js), then
// 'Saved how-fluid-engine-works.zip · 6 pages, llms.txt, sitemap' (and '· left out Garden Club, made in this browser and
// not published' when the zip goes without one) with what the zip holds and the editor's longer note under it, or
// 'Export failed: …. Nothing was saved.' as an alert. Each starts with a mark and a word
// (Saved, Export failed, Not exported), never with colour alone. Saved clears after 10 s; other results stay until Dismiss or the next export.
// The writing itself is the developer menu's (export-site.js writeSiteZip, export-onefile.js writeOneFile, editor.js
// for this page), so the links, attributes and sitemap addresses are made exactly as there.
import { siteAddress, keptAddress, keepAddress } from './export-sitemap.js';
import { parseUrlMappings, keptMappings, keepMappings } from './url-mappings.js';
import { keptFolders, keepFolders } from './export-folders.js';

// [kind, the choice's name, what it saves, the primary button's words, the status while it works]
export const EXPORT_KINDS = [
  ['site', 'Whole site', 'A .zip of every page, with Markdown copies and llms.txt', 'Export site', 'Exporting the site…'],
  ['onefile', 'Whole site in one file', 'One .html file whose links switch between the pages', 'Export one file', 'Exporting the site as one file…'],
  ['html', 'This page as HTML', 'One .html file of the page you are editing', 'Export HTML', 'Exporting this page…'],
  ['md', 'This page as Markdown', 'Its words and pictures as a .md file', 'Export Markdown', 'Exporting this page as Markdown…'],
  ['pagefile', 'Page file (.json)', 'An editable copy you can open again later', 'Download page file', 'Preparing the page file…'],
];
const KIND = Object.fromEntries(EXPORT_KINDS.map(([k, ...rest]) => [k, rest]));

// 'left out Garden Club and Our Team, made in this browser and not published': the made pages a zip goes without.
export const leftOutLine = (titles) => titles.length
  ? `left out ${titles.length > 1 ? `${titles.slice(0, -1).join(', ')} and ${titles.at(-1)}` : titles[0]}, made in this browser and not published` : '';
// What was saved, in one line: 'Saved how-fluid-engine-works.zip · 6 pages, llms.txt, sitemap', and the made pages the
// zip went without: '· left out Garden Club, made in this browser and not published' (export-site.js leftOutLine).
// got: { name, pages, leftOut, llms, sitemap, feed } as the writers give it; kind as EXPORT_KINDS names it.
export function savedLine(kind, got) {
  const n = (k) => `${k} page${k === 1 ? '' : 's'}`;
  const parts = kind === 'site' ? [n(got.pages), got.llms && 'llms.txt', got.sitemap && 'sitemap', got.feed && 'feed']
    : kind === 'onefile' ? [`${n(got.pages)} in one file`] : [];
  const more = parts.filter(Boolean).join(', ');
  const left = kind === 'site' ? leftOutLine(got.leftOut || []) : '';
  return `Saved ${got.name}${more ? ` · ${more}` : ''}${left ? ` · ${left}` : ''}`;
}
// What a site zip holds, by page title: 'Holds How Fluid Engine works, About, … and Page Not Found.' ('' with no titles).
export function holdsLine(got) {
  const t = got?.titles || [];
  return t.length ? `Holds ${t.length > 1 ? `${t.slice(0, -1).join(', ')} and ${t.at(-1)}` : t[0]}.` : '';
}

// A failure in plain words: 'Export failed: <why>. Nothing was saved.' The why is the error's own message, its first line,
// without a trailing stop; none at all reads 'something went wrong'.
export function failedLine(err) {
  const why = String(err?.message || err || '').split('\n')[0].trim().replace(/[.\s]+$/, '');
  return `Export failed: ${why || 'something went wrong'}. Nothing was saved.`;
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
// made(): the made pages not yet published, [{ name, title }]. told(text): the editor's own note. fallback: where the focus
// goes back when what opened the dialog is gone (the Pages button).
export function bindExportDialog({ write, names, made = () => [], told, fallback, host = document.getElementById('export-dialog'), result = bindExportResult() }) {
  const box = host.querySelector('[role="dialog"]');
  const picks = [...host.querySelectorAll('[data-export-kind]')];
  const go = host.querySelector('#export-go'), siteBox = host.querySelector('#export-site-options');
  const address = host.querySelector('#export-address'), addressWhy = host.querySelector('#export-address-why'), addressTip = addressWhy.textContent;
  const folders = host.querySelector('#export-folders-each');
  const maps = host.querySelector('#export-mappings'), mapsWhy = host.querySelector('#export-mappings-why'), mapsTip = mapsWhy.textContent;
  const madeBox = host.querySelector('#export-made'), madeList = host.querySelector('#export-made-list');
  const madeInclude = host.querySelector('#export-made-include'), madeLeave = host.querySelector('#export-made-leave');
  let kind = 'site', back = null, pages = [], working = false, unpublished = [];
  // The made pages the zip takes: all of them with Publish and include, none with Export without them.
  const included = () => (unpublished.length && madeInclude.checked ? unpublished.map((p) => p.name) : []);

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
      const holds = doing === 'site' ? holdsLine(got) : '', more = got.more ?? got.text;
      result.saved(savedLine(doing, got), holds ? `${holds} ${more ?? ''}`.trim() : more);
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
  madeBox.addEventListener('change', () => loadNames());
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
