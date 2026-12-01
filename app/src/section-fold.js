// Fold a section (ours, not read on the oracle). The section card's Fold draws the section on the canvas as a 44 px bar
// with its name (its first words, as the Sections list names it), its block count and an Unfold button, so the sections
// around it sit close together; Alt+press folds every other section and leaves this one open. It is the editor's view
// only: the model, the undo steps, the published page and Preview are untouched (editor-frame.css draws the bar only
// outside Preview). The folds last for the session. A folded section's grid is not drawn, so it takes no drops; the
// editor lets a selected block in it go, and Find and Undo open a section they reach into.
import { sectionName, blockCount } from './section-outline.js';

export function sectionFolds({ words, unfolded }) {
  const folded = new Set();
  return {
    has: (sid) => folded.has(sid),
    // others: every section id of the page, all folded but sid.
    fold(sid, others = null) {
      if (others) { for (const id of others) if (id !== sid) folded.add(id); folded.delete(sid); } else folded.add(sid);
    },
    open: (sid) => folded.delete(sid),
    // Marks the drawn section and gives it its bar; a section not folded loses both.
    draw(el, s) {
      if (!el) return;
      el.querySelector(':scope > .fe-fold-bar')?.remove();
      if (!s || !folded.has(s.id)) { delete el.dataset.feFolded; return; }
      el.dataset.feFolded = '';
      const d = el.ownerDocument, bar = d.createElement('div'), n = blockCount(s);
      bar.className = 'fe-fold-bar';
      const name = d.createElement('span'), count = d.createElement('span'), btn = d.createElement('button');
      name.className = 'fe-fold-name'; name.textContent = sectionName(s, words);
      count.className = 'fe-fold-count'; count.textContent = `${n} ${n === 1 ? 'block' : 'blocks'}`;
      btn.type = 'button'; btn.className = 'fe-fold-open'; btn.textContent = 'Unfold';
      btn.setAttribute('aria-label', `Unfold ${name.textContent}`);
      bar.append(name, count, btn);
      // The canvas's own presses (select, marquee) stay out of the bar.
      for (const t of ['pointerdown', 'mousedown', 'dblclick']) bar.addEventListener(t, (e) => e.stopPropagation());
      btn.addEventListener('click', (e) => { e.stopPropagation(); folded.delete(s.id); unfolded(s.id); });
      el.append(bar);
    },
  };
}
