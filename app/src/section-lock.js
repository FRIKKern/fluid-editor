// A locked section (ours, not on the oracle): the lock beside Edit Section locks the section and unlocks it again, one undo
// step each. Its blocks are held as a locked block is (block-lock.js): no drag, handle pull, arrow move, Stack, Delete, Cut,
// Remove or drop into it; they can still be selected, written in and edited in their panels. The section itself is not removed
// or moved (Move Up, Move Down, the Sections list) while locked, and its chrome shows a padlock. Stored as s.locked; a copy
// comes unlocked, the published page ignores it.
export const SECTION_LOCK_NOTE = 'Section locked';

// The editor tells which section holds a block, so the block lock checks can ask the section first.
let sectionOf = () => null;
export const setSectionOf = (fn) => { sectionOf = fn; };
export const sectionOfBlock = (b) => (b ? sectionOf(b) : null);

// Why a block stays put: 'section' when its section is locked, 'block' when it is, else null.
export const lockedHere = (section, block) => (section?.locked ? 'section' : block?.locked ? 'block' : null);

export function toggleSectionLock(s) {
  if (s.locked) delete s.locked; else s.locked = true;
  return `${s.locked ? 'Locked' : 'Unlocked'} section ${s.id}`;
}

// The card's lock: a small square at the card's left, beside Edit Section, so the card keeps its measured size.
const PATH = (open) => `<rect x="5" y="11" width="14" height="10" rx="2"/><path d="${open ? 'M8 11V7a4 4 0 0 1 7.5-2' : 'M8 11V7a4 4 0 0 1 8 0v4'}"/>`;
export const sectionLockHtml = (locked) => `<button type="button" class="sc-lock${locked ? ' is-locked' : ''}" data-sc="lock" aria-label="${locked ? 'Unlock Section' : 'Lock Section'}" title="${locked ? 'Unlock Section' : 'Lock Section'}" aria-pressed="${!!locked}" style="position:absolute;left:-40px;top:6px;width:32px;height:32px;display:grid;place-items:center;padding:0;border:1px solid #e7e7e7;border-radius:6px;background:${locked ? '#0e0e0e' : '#fff'};color:${locked ? '#fff' : '#313131'};box-shadow:0 6px 24px rgba(0,0,0,.12);cursor:pointer"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PATH(!locked)}</svg></button>`;
