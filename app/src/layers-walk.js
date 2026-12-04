// Layers walks the page's sections (ours, not read on the oracle). Right of the title sit a Previous section and a Next
// section arrow; PageUp and PageDown with the focus in the panel do the same. A press shows the blocks of the section above
// or below in the same panel, moves the panel under that section's top left, scrolls the canvas so the section's top is in
// view and puts the focus on its first row. The title reads 'Layers · Section 3 of 7'. The arrows are off at the first and
// the last section; a section hidden in this view is still listed (the panel then stays where it is). The walk picks no
// block; a selected block its scroll takes wholly out of the canvas is let go, as any scroll does (U9).
//
// ed: { sids() -> the page's section ids in order, open(sid) -> Layers drawn on sid, sectionEl(sid), frame(), stage() }

const chevron = (d) => `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const INSET = { left: 11, top: 60 }; // the panel's place from the section's top left, about where the Layers pill opens it

export const walkTitle = (k, n) => `Layers · Section ${k + 1} of ${n}`;

export function bindLayersWalk(panel, ed) {
  const bar = document.createElement('span');
  bar.className = 'lp-walk';
  const arrow = (dir, label, d) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'lp-walk-btn'; b.dataset.walk = String(dir);
    b.setAttribute('aria-label', label); b.title = label; b.innerHTML = chevron(d);
    bar.append(b);
    return b;
  };
  const prev = arrow(-1, 'Previous section', 'M6 15l6-6 6 6'), next = arrow(1, 'Next section', 'M6 9l6 6 6-6');
  const at = () => ed.sids().indexOf(panel.dataset.sid);

  // The canvas scrolls the section's top into view and the panel goes under its top left, in the stage's room.
  const place = (sid) => {
    const el = ed.sectionEl(sid), q = el?.getBoundingClientRect();
    if (!q || (!q.width && !q.height)) return; // hidden in this view
    el.scrollIntoView({ block: 'start', behavior: 'instant' });
    const r = el.getBoundingClientRect(), fr = ed.frame().getBoundingClientRect(), st = ed.stage().getBoundingClientRect();
    panel.style.left = `${Math.max(0, fr.left + r.left - st.left + INSET.left)}px`;
    panel.style.top = `${Math.max(0, fr.top + Math.max(0, r.top) - st.top + INSET.top)}px`;
  };
  const go = (dir) => {
    const ids = ed.sids(), k = at(), to = ids[k + dir];
    if (k < 0 || !to || panel.hidden) return;
    ed.open(to);
    place(to);
    (panel.querySelector('li[data-layer]:not([hidden])') || (dir < 0 ? prev : next)).focus({ preventScroll: true });
  };

  bar.addEventListener('pointerdown', (e) => e.stopPropagation()); // a press on an arrow starts no row drag
  bar.addEventListener('click', (e) => {
    const b = e.target.closest('[data-walk]');
    if (!b) return;
    e.stopPropagation();
    if (b.getAttribute('aria-disabled') !== 'true') go(Number(b.dataset.walk));
  });
  panel.addEventListener('keydown', (e) => {
    if ((e.key !== 'PageUp' && e.key !== 'PageDown') || e.altKey || e.metaKey || e.ctrlKey || e.shiftKey) return;
    if (e.target.matches?.('input, textarea')) return;
    e.preventDefault(); e.stopPropagation();
    go(e.key === 'PageUp' ? -1 : 1);
  });

  return {
    // paint fills the panel; the arrows go after the title, keeping their focus, and the title counts the sections.
    draw(paint) {
      const had = bar.contains(document.activeElement) ? document.activeElement : null;
      paint();
      const title = panel.querySelector('.lp-title');
      if (!title) return;
      const n = ed.sids().length, k = at();
      bar.hidden = k < 0; // the footer is one for the whole site: no walk from it
      if (k >= 0) title.textContent = walkTitle(k, n);
      title.classList.toggle('has-walk', k >= 0);
      prev.setAttribute('aria-disabled', String(k <= 0));
      next.setAttribute('aria-disabled', String(k < 0 || k >= n - 1));
      title.after(bar);
      had?.focus({ preventScroll: true });
    },
  };
}
