// Where a step happened (ours, not read on the oracle): Undo, Redo and their history menus add the section a step was in
// when it is not the one in view: 'Moved the Text "Welcome" in About', 'Changed the section's height in Contact'. A step
// that touched several sections says 'in 2 sections'; one on the site as a whole (Site Styles, the footer, the
// Announcement Bar) names no section and says nothing more. The stored label stays as it is; only what is shown changes.
import { words } from './section-layouts.js';
import { stepWords, cut } from './step-words.js';

const plain = (html) => String(html || '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
const holds = (s, id) => s.id === id || (s.blocks || []).some((b) => b.id === id || (b.children || []).some((c) => c.id === id));

// The sections a stored label names, by a section's id or the id of a block in it, in the order named, each once.
export function stepSections(label, model) {
  const out = [];
  for (const id of String(label || '').split(/[\s,]+/)) {
    const s = id && (model?.sections || []).find((x) => holds(x, id));
    if (s && !out.includes(s.id)) out.push(s.id);
  }
  return out;
}

// A section as the Sections list names it (section-outline.js): its own name, else its first five words, else 'Blank
// section'; cut at WORDS_CUT characters.
export function sectionCalled(model, sid) {
  const s = (model?.sections || []).find((x) => x.id === sid);
  if (!s) return '';
  if (s.name) return cut(s.name);
  const text = plain((s.blocks || []).flatMap((b) => [b, ...(b.children || [])]).map((b) => { try { return words(b); } catch { return ''; } }).join(' ')).replace(/\s+/g, ' ').trim();
  return cut(text ? text.split(' ').slice(0, 5).join(' ') : 'Blank section');
}

// ' in About' for one section that is not inView, ' in 2 sections' for more, '' for none or the one in view.
export function placeWords(sids, model, inView) {
  const list = (sids || []).filter((id) => (model?.sections || []).some((s) => s.id === id));
  if (list.length > 1) return ` in ${list.length} sections`;
  return !list.length || list[0] === inView ? '' : ` in ${sectionCalled(model, list[0])}`;
}

// A step's plain words (step-words.js) and its place; words that already name the section get no place.
export function whereWords(label, model, inView) {
  const said = stepWords(label, model);
  if (!said || /\bthe section(?!'s)/.test(said)) return said;
  return said + placeWords(stepSections(label, model), model, inView);
}

// The section holding the middle of the canvas's shown part, else the nearest one; null with no page drawn.
// el(sid): the section's element in the canvas; frame: the canvas iframe.
export function sectionInView(model, el, frame) {
  const win = frame?.ownerDocument?.defaultView, box = frame?.getBoundingClientRect?.();
  if (!win || !box) return null;
  const mid = (Math.max(box.top, 0) + Math.min(box.bottom, win.innerHeight)) / 2 - box.top;
  let best = null, far = Infinity;
  for (const s of model?.sections || []) {
    let r = null;
    try { r = el(s.id)?.getBoundingClientRect(); } catch { r = null; }
    if (!r) continue;
    const d = mid < r.top ? r.top - mid : mid > r.bottom ? mid - r.bottom : 0;
    if (d < far) { far = d; best = s.id; }
  }
  return best;
}
