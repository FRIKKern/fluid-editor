// Find an action (ours, not read on the oracle): Cmd+K (Ctrl+K off a Mac) with no text, Markdown or code being written
// opens a small box at the top middle of the editor: an input, and under it the editor's commands by name with their
// keys. Typed words narrow the list (every word, any case, one letter slip forgiven: 'pr3view' finds Preview); ArrowUp
// and ArrowDown move, Enter (or a click) runs the marked command by pressing its own button, so its undo step is the
// button's own; Escape closes the box and gives the focus back. A command whose button is not shown now is greyed and
// does nothing. Commands in the View and developer menus work with those menus closed if their buttons are available
// in the current mode. The export commands are the Export dialog's choices (export-dialog.js, opened from the Pages
// menu): one opens the dialog on it, its primary button focused, wherever the Pages button is shown. Inside a text field Cmd+K stays the Link key. Nothing is stored; never in Preview.
// The lists and the box's rows are pure, so node checks them (scripts/cases/search/action-find.mjs); key-hints.js
// binds it with the Keyboard Shortcuts sheet's rows and its HINTS, so the keys always match the sheet.
import { hintIn } from './key-hints-more.js';

// Commands with a button but no HINTS row: [the button, the name, keys as a sheet row writes them, search aliases].
export const MORE_ACTIONS = [
  ['#site-styles-toggle', 'Site Styles'],
  ['#page-check-open', 'Check Page', 'Mod+Alt+K'],
  ['#bp-desktop', 'Desktop View'],
  ['#bp-mobile', 'Mobile View'],
  ['#sections-toggle', 'Sections'],
  ['#reload-preview', 'Reload'],
  ['#notes-toggle', 'Notes'],
  ['#export-pick-site', 'Export Site'],
  ['#export-pick-onefile', 'Export Site as One File'],
  ['#export-pick-html', 'Export HTML'],
  ['#export-pick-md', 'Export Markdown'],
  ['#export-pick-pagefile', 'Download page file', '', 'export json'],
  ['#page-open', 'Open page file', '', 'import json'],
  ['#print-site', 'Print Site'],
  ['#save-earlier', 'Earlier saves', '', 'versions history restore'], // save-versions.js: Save's right-press list, by keys
];
const NAMES = { 'This sheet': 'Keyboard Shortcuts' };
const isMac = () => /mac|iphone|ipad/i.test(globalThis.navigator?.userAgentData?.platform || globalThis.navigator?.platform || '');

// shortcuts: the sheet's rows ({ label, keys }); hints: key-hints.js's HINTS ([selector, label, pick]).
// A two-key row's pick names its half: 'One step forward or backward' with pick 1 is 'One step backward'.
export function actionList(shortcuts, hints, mac = isMac()) {
  const list = hints.map(([selector, label, pick]) => ({
    label: NAMES[label] || (pick == null ? label : label.replace(/(\S+) or (\S+)$/, (_, a, b) => (pick ? b : a))),
    keys: hintIn(shortcuts, label, pick, mac) || '',
    selector,
  }));
  for (const [selector, label, keys, aliases] of MORE_ACTIONS) list.push({ label, keys: keys ? hintIn([{ label, keys }], label, undefined, mac) : '', selector, aliases });
  return list;
}

