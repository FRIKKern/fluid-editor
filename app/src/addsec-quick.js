// A blank section without the Add a Section dialog (ours, not read on the oracle). Alt (Option) held while pressing a
// section's top or bottom Add Section adds a blank section there at once; Alt+Shift+N on the canvas, with no text being
// written and no field focused, adds one below the section under the pointer, else the one across the canvas's middle.
// The new section comes into view with its Add Block open, the focus in Search. One undo step, 'Added a blank section',
// as Add a Section's Blank tile makes. Not in Preview, nor in the footer.
import { blankSection } from './add-section.js';

// On e.code: Option changes e.key on macOS.
export const isQuickAddKey = (e) => e.code === 'KeyN' && e.altKey && e.shiftKey && !e.metaKey && !e.ctrlKey;

// The section under the pointer, else the one across the middle of the canvas.
export function quickAddSection({ doc, hoverSid }) {
  if (hoverSid) return hoverSid;
  const mid = doc.defaultView.innerHeight / 2;
  const at = [...doc.querySelectorAll('section[data-section-id]')].find((el) => { const q = el.getBoundingClientRect(); return q.top <= mid && q.bottom > mid; });
  return at?.dataset.sectionId || null;
}

// model() the page model; ok(sid) says the section may take one (on the page, not the footer, not in Preview);
// before() ends what is open; commit(before, label) one undo step; render() draws the page; reveal(sid) brings the
// new section into view with its Add Block open.
export function bindQuickAdd({ model, ok, newId, before, commit, render, reveal }) {
  return {
    add(sid, below = true) {
      if (!ok(sid)) return null;
      before();
      const m = model(), was = JSON.stringify(m), s = blankSection(newId());
      const i = m.sections.findIndex((x) => x.id === sid);
      m.sections.splice(i < 0 ? m.sections.length : i + (below ? 1 : 0), 0, s);
      commit(was, 'Added a blank section');
      render();
      reveal(s.id);
      return s.id;
    },
  };
}
