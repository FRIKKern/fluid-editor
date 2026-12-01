// The Sections list in the top bar (ours, not read on the oracle). The button opens a panel listing the page's sections
// top to bottom, each named by its first words as Save Section names it (else 'Blank section') with its block count.
// A press on a row shows that section in the canvas. Dragging a row, or Alt+ArrowUp/Alt+ArrowDown on a focused row,
// moves the section to that place in one undo step (move(from, to)), as Move Up and Move Down do one place at a time.
// ArrowUp/ArrowDown, Home and End move between rows; Escape or a pointercancel during a row drag put the order back;
// Escape closes the panel and gives the focus to the button. refresh() draws it again after an undo or redo.
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// A stack's blocks count too; entities read as text; a no-break space stays (Save Section's name).
export function sectionName(s, words) {
  const html = s.blocks.flatMap((b) => [b, ...(b.children || [])]).map(words).join(' ');
  const text = new DOMParser().parseFromString(html, 'text/html').body.textContent.replace(/[ \t\n\r\f]+/g, ' ').trim();
  return text ? text.split(' ').slice(0, 5).join(' ') : 'Blank section';
}
export const blockCount = (s) => s.blocks.length;
export const outlineHtml = (sections, words) => sections.map((s, i) => {
  const name = sectionName(s, words), n = blockCount(s);
  return `<li class="so-row" tabindex="-1" data-sid="${esc(s.id)}" aria-label="${esc(name)}, ${n} ${n === 1 ? 'block' : 'blocks'}, ${i + 1} of ${sections.length}"><span class="so-name">${esc(name)}</span><span class="so-count">${n}</span></li>`;
}).join('');

export function bindSectionOutline(button, list, { sections, words, move, show }) {
  const rows = () => [...list.querySelectorAll('.so-row')];
  const rowOf = (sid) => rows().find((r) => r.dataset.sid === sid) || null;
  let drag = null, dragged = false;
  const draw = (focusSid) => {
    list.innerHTML = outlineHtml(sections(), words);
    if (focusSid !== undefined) (rowOf(focusSid) || rows()[0] || button).focus({ preventScroll: true });
  };
  const refresh = () => {
    if (list.hidden || drag) return;
    const had = list.contains(document.activeElement) ? document.activeElement.dataset.sid : undefined;
    draw(had);
  };
  const close = (refocus) => {
    if (list.hidden) return;
    list.hidden = true; button.setAttribute('aria-expanded', 'false');
    if (refocus) button.focus();
  };
  const open = () => {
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
  button.addEventListener('click', () => (list.hidden ? open() : close(true)));
  list.addEventListener('click', (e) => {
    const row = e.target.closest('.so-row');
    if (!row || dragged) { dragged = false; return; }
    row.focus({ preventScroll: true });
    show(row.dataset.sid);
  });
  list.addEventListener('keydown', (e) => {
    if (drag) return;
    const all = rows(), at = all.indexOf(document.activeElement);
    const row = all[at];
    let to = null;
    if (e.altKey && row && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) { e.preventDefault(); e.stopPropagation(); moveTo(row.dataset.sid, at + (e.key === 'ArrowUp' ? -1 : 1)); return; }
    if (e.key === 'ArrowDown') to = Math.min(all.length - 1, at + 1);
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
    if (!row || e.button !== 0) return;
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
