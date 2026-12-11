// The Sections list in the top bar (ours, not read on the oracle). The button opens a panel listing the page's sections
// top to bottom, each named by its first words as Save Section names it (else 'Blank section') with its block count.
// A section given its own name (section-name.js: F2 or a double-click on a row) goes by it. A press on a row shows that
// section in the canvas. Dragging a row, or Alt+ArrowUp/Alt+ArrowDown on a focused row,
// moves the section to that place in one undo step (move(from, to)), as Move Up and Move Down do one place at a time.
// ArrowUp/ArrowDown, Home and End move between rows; Escape or a pointercancel during a row drag put the order back;
// Escape closes the panel and gives the focus to the button. refresh() draws it again after an undo or redo.
// A section hidden on the published page (section-hide.js) is tagged Hidden, its name faded; each row's eye (shown on
// hover and focus, kept while hidden; ArrowRight reaches it, ArrowLeft goes back) switches that flag as Edit Section's
// switch does, one undo step (toggleHidden(sid)), the focus staying on the eye.
// One hidden on mobile or desktop only (section-view-hide.js) is tagged so, its name kept. Each row starts with a small
// aria-hidden picture of its section, filled in by thumbs (section-thumbs.js); a hidden section's is faded.
// A Filter box above the rows narrows them (outline-filter.js): ArrowDown goes to the first shown row, Enter shows its
// section, Escape empties the box (a second closes the list); ArrowUp on the first row goes back to the box. While the
// rows are filtered, dragging and Alt+Arrow moves are off; the eye still works. The words go when the list closes.
// A letter typed on a row goes to the next row whose name starts with it. A right press on a row, or the ContextMenu key
// or Shift+F10, opens its menu (outline-menu.js); duplicate, remove and copyLink are the section menu's own, one undo step each.
import { bindOutlineMenu } from './outline-menu.js';
import { viewHideTag } from './section-view-hide.js';
import { sectionMatches, markHtml, outlineFilterHtml, nextByLetter } from './outline-filter.js';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// A section's own name first (section-name.js); else the first five words of its first block that has any, never run on
// into the next block ('How Fluid Engine works', not '... works Each'): a stack's blocks count as one block; entities read
// as text; a no-break space stays (Save Section's name).
// first: the whole text of that block (the page map's hover title).
export function sectionName(s, words, { first = false } = {}) {
  if (s.name) return s.name;
  const read = (blocks) => new DOMParser().parseFromString(blocks.flatMap((b) => [b, ...(b.children || [])]).map(words).join(' '), 'text/html').body.textContent.replace(/[ \t\n\r\f]+/g, ' ').trim();
  const text = s.blocks.map((b) => read([b])).find(Boolean);
  if (!text) return 'Blank section';
  return first ? text : text.split(' ').slice(0, 5).join(' ');
}
export const blockCount = (s) => s.blocks.length;
const EYE = '<svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><path d="M1.5 10S4.5 4.5 10 4.5 18.5 10 18.5 10 15.5 15.5 10 15.5 1.5 10 1.5 10Z" fill="none" stroke="currentColor" stroke-width="1.4"/><circle cx="10" cy="10" r="2.6" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>';
const EYE_OFF = EYE.replace('</svg>', '<path d="M3 3l14 14" stroke="currentColor" stroke-width="1.4"/></svg>');
export const outlineHtml = (sections, words) => sections.map((s, i) => {
  const name = sectionName(s, words), n = blockCount(s), hid = !!s.hidden, view = hid ? '' : viewHideTag(s);
  const label = `${name}, ${n} ${n === 1 ? 'block' : 'blocks'}${hid ? ', hidden on the published page' : view ? `, ${view.toLowerCase()}` : ''}, ${i + 1} of ${sections.length}`;
  const eye = `<button type="button" class="so-eye" tabindex="-1" aria-pressed="${hid}" aria-label="${hid ? 'Show' : 'Hide'} ${esc(name)} on the published page">${hid ? EYE_OFF : EYE}</button>`;
  return `<li class="so-row${hid ? ' is-hidden' : ''}" tabindex="-1" data-sid="${esc(s.id)}" aria-label="${esc(label)}"><span class="so-thumb" aria-hidden="true"></span><span class="so-name">${esc(name)}</span>${hid ? '<span class="so-tag">Hidden</span>' : view ? `<span class="so-tag">${esc(view)}</span>` : ''}<span class="so-count">${n}</span>${eye}</li>`;
}).join('');

