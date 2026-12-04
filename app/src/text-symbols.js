// Special Characters on the text bar (ours, not read on the oracle): the Ω button opens a popover with a search box, a Recent
// row of the last eight picked (kept in this browser, never in the page) and the characters in groups. Typing narrows them by
// name, Enter picks the first. A press puts the character at the caret, or over the selection, as typing would: the editor's
// own input event makes it one undo step. The popover stays open for more; Escape shuts it and gives the text the focus.
// The arrow keys move round the grid. It sits beside the bar, not in it, so a redraw of the bar leaves it be.
// A code typed (U+2014, 2014, &mdash;, &#8212;; symbol-codes.js) offers its character first, any printable one.
import { codeOf, charFor, codeLabel, htmlNameOf } from './symbol-codes.js';
// [character, its name, more words it is found by]
const G = (group, list) => list.map(([ch, name, more = '']) => ({ ch, name, group, words: `${name} ${more}`.toLowerCase() }));
export const SYMBOLS = [
  ...G('Common', [['©', 'copyright'], ['®', 'registered'], ['™', 'trade mark', 'tm'], ['°', 'degree'], ['•', 'bullet'], ['…', 'ellipsis', 'dots'],
    ['–', 'en dash'], ['—', 'em dash'], ['‘', 'left single quote'], ['’', 'right single quote', 'apostrophe'], ['“', 'left double quote'],
    ['”', 'right double quote'], ['«', 'left angle quote', 'guillemet'], ['»', 'right angle quote', 'guillemet'], ['\u00a0', 'no-break space', 'nbsp non-breaking']]),
  ...G('Money', [['€', 'euro'], ['£', 'pound', 'sterling'], ['¥', 'yen', 'yuan'], ['¢', 'cent'], ['₹', 'rupee'], ['₽', 'ruble', 'rouble']]),
  ...G('Arrows', [['→', 'right arrow'], ['←', 'left arrow'], ['↑', 'up arrow'], ['↓', 'down arrow'], ['↔', 'left right arrow'], ['⇒', 'double right arrow', 'implies']]),
  ...G('Maths', [['×', 'times', 'multiply'], ['÷', 'divide', 'division'], ['±', 'plus minus'], ['≈', 'approximately equal', 'almost'], ['≠', 'not equal'],
    ['≤', 'less than or equal'], ['≥', 'greater than or equal'], ['½', 'one half'], ['¼', 'one quarter'], ['¾', 'three quarters'], ['²', 'squared', 'superscript two']]),
  ...G('Letters', [['é', 'e acute'], ['ü', 'u umlaut'], ['ñ', 'n tilde'], ['ø', 'o slash'], ['å', 'a ring'], ['ß', 'sharp s', 'eszett']]),
];
// The characters whose name holds every word typed, any case, in group order; nothing typed gives them all.
// A query that reads as a code puts that code's character first.
const codeChar = (query) => { const cp = codeOf(query); return cp == null ? null : charFor(cp); };
export function symbolSearch(query) {
  const words = String(query || '').toLowerCase().split(/\s+/).filter(Boolean), ch = codeChar(query);
  const named = SYMBOLS.filter((s) => words.every((w) => s.words.includes(w))).map((s) => s.ch);
  return ch ? [ch, ...named.filter((x) => x !== ch)] : named;
}

const KEY = 'fe.recentSymbols', MAX = 8;
const store = () => globalThis.localStorage;
const known = (ch) => SYMBOLS.find((s) => s.ch === ch);
// One printable character: one of ours, or one put in by its code.
const single = (ch) => typeof ch === 'string' && [...ch].length === 1 && !!charFor(ch.codePointAt(0));
export function recentSymbols() {
  try {
    const v = JSON.parse(store().getItem(KEY) || '[]');
    return Array.isArray(v) ? v.filter(single).slice(0, MAX) : [];
  } catch { return []; }
}
function addRecentSymbol(ch) {
  try { store().setItem(KEY, JSON.stringify([ch, ...recentSymbols().filter((x) => x !== ch)].slice(0, MAX))); } catch { /* kept nowhere */ }
}

