// Where a step happened, in the top bar's Undo and Redo and their history menus (ours, not read on the oracle). A step in a
// section other than the one in view says which: 'Moved the Text "Welcome" in About', 'Changed the section's height in
// Contact'; one that touched several says 'in 2 sections'. One in the section in view, or on the site as a whole (Site
// Styles, the footer, the Announcement Bar: no section's id in its label), says nothing more, and neither does one whose
// words already name its section. Only what is shown changes; the stored label stays (step-words.js).
import { stepWords, sectionTitle } from './step-words.js';

const holds = (s, id) => s.id === id || (s.blocks || []).some((b) => b.id === id || (b.children || []).some((c) => c.id === id));
// The ids of the sections a stored label names, by a section's own id or a block's, in the order named; one not on the
// page now is left out.
export function stepSections(label, model) {
  const out = [];
  for (const word of String(label || '').split(/\s+/)) {
    const id = word.replace(/[:,;]+$/, ''), s = id && (model?.sections || []).find((x) => holds(x, id));
    if (s && !out.includes(s.id)) out.push(s.id);
  }
  return out;
}
// ' in About' for one section not in view (its own name, else its first words, cut as step-words.js cuts them),
// ' in 2 sections' for several, '' otherwise.
export function placeWords(sids, model, inView) {
  const list = (sids || []).filter((id) => (model?.sections || []).some((s) => s.id === id));
  if (list.length > 1) return ` in ${list.length} sections`;
  if (!list.length || list[0] === inView) return '';
  return ` in ${sectionTitle(model, list[0]) || 'a blank section'}`;
}
// A stored label in plain words with its place: what Undo, Redo and their history rows show.
export function placedWords(label, model, inView) {
  const said = stepWords(label, model);
  return said && !/the section(?!'s)/.test(said) ? said + placeWords(stepSections(label, model), model, inView) : said;
}
// The section in view: the one holding the middle of the canvas's view, as the published header marks its link
// (nav-spy.js), else the one showing most of itself (a short page's only section); null for none. el(sid): its element.
export function viewSection(model, el, win) {
  const h = win?.innerHeight || 0, mid = h / 2;
  let best = null, most = 0;
  for (const s of model?.sections || []) {
    const r = el(s.id)?.getBoundingClientRect();
    if (!r || r.height <= 0) continue;
    if (r.top <= mid && r.bottom > mid) return s.id;
    const shown = Math.min(r.bottom, h) - Math.max(r.top, 0);
    if (shown > most) { most = shown; best = s.id; }
  }
  return best;
}