// A Shift+press on a row adds its section to the sections picked together, or takes it out (pick, section-multi.js);
// picked rows are marked.
export function bindSectionOutline(button, list, { sections, words, move, show, toggleHidden, thumbs, picked, pick, duplicate, remove, copyLink }) {
  const rows = () => [...list.querySelectorAll('.so-row')];
  const rowOf = (sid) => rows().find((r) => r.dataset.sid === sid) || null;
  const shown = () => rows().filter((r) => !r.hidden);
  const box = () => list.querySelector('.so-filter-box');
  let drag = null, dragged = false, query = '';
  // The rows that hold the words stay, their names marked; the others are hidden.
  const filter = () => {
    const byId = new Map(sections().map((s) => [s.id, s]));
    list.classList.toggle('is-filtered', !!query.trim());
    for (const r of rows()) {
      const s = byId.get(r.dataset.sid), name = r.querySelector('.so-name');
      r.hidden = !!s && !sectionMatches(s, words, query);
      if (name) name.innerHTML = markHtml(name.textContent, query);
      if (query.trim()) r.title = 'Clear the filter to move sections'; else r.removeAttribute('title');
    }
    const none = list.querySelector('.so-none');
    if (none) none.hidden = !query.trim() || shown().length > 0;
  };
  const draw = (focusSid, onEye = false) => {
    list.innerHTML = outlineFilterHtml(query) + outlineHtml(sections(), words);
    filter();
    thumbs?.(list);
    const on = picked?.() || [];
    for (const r of rows()) r.classList.toggle('is-picked', on.includes(r.dataset.sid));
    const row = focusSid !== undefined ? rowOf(focusSid) : null;
    if (focusSid !== undefined) ((onEye && row?.querySelector('.so-eye')) || (row && !row.hidden && row) || shown()[0] || box() || button).focus({ preventScroll: true });
  };
  const toBox = (at) => { const b = box(); b?.focus({ preventScroll: true }); if (b && at) b.setSelectionRange(at[0], at[1]); };
  const refresh = () => {
    if (list.hidden || drag) return;
    const a = document.activeElement, inList = list.contains(a), inBox = a === box() && a;
    draw(inList && !inBox ? a.closest('.so-row')?.dataset.sid : undefined, inList && a.classList.contains('so-eye'));
    if (inBox) toBox([inBox.selectionStart, inBox.selectionEnd]);
  };
  // The eye: one undo step through the editor, which draws the list again (refresh); the focus stays on this eye.
  const flip = (sid) => { toggleHidden(sid); draw(sid, true); };
  const close = (refocus) => {
    if (list.hidden) return;
    list.hidden = true; button.setAttribute('aria-expanded', 'false');
    query = '';
    if (refocus) button.focus();
  };
  const open = () => {
    // Where the list hangs under the button, for the narrow window's fixed list (editor-shell.css).
    list.style.setProperty('--so-top', `${Math.round(list.parentElement.getBoundingClientRect().top + 44)}px`);
    list.hidden = false; button.setAttribute('aria-expanded', 'true');
    draw(sections()[0]?.id ?? null);
  };
  // A move keeps the focus on the moved row, drawn again by the editor's update (refresh).
  const moveTo = (sid, to) => {
    const from = sections().findIndex((s) => s.id === sid);
    to = Math.max(0, Math.min(sections().length - 1, to));
    if (from < 0 || from === to) return;
    move(from, to);
    draw(sid);
  };
  bindOutlineMenu(list, { state: (row) => { const all = sections(), i = all.findIndex((s) => s.id === row.dataset.sid); return [i, all.length, !!all[i]?.hidden, !!query.trim()]; }, pick: (id, row) => {
    const sid = row.dataset.sid;
    if (id === 'rename') row.dispatchEvent(new KeyboardEvent('keydown', { key: 'F2', bubbles: true })); // section-name.js
    else if (id === 'hide' || id === 'show') { toggleHidden(sid); draw(sid); }
    else if (id === 'top' || id === 'bottom') moveTo(sid, id === 'top' ? 0 : sections().length - 1);
    else ({ duplicate, remove, 'copy-link': copyLink })[id]?.(sid);
  } });
  button.addEventListener('click', () => (list.hidden ? open() : close(true)));
  const clear = () => { query = ''; const b = box(); if (b) b.value = ''; filter(); toBox(); };
  list.addEventListener('input', (e) => { if (e.target === box()) { query = e.target.value; filter(); } });
  list.addEventListener('click', (e) => {
    if (e.target.closest('.so-clear')) { clear(); return; }
    const row = e.target.closest('.so-row');
    if (row && !dragged && e.target.closest('.so-eye')) { flip(row.dataset.sid); return; }
    if (!row || dragged) { dragged = false; return; }
    row.focus({ preventScroll: true });
    if (e.shiftKey && pick) { pick(row.dataset.sid); return; }
    show(row.dataset.sid);
  });
  list.addEventListener('keydown', (e) => {
    if (drag) return;
    // The box's keys are its own: typing, and Cmd+Z undoing it, do not reach the editor.
    if (e.target === box()) {
      if (e.key === 'Tab') { close(false); return; }
      e.stopPropagation();
      const first = shown()[0];
      if (e.key === 'ArrowDown') { e.preventDefault(); first?.focus({ preventScroll: true }); }
      else if (e.key === 'Enter') { e.preventDefault(); if (first) show(first.dataset.sid); }
      else if (e.key === 'Escape') { e.preventDefault(); if (e.target.value) clear(); else close(true); }
      return;
    }
    const eye = document.activeElement?.closest?.('.so-eye');
    const all = shown(), at = all.indexOf(eye ? eye.closest('.so-row') : document.activeElement);
    const row = all[at];
    let to = null;
    if (row && (e.key === 'ArrowRight' || e.key === 'ArrowLeft') && !e.altKey) {
      e.preventDefault(); e.stopPropagation();
      (e.key === 'ArrowRight' ? row.querySelector('.so-eye') : row).focus({ preventScroll: true });
      return;
    }
    if (eye && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); e.stopPropagation(); flip(row.dataset.sid); return; }
    if (e.altKey && row && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) { e.preventDefault(); e.stopPropagation(); if (!query.trim()) moveTo(row.dataset.sid, at + (e.key === 'ArrowUp' ? -1 : 1)); return; }
    if (row && e.key.length === 1 && e.key !== ' ' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const i = nextByLetter(all.map((r) => r.querySelector('.so-name')?.textContent || ''), at, e.key);
      e.preventDefault(); e.stopPropagation();
      all[i]?.focus({ preventScroll: true });
      return;
    }
    if (e.key === 'ArrowDown') to = Math.min(all.length - 1, at + 1);
    else if (e.key === 'ArrowUp' && at === 0) { e.preventDefault(); e.stopPropagation(); toBox(); return; }
    else if (e.key === 'ArrowUp') to = at < 0 ? all.length - 1 : Math.max(0, at - 1);
    else if (e.key === 'Home') to = 0;
    else if (e.key === 'End') to = all.length - 1;
    else if (e.key === 'Enter' || e.key === ' ') { if (row) { e.preventDefault(); e.stopPropagation(); show(row.dataset.sid); } return; }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(true); return; }
    else if (e.key === 'Tab') { close(false); return; }
    else return;
    e.preventDefault(); e.stopPropagation();
    all[to]?.focus({ preventScroll: true });
  });
  // The drag: past 6px the row follows the pointer among the others; the let go moves its section there.
  list.addEventListener('pointerdown', (e) => {
    const row = e.target.closest('.so-row');
    if (!row || e.button !== 0 || e.target.closest('.so-eye') || query.trim()) return;
    dragged = false;
    const y0 = e.clientY, sid = row.dataset.sid;
    const order = rows().map((r) => r.dataset.sid);
    let live = false;
    const onMove = (ev) => {
      if (!live) {
        if (Math.abs(ev.clientY - y0) <= 6) return;
        live = true; drag = { sid }; row.classList.add('is-slot');
      }
      ev.preventDefault();
      const others = rows().filter((r) => r !== row);
      const next = others.find((r) => { const b = r.getBoundingClientRect(); return ev.clientY < b.top + b.height / 2; }) || null;
      if (row.nextSibling !== next) list.insertBefore(row, next);
    };
    const stop = () => {
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerup', onUp);
      document.removeEventListener('pointercancel', giveUp);
      document.removeEventListener('keydown', onKey, true);
      row.classList.remove('is-slot');
      drag = null;
    };
    const giveUp = () => { const was = live; stop(); if (was) { dragged = true; draw(sid); } }; // the order as it was
    const onKey = (ev) => { if (ev.key === 'Escape' && live) { ev.preventDefault(); ev.stopPropagation(); giveUp(); } };
    const onUp = () => {
      const was = live; stop();
      if (!was) return;
      dragged = true;
      const to = rows().indexOf(row);
      if (to === order.indexOf(sid)) { draw(sid); return; }
      moveTo(sid, to);
    };
    document.addEventListener('pointermove', onMove);
    document.addEventListener('pointerup', onUp);
    document.addEventListener('pointercancel', giveUp);
    document.addEventListener('keydown', onKey, true);
  });
  document.addEventListener('pointerdown', (e) => { if (!list.hidden && !drag && !list.contains(e.target) && !button.contains(e.target)) close(false); }, true);
  return { open, close, refresh };
}