const label = (s) => s.name[0].toUpperCase() + s.name.slice(1);
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const cell = (s) => `<button type="button" class="ts-cell${s.ch === '\u00a0' ? ' is-word' : ''}" data-sym="${SYMBOLS.indexOf(s)}" aria-label="${label(s)}" title="${label(s)}">${s.ch === '\u00a0' ? 'nbsp' : s.ch}</button>`;
// Any character, ours or not: its name ours or its HTML one, then its code ('Em dash · U+2014').
const codeName = (ch) => { const cp = ch.codePointAt(0), s = known(ch), n = s ? label(s) : htmlNameOf(cp); return n ? `${n} · ${codeLabel(cp)}` : codeLabel(cp); };
const anyCell = (ch) => (known(ch) ? cell(known(ch))
  : `<button type="button" class="ts-cell" data-cp="${ch.codePointAt(0)}" aria-label="${esc(codeName(ch))}" title="${esc(codeName(ch))}">${esc(ch)}</button>`);
const group = (name, list) => (list.length ? `<div class="ts-head">${name}</div><div class="ts-cells" role="group" aria-label="${name}">${list.map(anyCell).join('')}</div>` : '');
export function symbolGridHtml(query, recent = recentSymbols()) {
  const cp = codeOf(query), ch = cp == null ? null : charFor(cp);
  if (cp != null && !ch) return '<div class="ts-none">No character for that code</div>';
  const hits = new Set(symbolSearch(query));
  if (!hits.size) return '<div class="ts-none">No characters found</div>';
  const shown = SYMBOLS.filter((s) => hits.has(s.ch) && s.ch !== ch);
  const heads = [...new Set(shown.map((s) => s.group))];
  const top = ch ? `<div class="ts-head">${esc(codeName(ch))}</div><div class="ts-cells" role="group" aria-label="By code">${anyCell(ch)}</div>` : '';
  return top + (query.trim() ? '' : group('Recent', recent)) + heads.map((h) => group(h, shown.filter((s) => s.group === h).map((s) => s.ch))).join('');
}
// The character a grid cell puts in: one of ours by its place, or one by its code.
const cellChar = (c) => (c.dataset.cp ? { ch: String.fromCodePoint(Number(c.dataset.cp)) } : SYMBOLS[c.dataset.sym]);

const CSS = `.tx-symbols { z-index: 12; width: 270px; padding: 8px; font: 13px/1.2 "Helvetica Neue", Helvetica, Arial, sans-serif; color: #0e0e0e; }
.ts-find { box-sizing: border-box; width: 100%; height: 32px; padding: 0 8px; border: 1px solid #d8d8d8; border-radius: 4px; font: inherit; }
.ts-grid { max-height: 260px; overflow: auto; margin-top: 4px; }
.ts-head { margin: 8px 0 4px; font-size: 11px; color: #6f6f6f; }
.ts-cells { display: grid; grid-template-columns: repeat(8, 30px); gap: 2px; }
.ts-cell { width: 30px; height: 30px; padding: 0; border: 0; border-radius: 3px; background: transparent; font: 17px/1 "Helvetica Neue", Helvetica, Arial, sans-serif; color: inherit; cursor: pointer; }
.ts-cell:hover, .ts-cell:focus { background: #f2f2f2; outline: none; }
.ts-cell.is-word { font-size: 9px; }
.ts-none { padding: 8px 0; color: #6f6f6f; }`;

