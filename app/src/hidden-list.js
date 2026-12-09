// The hidden-blocks list (ours, not read on the oracle): a small count after the top bar's Show Hidden Blocks switch, of
// the blocks hidden in the view shown (desktop or Mobile); a press on it opens a menu of them by section, 'Hero · Button'.
// A row's press scrolls the canvas to the block's faded box, Show Hidden Blocks turned on if it was off; its Display Block
// shows the block again in this view (one undo step) and the row leaves. Arrow keys, Enter and Escape. Off in Preview,
// never on the published page; nothing is stored. hidden-show.js imports this, so the hidden test is read here as there
// (hiddenOf: a section's own blocks with hidden set on their area in view), not imported back.

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// The hidden blocks of view by section, in page order: [{ sid, title, rows: [{ bid, label }] }]. name(sid, bid) is the
// block's name; title(s, i) the section's, its own name or its place by default.
export function hiddenGroups(sections, view, name = () => '', title = (s, i) => s.name || `Section ${i + 1}`) {
  const out = [];
  (sections || []).forEach((s, i) => {
    const rows = (s.blocks || []).filter((b) => { const l = b.layout?.[view]; return l?.hidden && Array.isArray(l.area); })
      .map((b) => ({ bid: b.id, label: name(s.id, b.id) || 'Block' }));
    if (rows.length) out.push({ sid: s.id, title: title(s, i), rows });
  });
  return out;
}

export const hiddenCount = (groups) => (groups || []).reduce((n, g) => n + g.rows.length, 0);

// The menu's insides: each row its jump and its Display Block; every press a menu item.
export function hiddenListHtml(groups) {
  const rows = (groups || []).flatMap((g) => g.rows.map((r) => {
    const label = `${g.title} · ${r.label}`;
    return `<div class="hl-row" role="none"><button type="button" class="hl-jump" role="menuitem" data-sid="${esc(g.sid)}" data-bid="${esc(r.bid)}">${esc(label)}</button>`
      + `<button type="button" class="hl-display" role="menuitem" data-sid="${esc(g.sid)}" data-bid="${esc(r.bid)}" aria-label="Display Block ${esc(label)}">Display Block</button></div>`;
  }));
  return `<div class="hl-menu" role="menu" aria-label="Hidden blocks">${rows.join('')}</div>`;
}

// button: the switch, the count goes after it. sections(), view(), name(sid, bid), title(s, i), preview(): as the switch
// reads them; show(sid, bid): Display Block; jump(sid, bid): to the block's box. update() draws the count again.
export function bindHiddenList(button, { sections, view, name, title, show, jump, preview = () => false }) {
  if (!button) return { update() {} };
  const d = button.ownerDocument;
  const count = d.createElement('button');
  count.type = 'button';
  count.className = 'tb-hidden-count';
  count.dataset.dev = '';
  count.hidden = true;
  count.setAttribute('aria-haspopup', 'menu');
  count.setAttribute('aria-expanded', 'false');
  const wrap = d.createElement('div');
  wrap.className = 'hl-pop';
  wrap.dataset.dev = '';
  wrap.hidden = true;
  button.after(count);
  d.body.append(wrap);
  const groups = () => hiddenGroups(sections(), view(), name, title);
  const items = () => [...wrap.querySelectorAll('[role="menuitem"]')];
  const close = (focus) => { if (wrap.hidden) return; wrap.hidden = true; count.setAttribute('aria-expanded', 'false'); if (focus && !count.hidden) count.focus(); };
  const fill = (at = 0) => {
    wrap.innerHTML = hiddenListHtml(groups());
    const all = items();
    if (!all.length) { close(false); return; }
    all[Math.min(at, all.length - 1)].focus();
  };
  const open = () => {
    const r = count.getBoundingClientRect();
    wrap.hidden = false;
    // Kept 8px inside the window: in the View menu on a phone the count is near the right edge (view-menu.js).
    wrap.style.left = `${Math.round(Math.max(8, Math.min(r.left, d.defaultView.innerWidth - 8 - wrap.offsetWidth)))}px`;
    wrap.style.top = `${Math.round(r.bottom + 6)}px`;
    count.setAttribute('aria-expanded', 'true');
    fill(0);
  };
  const press = (o) => {
    const { sid, bid } = o.dataset;
    if (o.classList.contains('hl-display')) {
      const at = items().indexOf(o);
      show(sid, bid);
      if (!wrap.hidden) fill(Math.max(at - 1, 0));
      return;
    }
    close(false);
    jump(sid, bid);
  };
  const update = () => {
    const n = preview() ? 0 : hiddenCount(groups());
    count.hidden = n === 0;
    count.textContent = String(n);
    count.setAttribute('aria-label', `${n} hidden block${n === 1 ? '' : 's'} in this view`);
    if (!n) close(false);
    else if (!wrap.hidden && !wrap.contains(d.activeElement)) wrap.innerHTML = hiddenListHtml(groups());
  };
  count.addEventListener('click', () => (wrap.hidden ? open() : close(false)));
  wrap.addEventListener('click', (e) => { const o = e.target.closest('[role="menuitem"]'); if (o) { e.preventDefault(); press(o); } });
  wrap.addEventListener('keydown', (e) => {
    const all = items(), at = all.indexOf(d.activeElement);
    e.stopPropagation();
    if (e.key === 'Escape' || e.key === 'Tab') { if (e.key === 'Escape') e.preventDefault(); close(e.key === 'Escape'); return; }
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (at >= 0) press(all[at]); return; }
    const to = { ArrowDown: Math.min(at + 1, all.length - 1), ArrowUp: Math.max(at - 1, 0), Home: 0, End: all.length - 1 }[e.key];
    if (to === undefined || !all.length) return;
    e.preventDefault();
    all[to].focus();
  });
  d.addEventListener('pointerdown', (e) => { if (!wrap.contains(e.target) && !count.contains(e.target)) close(false); });
  return { update };
}
