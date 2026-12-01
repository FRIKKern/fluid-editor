// Where a step happened, for the top bar's Undo and Redo and their history menus (ours, not read on the oracle): a step in
// a section other than the one in view is shown with ' in About'; one that touched several sections with ' in 2 sections';
// one on the site as a whole (Site Styles, the footer, the Announcement Bar) or in the section in view with nothing more.
// A section goes by its own name, else its first five words, as the Sections list names it, cut at WORDS_CUT letters.
// The stored label stays as it is: only what is shown gets the place (editor.js showStepsAs).
import { words } from './section-layouts.js';
import { cut } from './step-words.js';

const plain = (t) => String(t || '').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');

// The ids of the sections a stored label names: a section by its id, a block (or a stack's child) by the section holding it.
export function stepSections(label, model) {
  const out = [];
  for (const id of String(label || '').split(/\s+/)) {
    for (const s of model?.sections || []) {
      const hit = s.id === id || (s.blocks || []).some((b) => b.id === id || (b.children || []).some((c) => c.id === id));
      if (hit && !out.includes(s.id)) out.push(s.id);
    }
  }
  return out;
}

// A section's name as the Sections list gives it (section-outline.js sectionName), cut short.
export function placeName(s) {
  if (s.name) return cut(s.name);
  const text = plain(s.blocks.flatMap((b) => [b, ...(b.children || [])]).map(words).join(' ')).replace(/\s+/g, ' ').trim();
  return text ? cut(text.split(' ').slice(0, 5).join(' ')) : 'a blank section';
}

// sids: the sections a step touched; inView: the id of the section in view, or null.
export function placeWords(sids, model, inView) {
  const list = [...new Set(sids || [])];
  if (list.length > 1) return ` in ${list.length} sections`;
  if (!list.length || list[0] === inView) return '';
  const s = (model?.sections || []).find((x) => x.id === list[0]);
  return s ? ` in ${placeName(s)}` : '';
}

// The id of the section across the middle of the canvas's view, null when none is.
export function sectionInViewId(doc, h) {
  for (const el of doc?.querySelectorAll('section[data-section-id]') || []) {
    const r = el.getBoundingClientRect();
    if (r.top <= h / 2 && r.bottom > h / 2) return el.dataset.sectionId;
  }
  return null;
}
