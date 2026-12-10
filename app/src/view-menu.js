// The View menu (ours, not read on the oracle): our own switches for the canvas (Autosave and its options, Show Hidden
// Blocks and its count, Animations and Play all, Changes, Reading order, Notes) sit in one popover under a View button
// after Redo, so none of them crosses the page name in the middle of the bar at any width, and the oracle's controls keep
// their measured places (parity/findings/TOPBAR.json). The button discloses the popover (aria-expanded, aria-controls),
// as the Sections list and the developer menu do. Enter or Space on it opens and closes it; ArrowDown opens it on the first
// item, ArrowUp on the last. In it, ArrowDown and ArrowUp go round the items shown, Home and End go to the first and the
// last, Enter or Space presses one and the popover stays open, so several switches can be set in a row. Escape closes it and
// gives the focus back to the button; Tab goes on past it in the bar's order and closes it, and so does a press anywhere
// else (the canvas too, which is an iframe). The lists its items open (Autosave's options, the hidden blocks, Notes) count
// as inside it. The button shows a dot while an overlay is on, red after an autosave that failed, and its name says so.

// The keys the popover keeps from the editor: arrows would move a selected block, Enter and Space start a Text.
const KEPT = new Set(['ArrowDown', 'ArrowUp', 'Home', 'End', 'Escape', 'Enter', ' ']);
// The lists an item opens, appended to the body: a press or the focus in them is still inside the menu.
export const VIEW_LISTS = '.as-list, .hl-pop, #notes-list';
const OVERLAYS = '#hidden-toggle, #anim-marks-toggle, #changes-toggle, #reading-toggle';

// The button's name: 'View options', then what is on (names of the switches on, in order) or that Autosave failed.
export function viewName(on = [], failed = false) {
  const parts = [];
  if (failed) parts.push('Autosave failed');
  if (on.length) parts.push(`${on.join(', ')} on`);
  return parts.length ? `View options, ${parts.join('; ')}` : 'View options';
}

// Where the popover goes: under the button (r), its left edge with the button's, kept gap px inside a window vw wide;
// below floor too (the bar's bottom when the bar is stacked and the page name sits under the button), so it never
// covers the name.
export function popPlace(r, width, vw, floor = 0, gap = 8) {
  const left = Math.max(gap, Math.min(r.left, vw - gap - width));
  return { left: Math.round(left), top: Math.round(Math.max(r.bottom + 6, floor + 4)) };
}

// The item a key goes to among n items from at (-1: none focused): null for a key that moves nothing.
export function stepTo(key, at, n) {
  if (!n) return null;
  if (key === 'Home') return 0;
  if (key === 'End') return n - 1;
  if (key === 'ArrowDown') return at < 0 ? 0 : (at + 1) % n;
  if (key === 'ArrowUp') return at < 0 ? n - 1 : (at - 1 + n) % n;
  return null;
}

const shown = (e) => !e.disabled && !e.hidden && e.getClientRects().length > 0;
const nameOf = (b) => b.getAttribute('aria-label') || b.textContent.trim();

export function bindViewMenu({ toggle, pop, frame }) {
  if (!toggle || !pop) return { close() {}, sync() {} };
  const doc = toggle.ownerDocument, win = doc.defaultView, wrap = toggle.parentElement;
  const items = () => [...pop.querySelectorAll('button')].filter(shown);
  const inside = (t) => !!t && (wrap.contains(t) || !!t.closest?.(VIEW_LISTS));
  const place = () => {
    const r = toggle.getBoundingClientRect(), bar = toggle.closest('.bar'), name = bar?.querySelector('.bar-center');
    const floor = name && name.getBoundingClientRect().top >= r.bottom ? bar.getBoundingClientRect().bottom : 0;
    const { left, top } = popPlace(r, pop.getBoundingClientRect().width, win.innerWidth, floor);
    pop.style.left = `${left}px`;
    pop.style.top = `${top}px`;
  };
  const open = (focus) => {
    if (pop.hidden) { pop.hidden = false; toggle.setAttribute('aria-expanded', 'true'); place(); }
    const all = items();
    if (focus === 'first') all[0]?.focus();
    if (focus === 'last') all.at(-1)?.focus();
  };
  const close = (refocus) => {
    if (pop.hidden) return;
    const had = pop.contains(doc.activeElement);
    pop.hidden = true;
    toggle.setAttribute('aria-expanded', 'false');
    if (refocus || had) toggle.focus();
  };
  const sync = () => {
    const on = [...pop.querySelectorAll(OVERLAYS)].filter((b) => b.getAttribute('aria-checked') === 'true').map(nameOf);
    const failed = !!pop.querySelector('.tb-autosave.is-failed');
    toggle.classList.toggle('is-on', on.length > 0);
    toggle.classList.toggle('is-failed', failed);
    toggle.setAttribute('aria-label', viewName(on, failed));
  };
  toggle.addEventListener('click', () => (pop.hidden ? open() : close(false)));
  toggle.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); e.stopPropagation(); open(e.key === 'ArrowDown' ? 'first' : 'last'); }
    else if (e.key === 'Escape' && !pop.hidden) { e.preventDefault(); e.stopPropagation(); close(true); }
  });
  pop.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || !KEPT.has(e.key)) return;
    e.stopPropagation();
    if (e.key === 'Escape') { e.preventDefault(); close(true); return; }
    const all = items(), to = stepTo(e.key, all.indexOf(doc.activeElement), all.length);
    if (to === null) return; // Enter and Space: the button's own press
    e.preventDefault();
    all[to].focus();
  });
  // Tab out of it, or the focus taken elsewhere: closed. A press on its own padding leaves no relatedTarget: kept.
  wrap.addEventListener('focusout', (e) => { if (e.relatedTarget && !inside(e.relatedTarget)) close(false); });
  const pressAway = (e) => { if (!inside(e.target)) close(false); };
  doc.addEventListener('pointerdown', pressAway, true);
  const bindFrame = () => {
    const d = frame?.contentDocument;
    if (!d || d.__viewMenuBound) return;
    d.__viewMenuBound = true;
    d.addEventListener('pointerdown', () => close(false), true);
  };
  frame?.addEventListener('load', bindFrame);
  bindFrame();
  win.addEventListener('resize', () => { if (!pop.hidden) place(); });
  new MutationObserver(sync).observe(pop, { subtree: true, attributes: true, attributeFilter: ['aria-checked', 'class'] });
  sync();
  return { open, close, sync };
}
