// Where a step happened, added to its plain words in Undo, Redo and their history menus (ours, not read on the oracle):
// 'Moved the Text "Welcome" in About'. The stored label stays as it is; its block and section ids are looked up on the
// page now. A section goes by its own name, else its first words, as the Sections list names it, cut at WORDS_CUT.
// A step on several sections says 'in 2 sections'; one on the site as a whole (no id in its label) says nothing more,
// and the section in view is left out so the common case stays short. A section with no name and no words goes by its
// place, 'in the second section'; a step whose words already name its section or place says no second 'in …'.
import { cut, saysWhere, sectionPlace } from './step-words.js';
import { firstWords } from './page-sections.js';

// The ids of the sections a stored label touches, in page order: a section named by its id, or the one holding a block;
// none when the step's words already say where (step-words.js saysWhere).
export function stepSections(label, model) {
  if (saysWhere(label, model)) return [];
  const words = new Set(String(label || '').split(/[\s,;:()"']+/).filter(Boolean)), out = [];
  for (const s of model?.sections || []) {
    if (words.has(s.id) || (s.blocks || []).some((b) => words.has(b.id) || (b.children || []).some((c) => words.has(c.id)))) out.push(s.id);
  }
  return out;
}
// The ids of the page's sections, read in one pass, so many ids against many sections no longer read every section once
// per id. null when a second look could read differently: sections or an id behind a getter, a hole a prototype fills, an
// array whose some is not the language's, a section that is not an object. Those are read the old way, one scan per id.
const SOME = Array.prototype.some;
const pageIds = (model) => {
  if (model == null) return new Set();
  if (typeof model !== 'object' && typeof model !== 'function') return null;
  const own = Object.getOwnPropertyDescriptor(model, 'sections');
  if (!own || !('value' in own)) return null;
  const list = own.value;
  if (!list) return new Set();
  if (!Array.isArray(list) || Object.getPrototypeOf(list) !== Array.prototype || Object.hasOwn(list, 'some')
    || Object.getOwnPropertyDescriptor(Array.prototype, 'some')?.value !== SOME) return null;
  const ids = new Set();
  for (let i = 0, n = list.length; i < n; i++) {
    const at = Object.getOwnPropertyDescriptor(list, i);
    if (!at) { if (i in list) return null; continue; }
    const s = at.value;
    if (!('value' in at) || s === null || (typeof s !== 'object' && typeof s !== 'function')) return null;
    const id = Object.getOwnPropertyDescriptor(s, 'id');
    if (!id || !('value' in id)) return null;
    ids.add(id.value);
  }
  return ids;
};
// ' in About', ' in the second section', ' in 2 sections', or '' (no section, or only the one in view).
export function placeWords(sids, model, inView) {
  const wanted = [...new Set(sids || [])], ids = wanted.length ? pageIds(model) : new Set();
  const list = ids ? wanted.filter((id) => id === id && ids.has(id)) // NaN is no section's id, as === has it
    : wanted.filter((id) => (model?.sections || []).some((s) => s.id === id));
  if (list.length > 1) return ` in ${list.length} sections`;
  if (!list.length || list[0] === inView || model.sections.length < 2) return '';
  const i = model.sections.findIndex((s) => s.id === list[0]), s = model.sections[i], said = firstWords(s);
  return ` in ${s.name || said !== 'Blank section' ? cut(said) : sectionPlace(i)}`;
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
