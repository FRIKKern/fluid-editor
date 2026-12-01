// Where a step happened, added to its plain words on Undo, Redo and their history menus (ours, not read on the oracle):
// 'Moved the Text "Welcome" in About', or 'in 2 sections' for a step that touched several. The section in view is left
// out so the common case stays short; a step on the site as a whole (Site Styles, the footer, the Announcement Bar)
// names no section and says nothing more. The stored label stays as it is: only what is shown changes.
import { sectionTitle } from './step-words.js';

// The ids of the sections a stored label names, by a section's id or the id of a block in it (a stack's child too), in
// page order. A word of the label that is no id on the page names nothing.
export function stepSections(label, model) {
  const said = new Set(String(label || '').split(/\s+/).filter(Boolean));
  if (!said.size) return [];
  return (model?.sections || []).filter((s) => said.has(s.id)
    || (s.blocks || []).some((b) => said.has(b.id) || (b.children || []).some((c) => said.has(c.id)))).map((s) => s.id);
}

// ' in About' for one section not in view (its title, else 'a blank section'), ' in 2 sections' for several, else ''.
// A page of one section has nowhere else to be. sids: stepSections' answer; inView: the section in view's id, or null.
export function placeWords(sids, model, inView) {
  const list = [...new Set(sids || [])];
  if (list.length > 1) return ` in ${list.length} sections`;
  if (!list.length || list[0] === inView || (model?.sections || []).length < 2) return '';
  return ` in ${sectionTitle((model?.sections || []).find((s) => s.id === list[0])) || 'a blank section'}`;
}
