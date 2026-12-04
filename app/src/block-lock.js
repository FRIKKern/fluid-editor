// A locked block (ours, not on the oracle): Cmd+Shift+L or the lock in its Layers row locks the selected block or group, and
// unlocks it again. It can still be selected, edited in its panel and written in, but a drag or a handle pull does nothing (the
// press just selects it), the arrow keys leave it, and Delete, Backspace, Cut and Remove keep it and say so. A group holding a
// locked block does not move as a whole. Stored as b.locked; a copy comes unlocked (block-ids.js), the published page ignores it.
import { lockedHere, sectionOfBlock, SECTION_LOCK_NOTE } from './section-lock.js';
export const LOCK_NOTE = 'Locked: Cmd+Shift+L unlocks';
export const isLockKey = (e) => (e.metaKey || e.ctrlKey) && e.shiftKey && !e.altKey && e.code === 'KeyL';
// A block in a locked section is held too (section-lock.js); the note then says the section is locked.
let why = LOCK_NOTE;
export const anyLocked = (blocks) => blocks.some((b) => {
  const r = b ? lockedHere(sectionOfBlock(b), b) : null;
  if (r) why = r === 'section' ? SECTION_LOCK_NOTE : LOCK_NOTE;
  return !!r;
});

// All locked: unlocks them; else locks every one. Returns the undo step's label.
export function toggleLocked(blocks) {
  const on = !blocks.every((b) => b.locked);
  for (const b of blocks) if (on) b.locked = true; else delete b.locked;
  return `${on ? 'Locked' : 'Unlocked'} ${blocks.length > 1 ? `${blocks.length} blocks` : blocks[0].id}`;
}

// The canvas keys a lock holds: 'remove' for Delete and Backspace, 'move' for an arrow with or without Cmd. Shift+Arrow only
// changes the order, which a lock leaves free.
const ARROW = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']);
export function lockHeldKey(e) {
  if (e.key === 'Delete' || e.key === 'Backspace') return 'remove';
  if (ARROW.has(e.key) && !(e.shiftKey && !e.metaKey && !e.ctrlKey)) return 'move';
  return null;
}

// Move Up and Down on the phone swap a block's phone place with its neighbour's, so a lock on either one holds the swap.
export const phoneMoveHeld = (b, other) => anyLocked([b, other]);

// Stack and Unstack move and resize every block they take, so a lock holds them too: the act ('stack' from the block menu, the
// group toolbar or the panel, 'sopt:unstack' from a stack's toolbar) or the key (Shift+S).
const STACK_ACTS = new Set(['stack', 'sopt:unstack']);
export const blocksStack = (x) => typeof x === 'string' ? STACK_ACTS.has(x) : !!x && x.shiftKey && !x.metaKey && !x.ctrlKey && !x.altKey && x.code === 'KeyS';

// The ids a press would drag: the pressed block, and the selection it belongs to.
export function dragIds(g, sel) {
  const ids = [g.bid];
  if (g.pick) ids.push(g.pick.bid, ...(g.pick.more || []));
  else if (sel?.sid === g.sid) ids.push(sel.bid, ...(sel.more || []));
  return ids;
}

// The note, shown for two seconds at the foot of the editor and read out.
let box = null, timer = 0;
export function sayLocked(d = document, text = why) {
  if (!box || !box.isConnected) {
    box = d.createElement('div');
    box.className = 'lock-note';
    box.setAttribute('role', 'status');
    Object.assign(box.style, { position: 'fixed', left: '50%', bottom: '24px', transform: 'translateX(-50%)', zIndex: '100000', padding: '8px 14px', borderRadius: '4px', background: '#0e0e0e', color: '#fff', font: '13px "Helvetica Neue", Helvetica, Arial, sans-serif', pointerEvents: 'none' });
    d.body.append(box);
  }
  box.textContent = text;
  box.hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => { box.hidden = true; }, 2000);
  return text;
}

// The small lock on a locked block's selection ring.
export const LOCK_ICON = '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';
