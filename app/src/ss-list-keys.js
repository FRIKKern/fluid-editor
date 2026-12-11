// Site Styles' keys (ours, not read on the oracle), as the font list's (font-list.js fontListKey).
// A list row (data-ss-select): Enter, Space or ArrowDown on its button opens it with the focus on the current option.
// In the open list ArrowDown and ArrowUp go round, Home and End go to the ends, a typed letter or digit goes to the next
// option that starts with it; Enter or Space picks as a press does and closes it, Escape or Tab closes it with no change;
// either way the focus goes back to the row's button. The segmented choices (role radiogroup, and Speed) are one Tab stop
// each, held by the picked choice; the arrow keys move and pick.
const SEGS = '[role="radiogroup"], .ss-speeds';
const segItems = (g) => [...g.querySelectorAll('button')];
const segOn = (b) => b.getAttribute('aria-checked') === 'true' || b.getAttribute('aria-pressed') === 'true';
const segKey = (g) => (g.matches('.ss-speeds') ? '.ss-speeds' : `[role="radiogroup"][aria-label="${g.getAttribute('aria-label')}"]`);

// After every draw: one Tab stop per group.
export function ssRoving(host) {
  for (const g of host.querySelectorAll(SEGS)) {
    const items = segItems(g), on = items.find(segOn) || items[0];
    for (const b of items) b.tabIndex = b === on ? 0 : -1;
  }
}
// Any other control (a value box, a slider, + or -, Dark preview, a switch), found again by its tag, its type and its
// data-ss-* attributes (as editor.js keeps a level's opener), else by its name (Base Size's box has no data-ss-*).
const ctlSel = (a) => {
  const own = [...a.attributes].filter((x) => x.name.startsWith('data-ss') || x.name === 'data-v');
  const by = own.length ? own : [...a.attributes].filter((x) => x.name === 'aria-label');
  const type = a.getAttribute('type');
  return by.length ? `${a.localName}${type ? `[type="${CSS.escape(type)}"]` : ''}${by.map((x) => `[${x.name}="${CSS.escape(x.value)}"]`).join('')}` : null;
};
const TABBABLE = 'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]';
// A Tab pressed in the panel, until its task ends: a typed value is stored (and the panel drawn again) while the focus leaves
// the box, so the control Tab was going to is gone by the time the browser moves to it.
const tabbing = new WeakMap();
const keepOf = (host, a) => {
  if (a.matches('[data-ss-select]')) return { sel: `[data-ss-select="${a.dataset.ssSelect}"]` };
  const g = a.closest(SEGS);
  if (g && segItems(g).includes(a)) return { seg: segKey(g) };
  const sel = ctlSel(a);
  return sel ? { sel } : null;
};
// What holds the focus before a draw, so the same control gets it back after (or, during a Tab, the control it was going to;
// scout 8: before, a typed value, + or -, and Dark preview dropped the focus to <body>).
export function ssFocusKeep(host) {
  const a = document.activeElement, tab = tabbing.get(host);
  if (tab && host.contains(tab.from) && (a === tab.from || !host.contains(a))) {
    const all = [...host.querySelectorAll(TABBABLE)].filter((x) => x.tabIndex >= 0 && x.getClientRects().length && !x.closest('[hidden], [inert]'));
    const at = all.indexOf(tab.from), to = at < 0 ? tab.from : all[at + (tab.back ? -1 : 1)];
    return to ? keepOf(host, to) : null;
  }
  if (!a || !host.contains(a)) return null;
  return keepOf(host, a);
}
export function ssFocusBack(host, keep) {
  if (!keep || host.contains(document.activeElement)) return;
  if (keep.sel) host.querySelector(keep.sel)?.focus({ preventScroll: true });
  else if (keep.seg) { const g = host.querySelector(keep.seg); if (g) (segItems(g).find(segOn) || segItems(g)[0])?.focus({ preventScroll: true }); }
}

// close: puts the list away and draws the panel again.
export function bindSsListKeys(host, { close }) {
  const rowBtn = (key) => host.querySelector(`[data-ss-select="${key}"]`);
  const back = (key) => rowBtn(key)?.focus({ preventScroll: true });
  host.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented) return;
    const t = e.target;
    // A row's button: open, with the focus on the current option.
    if (t.matches?.('button[data-ss-select]:not([data-ss-fc-theme])') && (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown')) {
      const key = t.dataset.ssSelect, list = () => rowBtn(key)?.parentElement.querySelector('.ss-options[role="listbox"]');
      if (e.key === 'ArrowDown' && t.getAttribute('aria-expanded') === 'true' && !list()) return;
      e.preventDefault(); e.stopPropagation();
      if (e.repeat) return;
      if (!(e.key === 'ArrowDown' && list())) t.click();
      const l = list();
      if (l) (l.querySelector('[role="option"][aria-selected="true"]') || l.querySelector('[role="option"]'))?.focus({ preventScroll: true });
      else back(key);
      return;
    }
    // An open list's option.
    const l = t.closest?.('.ss-options[role="listbox"]');
    if (l && t.matches('[role="option"]')) {
      const opts = [...l.querySelectorAll('[role="option"]')], at = opts.indexOf(t), key = t.dataset.ssSet, n = opts.length;
      const go = (o) => { e.preventDefault(); e.stopPropagation(); o?.focus({ preventScroll: true }); };
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault(); e.stopPropagation();
        if (e.repeat) return;
        t.click();
        if (host.contains(l)) close(); // a pick of the current value changes nothing, so nothing drew the list away
        back(key);
        return;
      }
      if (e.key === 'Escape' || e.key === 'Tab') { e.preventDefault(); e.stopPropagation(); close(); back(key); return; }
      const to = { ArrowDown: (at + 1) % n, ArrowUp: (at - 1 + n) % n, Home: 0, End: n - 1 }[e.key];
      if (to !== undefined) return go(opts[to]);
      if (e.key.length === 1 && /\w/.test(e.key)) {
        const k = e.key.toLowerCase();
        for (let i = 1; i <= n; i++) { const o = opts[(at + i) % n]; if (o.textContent.trim().toLowerCase().startsWith(k)) return go(o); }
      }
      return;
    }
    // A segmented choice: the arrows move and pick.
    const g = t.closest?.(SEGS);
    if (!g || !segItems(g).includes(t)) return;
    const items = segItems(g), at = items.indexOf(t), n = items.length;
    const to = { ArrowRight: (at + 1) % n, ArrowDown: (at + 1) % n, ArrowLeft: (at - 1 + n) % n, ArrowUp: (at - 1 + n) % n, Home: 0, End: n - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault(); e.stopPropagation();
    const sel = segKey(g);
    items[to].click();
    const g2 = host.querySelector(sel);
    if (g2) (segItems(g2).find(segOn) || segItems(g2)[to])?.focus({ preventScroll: true });
  });
  // After the keys above (an open list takes its own Tab): a Tab that leaves a control to the browser.
  host.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab' || e.defaultPrevented) return;
    const tab = { from: e.target, back: e.shiftKey };
    tabbing.set(host, tab);
    setTimeout(() => { if (tabbing.get(host) === tab) tabbing.delete(host); });
  });
}
