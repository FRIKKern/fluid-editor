// Where a step happened, added to its plain words in Undo, Redo and their history menus (ours, not read on the oracle):
// 'Moved the Text "Welcome" in About'. The stored label stays as it is; its block and section ids are looked up on the
// page now. A section goes by its own name, else its first words, as the Sections list names it, cut at WORDS_CUT.
// A step on several sections says 'in 2 sections'; one on the site as a whole (no id in its label) says nothing more,
// and the section in view is left out so the common case stays short.
import { cut } from './step-words.js';
import { firstWords } from './page-sections.js';

// The ids of the sections a stored label touches, in page order: a section named by its id, or the one holding a block.
export function stepSections(label, model) {
  const words = new Set(String(label || '').split(/[\s,;:()"']+/).filter(Boolean)), out = [];
  for (const s of model?.sections || []) {
    if (words.has(s.id) || (s.blocks || []).some((b) => words.has(b.id) || (b.children || []).some((c) => words.has(c.id)))) out.push(s.id);
  }
  return out;
}
// ' in About', ' in 2 sections', or '' (no section, or only the one in view).
export function placeWords(sids, model, inView) {
  const list = [...new Set(sids || [])].filter((id) => (model?.sections || []).some((s) => s.id === id));
  if (list.length > 1) return ` in ${list.length} sections`;
  if (!list.length || list[0] === inView || model.sections.length < 2) return '';
  return ` in ${cut(firstWords(model.sections.find((s) => s.id === list[0])))}`;
}
// The id of the section showing most of itself in the canvas's view, null when none is drawn.
export function viewSection(sections, sectionEl, win) {
  const h = win?.innerHeight || 0;
  let best = null, most = 0;
  for (const s of sections || []) {
    const r = sectionEl(s.id)?.getBoundingClientRect(), seen = r ? Math.min(r.bottom, h) - Math.max(r.top, 0) : 0;
    if (seen > most) { most = seen; best = s.id; }
  }
  return best;
}