// Bound by text-bar-keys.js on the text bar; `back` gives the text the focus with the selection it had.
export function textSymbols({ bar, back }) {
  const doc = bar.ownerDocument;
  let pop = null, styled = false;
  const button = () => bar.querySelector('.tx-row button[data-fmt="symbols"]');
  const sync = () => { const b = button(); if (b) { b.setAttribute('aria-haspopup', 'dialog'); b.setAttribute('aria-expanded', String(!!pop)); } };
  const place = () => {
    const b = button();
    if (!pop || !b) return;
    pop.style.left = `${bar.offsetLeft + b.offsetLeft}px`;
    pop.style.top = `${bar.offsetTop + b.offsetTop + b.offsetHeight + 6}px`;
  };
  const cells = () => [...pop.querySelectorAll('.ts-cell')];
  const outside = (e) => { if (pop && !pop.contains(e.target) && !e.target.closest?.('button[data-fmt="symbols"]')) close(); };
  function close() {
    if (!pop) return;
    pop.remove(); pop = null;
    doc.removeEventListener('pointerdown', outside, true);
    sync();
  }
  // The character goes in through the frame's own insertText, so the editor takes it as typed. The focus comes back here.
  function pick(s) {
    if (!s) return;
    const keep = doc.activeElement;
    back();
    const frameDoc = doc.activeElement?.contentDocument;
    if (!frameDoc?.execCommand('insertText', false, s.ch)) return;
    addRecentSymbol(s.ch);
    if (pop?.contains(keep)) keep.focus({ preventScroll: true });
  }
  function open() {
    if (!styled) { const st = doc.createElement('style'); st.textContent = CSS; doc.head.append(st); styled = true; }
    pop = doc.createElement('div');
    pop.className = 'tx-pop tx-symbols';
    pop.setAttribute('role', 'dialog');
    pop.setAttribute('aria-label', 'Special Characters');
    pop.innerHTML = `<input type="search" class="ts-find" aria-label="Find a character" placeholder="Search" spellcheck="false"><div class="ts-grid">${symbolGridHtml('')}</div>`;
    bar.after(pop);
    place(); sync();
    doc.addEventListener('pointerdown', outside, true);
    const find = pop.querySelector('.ts-find');
    find.addEventListener('input', () => { pop.querySelector('.ts-grid').innerHTML = symbolGridHtml(find.value); });
    pop.addEventListener('mousedown', (e) => { if (e.target.closest('.ts-cell')) e.preventDefault(); });
    pop.addEventListener('click', (e) => { const c = e.target.closest('.ts-cell'); if (c) pick(cellChar(c)); });
    pop.addEventListener('keydown', (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      e.stopPropagation(); // the editor's own keys stay out: Escape would close the edit, letters belong to the box
      const list = cells(), at = list.indexOf(doc.activeElement);
      if (e.key === 'Escape') { e.preventDefault(); close(); back(); return; }
      if (e.target === find) {
        if (e.key === 'Enter') { e.preventDefault(); if (list[0]) pick(cellChar(list[0])); }
        if (e.key === 'ArrowDown' && list[0]) { e.preventDefault(); list[0].focus(); }
        return;
      }
      if (at < 0) return;
      const r = list[at].getBoundingClientRect();
      let to = null;
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') to = list[at + (e.key === 'ArrowRight' ? 1 : -1)];
      else if (e.key === 'Home' || e.key === 'End') to = list[e.key === 'Home' ? 0 : list.length - 1];
      else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        // The nearest cell on the next row up or down, so a group's short row still leads on.
        const down = e.key === 'ArrowDown', rows = list.map((c) => [c, c.getBoundingClientRect()]).filter(([, q]) => (down ? q.top > r.top + 2 : q.top < r.top - 2));
        const row = down ? Math.min(...rows.map(([, q]) => q.top)) : Math.max(...rows.map(([, q]) => q.top));
        to = rows.filter(([, q]) => q.top === row).sort(([, a], [, b]) => Math.abs(a.left - r.left) - Math.abs(b.left - r.left))[0]?.[0];
        if (!to && !down) to = find;
      } else return;
      e.preventDefault();
      to?.focus();
    });
    find.focus({ preventScroll: true });
  }
  // The bar drawn again, moved or hidden: the button keeps its aria-expanded, the popover follows it or goes with the edit.
  new MutationObserver(() => { if (bar.hidden || !button()) close(); else { sync(); place(); } }).observe(bar, { attributes: true, childList: true });
  bar.addEventListener('click', (e) => { if (e.target.closest?.('.tx-row button[data-fmt="symbols"]')) { if (pop) close(); else open(); } });
}
