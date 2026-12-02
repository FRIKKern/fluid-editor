// Hidden blocks list (ours, not read on the oracle): beside the top bar's Show Hidden Blocks switch (hidden-show.js), a
// small count of the blocks hidden in the view shown, desktop or Mobile. A press on the count opens a menu of them by
// section ('Hero · Button: Book now'), each row with Display Block. A press on a row jumps to the block's faded box
// (jump(sid, bid): Show Hidden Blocks turns on if it is off, and the box's Display Block button takes the focus). Display
// Block here is the box's own (show(sid, bid), one undo step) and the row leaves the list. ArrowUp/ArrowDown move between
// rows, ArrowLeft/ArrowRight between a row and its Display Block, Home/End to the ends; Enter presses; Escape closes and
// gives the focus back to the count. Off in Preview, never on the published page; nothing is stored.

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// The blocks hidden in view, by section, as hidden-show.js draws them: a section's own blocks with an area (a stack's
// child has none). name(sid, bid): the block's name; title(s, i): the section's. Sections with nothing hidden are left out.
export function hiddenGroups(sections, view, name = (sid, bid) => bid, title = (s, i) => s.name || `Section ${i + 1}`) {
  const out = [];
  (sections || []).forEach((s, i) => {
    const rows = (s.blocks || []).filter((b) => { const l = b.layout?.[view]; return l?.hidden && Array.isArray(l.area); })
      .map((b) => ({ bid: b.id, label: name(s.id, b.id) || b.id }));
    if (rows.length) out.push({ sid: s.id, title: title(s, i), rows });
  });
  return out;
}

export const hiddenCount = (groups) => (groups || []).reduce((n, g) => n + g.rows.length, 0);

export const hiddenListHtml = (groups) => `<div class="hl-menu" role="menu" aria-label="Hidden blocks">${(groups || []).map((g) =>
  `<div class="hl-group" role="group" aria-label="${esc(g.title)}">${g.rows.map((r) =>
    `<div class="hl-row" role="none" data-sid="${esc(g.sid)}" data-bid="${esc(r.bid)}">`
    + `<button type="button" class="hl-go" role="menuitem" tabindex="-1"><span class="hl-sec">${esc(g.title)} · </span>${esc(r.label)}</button>`
    + `<button type="button" class="hl-display" role="menuitem" tabindex="-1" aria-label="Display Block ${esc(r.label)}">Display Block</button></div>`).join('')}</div>`).join('')}</div>`;

// button: the Show Hidden Blocks switch; the count goes right after it. sections(), view(), name(sid, bid), preview() as
// bindShowHidden has them. refresh() counts again and redraws an open list; call it whenever the boxes are drawn.
export function bindHiddenList(button, { sections, view, name, show, jump, preview = () => false }) {
  if (!button) return { refresh() {} };
  const d = button.ownerDocument;
  const count = d.createElement('button');
  count.type = 'button';
  count.className = 'tb-hidden-count';
  count.hidden = true;
  count.dataset.dev = '';
  count.dataset.tip = 'List the hidden blocks';
  count.setAttribute('aria-haspopup', 'menu');
  count.setAttribute('aria-expanded', 'false');
  button.after(count);
  const pop = d.createElement('div');
  pop.className = 'hl-pop';
  pop.hidden = true;
  d.body.append(pop);
  let groups = [];
  const isOpen = () => !pop.hidden;
  const rows = () => [...pop.querySelectorAll('.hl-row')];
  // Where the focus is in the list: [row, 0 for the row, 1 for its Display Block], or null.
  const place = () => {
    const el = d.activeElement, row = el?.closest?.('.hl-row');
    return row && pop.contains(row) ? [rows().indexOf(row), el.classList.contains('hl-display') ? 1 : 0] : null;
  };
  const focusAt = (r, c) => {
    const all = rows();
    if (all.length) all[Math.max(0, Math.min(r, all.length - 1))].querySelectorAll('[role="menuitem"]')[c]?.focus();
  };
  const close = (focus) => {
    if (!isOpen()) return;
    pop.hidden = true;
    count.setAttribute('aria-expanded', 'false');
    if (focus) (count.hidden ? button : count).focus();
  };
  const refresh = () => {
    groups = preview() ? [] : hiddenGroups(sections(), view(), name);
    const n = hiddenCount(groups);
    count.hidden = !n;
    count.textContent = String(n);
    count.setAttribute('aria-label', `${n} hidden ${n === 1 ? 'block' : 'blocks'} in this view, list them`);
    if (!isOpen()) return;
    const at = place(), had = pop.contains(d.activeElement);
    if (!n) { close(had); return; }
    pop.innerHTML = hiddenListHtml(groups);
    if (at) focusAt(at[0], at[1]); else if (had) focusAt(0, 0); // a shown block's row is gone: the next takes the focus
  };
  const open = () => {
    refresh();
    if (!groups.length) return;
    pop.innerHTML = hiddenListHtml(groups);
    const r = count.getBoundingClientRect();
    pop.style.left = `${Math.round(r.left)}px`;
    pop.style.top = `${Math.round(r.bottom + 6)}px`;
    pop.hidden = false;
    count.setAttribute('aria-expanded', 'true');
    focusAt(0, 0);
  };
  count.addEventListener('click', () => (isOpen() ? close(true) : open()));
  pop.addEventListener('click', (e) => {
    const b = e.target.closest?.('[role="menuitem"]'), row = b?.closest('.hl-row');
    if (!row) return;
    const { sid, bid } = row.dataset;
    if (b.classList.contains('hl-display')) { b.focus(); show(sid, bid); return; }
    close(false);
    jump(sid, bid);
  });
  pop.addEventListener('keydown', (e) => {
    const at = place(), k = e.key;
    if (!at) return;
    const n = rows().length, [r, c] = at;
    if (k === 'ArrowDown' || k === 'ArrowUp') focusAt((r + (k === 'ArrowDown' ? 1 : -1) + n) % n, c);
    else if (k === 'ArrowRight' || k === 'ArrowLeft') focusAt(r, k === 'ArrowRight' ? 1 : 0);
    else if (k === 'Home' || k === 'End') focusAt(k === 'Home' ? 0 : n - 1, c);
    else if (k === 'Escape') close(true);
    else if (k === 'Tab') close(false);
    else if (k !== 'Enter' && k !== ' ') return;
    if (k !== 'Tab' && k !== 'Enter' && k !== ' ') e.preventDefault(); // Enter and Space press the button as usual
    e.stopPropagation(); // the editor's own keys (nudge, deselect) stay out of the list
  });
  d.addEventListener('pointerdown', (e) => { if (isOpen() && !pop.contains(e.target) && !count.contains(e.target)) close(false); }, true);
  return { refresh, close };
}
