// Show Hidden Blocks (ours, not read on the oracle): a switch in the top bar, or Cmd+Shift+. (Ctrl+Shift+. off a Mac),
// draws every block hidden in the current view, desktop or Mobile, as a faded dashed box (.fe-hidden-box) on its area, with
// an eye-off mark, its name and a Display Block button, on every section at once. Display Block shows the block again in
// this view as Layers' eye does (one undo step) and the box becomes the block. A box takes no pointer but its button, so it
// cannot be dragged, picked or copied. Off in Preview, never on the published page (editor layers, not the model). Kept
// for the session.

import './focus-view.js'; // Focus view, Cmd+. without Shift (focus-view.js), bound on load
import { bindHiddenList } from './hidden-list.js'; // the switch's count and its list of hidden blocks

const KEY = 'fe-show-hidden';
let on = (() => { try { return sessionStorage.getItem(KEY) === '1'; } catch { return false; } })();

export const hiddenShown = () => on;
export const isHiddenKey = (e) => (e.metaKey || e.ctrlKey) && e.shiftKey && !e.altKey && !e.repeat && e.code === 'Period';

// The blocks of the sections hidden in view, each with its section and area. A stack's child has no area of its own in the
// section, so only the section's own blocks count.
export function hiddenOf(sections, view, lay = (b) => b.layout?.[view]) {
  const out = [];
  for (const s of sections || []) for (const b of s.blocks || []) {
    const l = lay(b);
    if (l?.hidden && Array.isArray(l.area)) out.push({ sid: s.id, bid: b.id, area: l.area });
  }
  return out;
}

const EYE_OFF = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12s3.5-6 9-6 9 6 9 6-3.5 6-9 6-9-6-9-6z"/><circle cx="12" cy="12" r="2.5"/><path d="M4 4l16 16"/></svg>';

// sections(): the model's sections on the canvas; view(): 'desktop' or 'mobile'; fe(sid): the section's grid element, or
// null; name(sid, bid): the block's name; show(sid, bid): Display Block; preview(): the canvas is previewed;
// button: the top bar switch; title(s, i): a section's name, for the list beside the switch (hidden-list.js).
export function bindShowHidden({ sections, view, fe, name, show, preview, button, title }) {
  let list = null;
  const paint = (sids) => {
    const all = sections(), want = new Set(sids || all.map((s) => s.id));
    const boxes = !on || preview() ? [] : hiddenOf(all.filter((s) => want.has(s.id)), view());
    for (const sid of want) for (const el of fe(sid)?.querySelectorAll(':scope > .fe-hidden-box') || []) el.remove();
    for (const h of boxes) {
      const host = fe(h.sid);
      if (!host) continue;
      const d = host.ownerDocument, box = d.createElement('div');
      box.className = 'fe-hidden-box';
      box.dataset.for = h.bid;
      box.style.gridArea = h.area.join(' / ');
      const tag = d.createElement('div');
      tag.className = 'fe-hidden-tag';
      tag.innerHTML = EYE_OFF;
      const label = d.createElement('span');
      label.textContent = name(h.sid, h.bid);
      const btn = d.createElement('button');
      btn.type = 'button';
      btn.className = 'fe-hidden-display';
      btn.textContent = 'Display Block';
      btn.setAttribute('aria-label', `Display Block ${label.textContent}`);
      // The press is the button's alone: no pick, marquee or drag starts under it.
      btn.addEventListener('pointerdown', (e) => e.stopPropagation());
      btn.addEventListener('click', (e) => { e.stopPropagation(); e.preventDefault(); show(h.sid, h.bid); });
      tag.append(label, btn);
      box.append(tag);
      host.append(box);
    }
    list?.refresh();
  };
  const mark = () => { button?.setAttribute('aria-checked', String(on)); button?.classList.toggle('is-on', on); };
  const toggle = () => {
    on = !on;
    try { sessionStorage.setItem(KEY, on ? '1' : '0'); } catch {}
    mark();
    paint();
    return on;
  };
  // A row of the list: Show Hidden Blocks on if it is off, the block's box scrolled to and its Display Block focused.
  const jump = (sid, bid) => {
    if (!on) toggle();
    const box = [...(fe(sid)?.querySelectorAll(':scope > .fe-hidden-box') || [])].find((el) => el.dataset.for === bid);
    box?.scrollIntoView({ block: 'center' });
    box?.querySelector('.fe-hidden-display')?.focus({ preventScroll: true });
  };
  list = bindHiddenList(button, { sections, view, preview, title, jump, show: (sid, bid) => show(sid, bid), name: (sid, bid) => name(sid, bid) });
  mark();
  button?.addEventListener('click', () => toggle());
  return { redraw: paint, toggle, refresh: () => list.refresh() };
}
