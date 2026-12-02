// Hidden blocks list (ours, not read on the oracle): beside the top bar's Show Hidden Blocks switch, a count of the blocks
// hidden in the view shown (desktop or Mobile); a press on it opens a menu of them grouped by section ('Hero · Button: Book
// now'), with Display Block on each row. A row's press goes to the block's faded box (jump); Display Block shows it again
// in this view (show, one undo step) and the row leaves. Arrow keys, Home, End, Enter and Escape work the menu. Off in
// Preview, never on the published page; nothing is stored.

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// The hidden blocks of view as [{ sid, title, rows: [{ bid, label }] }], one group per section that has any.
// name(sid, bid): the block's name; title(s, i): the section's name. A block counts as hiddenOf (hidden-show.js) counts it:
// hidden in view with an area of its own (hidden-show.js imports this module, so the rule is read here, not imported).
export function hiddenGroups(sections, view, name, title = (s, i) => s.name || `Section ${i + 1}`) {
  const all = sections || [];
  const out = [];
  all.forEach((s, i) => {
    const rows = (s.blocks || []).filter((b) => b.layout?.[view]?.hidden && Array.isArray(b.layout[view].area))
      .map((b) => ({ bid: b.id, label: (name && name(s.id, b.id)) || b.id }));
    if (rows.length) out.push({ sid: s.id, title: title(s, i), rows });
  });
  return out;
}

export const hiddenCount = (groups) => (groups || []).reduce((n, g) => n + g.rows.length, 0);

export function hiddenListHtml(groups) {
  const body = (groups || []).map((g) => `<div class="hl-group" role="group" aria-label="${esc(g.title)}">`
    + g.rows.map((r) => `<div class="hl-row" role="none" data-sid="${esc(g.sid)}" data-bid="${esc(r.bid)}">`
      + `<button type="button" class="hl-go" role="menuitem" tabindex="-1" data-hl-go>${esc(g.title)} · ${esc(r.label)}</button>`
      + `<button type="button" class="hl-show" role="menuitem" tabindex="-1" data-hl-show aria-label="Display Block ${esc(r.label)}">Display Block</button></div>`).join('')
    + '</div>').join('');
  return `<div class="hl-menu" role="menu" aria-label="Hidden blocks">${body || '<div class="hl-none" role="none">No hidden blocks in this view</div>'}</div>`;
}

// button: the top bar switch; the count goes right after it. sections(), view(), name(sid, bid), title(s, i), preview();
// show(sid, bid): Display Block; jump(sid, bid): goes to the block's faded box. refresh() redraws the count and the list.
export function bindHiddenList(button, { sections, view, name, title, preview, show, jump }) {
  if (!button) return { refresh() {} };
  const d = button.ownerDocument;
  const count = d.createElement('button');
  count.type = 'button';
  count.className = 'tb-hidden-count';
  count.hidden = true;
  count.setAttribute('aria-haspopup', 'menu');
  count.setAttribute('aria-expanded', 'false');
  button.after(count);
  const list = d.createElement('div');
  list.className = 'hidden-list';
  list.id = 'hidden-list';
  list.hidden = true;
  count.setAttribute('aria-controls', list.id);
  d.body.append(list);

  const groups = () => hiddenGroups(sections(), view(), name, title);
  const items = () => [...list.querySelectorAll('[role="menuitem"]')];
  const place = () => { const r = count.getBoundingClientRect(); Object.assign(list.style, { left: `${Math.max(8, r.left)}px`, top: `${r.bottom + 6}px` }); };
  const draw = () => { list.innerHTML = hiddenListHtml(groups()); place(); };
  const close = (back) => {
    if (list.hidden) return;
    list.hidden = true;
    count.setAttribute('aria-expanded', 'false');
    if (back) count.focus();
  };
  const open = () => {
    list.hidden = false;
    count.setAttribute('aria-expanded', 'true');
    draw();
    items()[0]?.focus();
  };
  const refresh = () => {
    const off = preview(), n = off ? 0 : hiddenCount(groups());
    count.hidden = !n;
    count.textContent = String(n);
    count.setAttribute('aria-label', `${n} hidden ${n === 1 ? 'block' : 'blocks'} in this view`);
    if (!n) { close(false); return; }
    if (!list.hidden) {
      const at = Math.max(0, items().indexOf(d.activeElement));
      draw();
      if (list.contains(d.activeElement) || d.activeElement === d.body) items()[Math.min(at, items().length - 1)]?.focus();
    }
  };

  count.addEventListener('click', () => (list.hidden ? open() : close(false)));
  list.addEventListener('click', (e) => {
    const row = e.target.closest('.hl-row');
    if (!row) return;
    const { sid, bid } = row.dataset;
    if (e.target.closest('[data-hl-show]')) {
      const at = items().indexOf(e.target.closest('[data-hl-show]'));
      show(sid, bid);
      refresh();
      const all = items();
      all[Math.min(Math.max(0, at - 1), all.length - 1)]?.focus();
      return;
    }
    if (e.target.closest('[data-hl-go]')) { close(false); jump(sid, bid); }
  });
  list.addEventListener('keydown', (e) => {
    const all = items(), at = all.indexOf(d.activeElement);
    let to = -1;
    if (e.key === 'ArrowDown') to = (at + 1) % all.length;
    else if (e.key === 'ArrowUp') to = (at - 1 + all.length) % all.length;
    else if (e.key === 'Home') to = 0;
    else if (e.key === 'End') to = all.length - 1;
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(true); return; }
    else if (e.key === 'Tab') { close(false); return; }
    else return;
    e.preventDefault();
    e.stopPropagation();
    all[to]?.focus();
  });
  d.addEventListener('pointerdown', (e) => { if (!list.hidden && !list.contains(e.target) && !count.contains(e.target)) close(false); }, true);
  return { refresh }; // drawn on the first refresh: the editor's model may not be ready while it binds
}
