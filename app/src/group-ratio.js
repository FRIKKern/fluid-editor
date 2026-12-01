// Shift and Alt on a group's handles, as on one block (ours, not read on the oracle). Shift on a corner keeps the group
// box's columns-to-rows ratio from the press, its rows the nearest the grid allows; Alt sizes the box evenly about its
// centre (resize-mirror.js); both do both. Members are then placed inside the box as on any group pull. Read on every
// move, so letting go of a key mid-pull frees that rule at the next one.
import { mirrorArea, mirrorSpan } from './resize-mirror.js';

const CORNER = /^(se|sw|ne|nw)$/;

// The box with its rows set from its columns at the press's ratio. A north corner moves the start row, stopping at row 1;
// the others move the end row. `about`: the rows grow or shrink evenly about the box's middle instead.
export function ratioBox(box0, box, dir, about = false) {
  const [br0, bc0, br1, bc1] = box0;
  let [r0, c0, r1, c1] = box;
  if (!CORNER.test(dir) || bc1 <= bc0) return box;
  const rows = Math.max(1, Math.round(((c1 - c0) * (br1 - br0)) / (bc1 - bc0)));
  if (about) [r0, r1] = mirrorSpan(br0, br1, Math.round((rows - (br1 - br0)) / 2), 1, 1, Infinity);
  else if (dir.includes('n')) r0 = Math.max(1, r1 - rows);
  else r1 = r0 + rows;
  return [r0, c0, r1, c1];
}

// The box mirrored about its centre: what the pulled edge moved from the press, the opposite edge moves the other way,
// stopping at the grid's sides and row 1.
export const centreBox = (box0, box, dir, lastLine = Infinity) => mirrorArea(dir, box0, box, 1, lastLine);

// The group's box this move, from the box the pointer gives and the keys held now.
export function shapeGroupBox(e, box0, box, dir, lastLine) {
  const alt = !!e.altKey, shift = !!e.shiftKey && CORNER.test(dir);
  let b = alt ? centreBox(box0, box, dir, lastLine) : box;
  if (shift) b = ratioBox(box0, b, dir, alt);
  return b;
}
