// Where a step happened (ours, not read on the oracle): Undo, Redo and their history menus add the section a step touched
// when it is not the one in view: 'Moved the Text "Welcome" in About'. A section goes by its own name, else its first
// words, as the Sections list names it, cut at WORDS_CUT letters; a step on several sections says 'in 2 sections'; one on
// the site as a whole (Site Styles, the footer, the Announcement Bar) names no section and says nothing more. Only what is
// shown changes: the stored label stays as it is (checks and undo-keep.js read it).
import { cut } from './step-words.js';
import { firstWords } from './page-sections.js';

// The page's sections a stored label names: a section by its id, a block by the section that holds it, in page order.
// Only the page's own sections count (the footer is the site's).
export function stepSections(label, model) {
  const ids = new Set(String(label || '').split(/\s+/).filter(Boolean));
  if (!ids.size) return [];
  return (model?.sections || []).filter((s) => ids.has(s.id) || (s.blocks || []).some((b) => ids.has(b.id) || (b.children || []).some((c) => ids.has(c.id)))).map((s) => s.id);
}

// sids: the sections a step touched; inView: the section in view, left out so the common case stays short.
export function placeWords(sids, model, inView) {
  const list = [...new Set(sids || [])];
  if (list.length > 1) return ` in ${list.length} sections`;
  if (!list.length || list[0] === inView) return '';
  const s = (model?.sections || []).find((x) => x.id === list[0]);
  return s ? ` in ${cut(firstWords(s))}` : '';
}

// The section in view in the canvas: the one a step's own section (prefer) when any of it shows, else the one across
// the middle of the window, else none.
export function viewSectionId(doc, prefer) {
  const win = doc?.defaultView;
  if (!win) return null;
  const h = win.innerHeight, all = [...doc.querySelectorAll('#page section[data-section-id]')];
  const shows = (el) => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < h; };
  const own = prefer && all.find((el) => el.dataset.sectionId === prefer);
  if (own && shows(own)) return prefer;
  const mid = all.find((el) => { const r = el.getBoundingClientRect(); return r.top <= h / 2 && r.bottom > h / 2; });
  return mid ? mid.dataset.sectionId : null;
}

// The words shown for a stored label: stepWords' plain words (words) and the place, when the step is not in view.
export function withPlace(words, label, model, doc) {
  if (!words || words === 'Edit') return words;
  const sids = stepSections(label, model);
  return sids.length ? `${words}${placeWords(sids, model, viewSectionId(doc, sids.length === 1 ? sids[0] : null))}` : words;
}
