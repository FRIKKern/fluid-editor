// scripts/cases/chrome/page-remove-words.mjs: what Pages says when a made page is removed (page-list.js; scout 10's slices
// 5 and 12, ours). The question names the page and says a removal can't be undone (there is no way back: removePage deletes
// the stored page at once). Removing the page being edited keeps its title in session storage for one opening only
// (markRemoved, takeRemoved), so the demo it opens says "Removed <title>. The demo page is open." and a later opening
// says nothing; storage that throws says nothing either. The keys in the question are read in a browser: chrome-check's
// menus-scout7 rows.
import { markRemoved, takeRemoved, removedWords, removePage, madePages, NO_UNDO } from '../../../app/src/page-list.js';

const memory = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), size: () => m.size }; };
const throwing = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); }, removeItem() { throw new Error('blocked'); } };

export default ({ errors }) => {
  const session = memory();
  markRemoved('Garden <Club>', session);
  const first = takeRemoved(session), second = takeRemoved(session);
  if (first !== 'Garden <Club>' || second !== '' || session.size() !== 0) errors.push(`Removed page note: kept ${JSON.stringify(first)}, then ${JSON.stringify(second)}; it should say the title once, then nothing`);
  if (takeRemoved(memory()) !== '') errors.push('Removed page note: an opening with nothing removed says something');
  markRemoved('X', throwing);
  if (takeRemoved(throwing) !== '') errors.push('Removed page note: storage that throws should say nothing, not stop the editor');
  if (removedWords('FAQ') !== 'Removed FAQ. The demo page is open.') errors.push(`Removed page note: words ${JSON.stringify(removedWords('FAQ'))}`);
  if (NO_UNDO !== "This can't be undone.") errors.push(`Remove question: its no-undo words are ${JSON.stringify(NO_UNDO)}`);
  // It is true: Remove deletes the stored page and its draft at once, and lists it no more.
  const local = memory();
  local.setItem('fluid-editor:pages:v1', JSON.stringify([{ name: 'garden-club', title: 'Garden Club' }]));
  local.setItem('fluid-editor:model:v2:garden-club', '{}'); local.setItem('fluid-editor:model:v2:garden-club:draft', '{}');
  removePage('garden-club', local);
  if (madePages(local).length || local.getItem('fluid-editor:model:v2:garden-club') !== null || local.getItem('fluid-editor:model:v2:garden-club:draft') !== null) errors.push('Remove: the page or its draft is still kept, so "can\'t be undone" would not be the whole story');
};