// Is a within one letter (one changed, missing or extra) of b?
function near(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  if (i === a.length && i === b.length) return true;
  return [[1, 1], [1, 0], [0, 1]].some(([x, y]) => a.slice(i + x) === b.slice(i + y));
}
// How a word meets a name: 0 a name word starts with it, 1 inside the name, 2 a letter off (words of 4+ letters), -1 not.
function fit(word, hay) {
  if (hay.split(/\s+/).some((w) => w.startsWith(word))) return 0;
  if (hay.includes(word)) return 1;
  if (word.length < 4) return -1;
  for (let len = word.length - 1; len <= word.length + 1; len++) {
    for (let i = 0; i + len <= hay.length; i++) if (near(word, hay.slice(i, i + len))) return 2;
  }
  return -1;
}
// The rows whose name holds every typed word, closest first; an empty query keeps them all in order.
export function findActions(list, query) {
  const words = String(query || '').toLowerCase().split(/\s+/).filter(Boolean);
  const scored = [];
  list.forEach((row, i) => {
    const hay = [row.label, row.aliases].filter(Boolean).join(' ').toLowerCase();
    let worst = 0;
    for (const w of words) { const f = fit(w, hay); if (f < 0) return; worst = Math.max(worst, f); }
    scored.push([worst, i, row]);
  });
  return scored.sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(([, , row]) => row);
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
// The box's rows: one option each, the marked one (at) selected; a row with off: true is greyed and does nothing.
// Nothing found leaves the list empty: the status under it says so (sayNone).
export function actionBoxHtml(found, at) {
  return found.map((r, i) => `<div class="af-row" role="option" id="af-opt-${i}" data-af="${i}" aria-selected="${i === at}"${r.off ? ' aria-disabled="true"' : ''}><span class="af-name">${esc(r.label)}</span>${r.keys ? `<kbd class="af-keys">${esc(r.keys)}</kbd>` : ''}</div>`).join('');
}

// The box: the combobox, its list, and under the list a polite status that is always in the page, so a screen reader
// hears the words put into it.
export const AF_BOX_HTML = '<input type="text" class="af-input" role="combobox" aria-expanded="true" aria-controls="af-list" aria-autocomplete="list" aria-label="Find an action" placeholder="Find an action" autocomplete="off" spellcheck="false"><div class="af-list" id="af-list" role="listbox" aria-label="Actions"></div><div class="af-said" role="status" aria-live="polite"></div>';
export const NONE = 'No action matches.';
// The status says 'No action matches.' while nothing is found and nothing otherwise. It is written only when its words
// change, so a key that still finds nothing is not read out again. True when it was written.
export function sayNone(said, found) {
  const words = found.length ? '' : NONE;
  if (said.textContent === words) return false;
  said.innerHTML = words && `<p class="af-none">${words}</p>`;
  return true;
}
// The combobox while found is shown: expanded only with rows to show, pointing at the marked one.
export const comboState = (found, at) => ({ 'aria-expanded': String(found.length > 0), 'aria-activedescendant': found.length ? `af-opt-${at}` : '' });

const typing = (t) => !!t?.closest?.('input, textarea, select, [contenteditable=""], [contenteditable="true"]') || !!t?.isContentEditable;
const isOpenKey = (e) => (e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey && e.code === 'KeyK';

// shortcuts, hints: as actionList takes them; busy(): another dialog has the keys (the Keyboard Shortcuts sheet).
export function bindActionFind(shortcuts, hints, busy = () => false) {
  let box = null, input = null, listEl = null, said = null, found = [], at = 0, opener = null, inner = null;
  const buttonOf = (sel) => {
    const all = [...document.querySelectorAll(sel)];
    const popShown = (id) => {
      const toggle = document.getElementById(id);
      return !!toggle && !toggle.closest('[hidden]') && toggle.getClientRects().length > 0;
    };
    const usable = (b) => !b.disabled && (b.id === 'save-earlier' ? popShown('save') : b.id === 'page-open' || b.closest('#export-dialog') ? popShown('pages-toggle') && !document.querySelector('.page-settings')
      : b.closest('#dev-pop') ? popShown('dev-toggle')
      : b.closest('#view-pop') ? popShown('view-toggle') && !b.hidden && getComputedStyle(b).display !== 'none'
      : !b.closest('[hidden]') && b.getClientRects().length > 0);
    return all.find(usable) || null;
  };
  function draw() {
    listEl.innerHTML = actionBoxHtml(found, at);
    for (const [k, v] of Object.entries(comboState(found, at))) input.setAttribute(k, v);
    sayNone(said, found);
    listEl.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
  }
  function filter() {
    found = findActions(actionList(shortcuts, hints), input.value).map((r) => ({ ...r, off: !buttonOf(r.selector) }));
    at = 0;
    draw();
  }
  function close(back = true) {
    if (!box || box.hidden) return;
    box.hidden = true;
    if (back) { opener?.focus?.({ preventScroll: true }); inner?.focus?.({ preventScroll: true }); }
  }
  function run(i) {
    const row = found[i];
    const btn = row && buttonOf(row.selector);
    if (!btn) return; // greyed: does nothing
    close();
    btn.click();
  }
  function build() {
    box = document.createElement('div');
    box.className = 'af-box';
    box.hidden = true;
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-label', 'Find an action');
    box.innerHTML = AF_BOX_HTML;
    document.body.append(box);
    input = box.querySelector('input');
    listEl = box.querySelector('.af-list');
    said = box.querySelector('.af-said');
    input.addEventListener('input', filter);
    input.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (found.length) { at = (at + (e.key === 'ArrowDown' ? 1 : -1) + found.length) % found.length; draw(); }
      } else if (e.key === 'Enter') { e.preventDefault(); run(at); }
      else if (e.key === 'Escape') { e.preventDefault(); close(); }
      else if (isOpenKey(e)) { e.preventDefault(); close(); }
      else return;
      e.stopPropagation();
    });
    listEl.addEventListener('mousedown', (e) => e.preventDefault()); // the input keeps the focus
    listEl.addEventListener('click', (e) => { const r = e.target.closest('[data-af]'); if (r) run(Number(r.dataset.af)); });
    window.addEventListener('pointerdown', (e) => { if (box && !box.hidden && !box.contains(e.target)) close(false); }, true);
  }
  function open() {
    if (!box) build();
    opener = document.activeElement;
    inner = opener?.tagName === 'IFRAME' ? opener.contentDocument?.activeElement : null;
    input.value = '';
    box.hidden = false;
    filter();
    input.focus();
  }
  function onKey(e) {
    if (!isOpenKey(e) || e.repeat || typing(e.target) || busy() || document.body.classList.contains('is-preview')) return;
    if (box && !box.hidden) return;
    if ([...document.querySelectorAll('[aria-modal="true"]')].some((modal) => modal.getClientRects().length)) return;
    e.preventDefault();
    open();
  }
  window.addEventListener('keydown', onKey, true);
  const frame = document.getElementById('site-frame');
  const bindFrame = () => {
    const d = frame?.contentDocument;
    if (!d || d.__afBound) return;
    d.__afBound = true;
    d.addEventListener('keydown', onKey, true);
    d.addEventListener('pointerdown', () => close(false), true);
  };
  frame?.addEventListener('load', bindFrame);
  bindFrame();
  return { open, close, isOpen: () => !!box && !box.hidden };
}
