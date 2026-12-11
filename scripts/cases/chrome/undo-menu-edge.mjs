// scripts/cases/chrome/undo-menu-edge.mjs: the Undo and Redo history menus stay inside the window (#2094's shots at 390:
// the menu ran past the right edge and cut off its This block switch). menuLeft keeps the right edge MENU_EDGE (16) px in,
// never the left edge under 16, and leaves a menu that fits under its button's left, as at 1440.
import { menuLeft, MENU_EDGE } from '../../../app/src/step-labels.js';

export default ({ errors }) => {
  if (MENU_EDGE !== 16) errors.push(`MENU_EDGE: want 16, got ${MENU_EDGE}`);
  // At 390: Undo's left anywhere along the top bar, menus 174 (its least) to 320 (its most) wide.
  for (let left = 0; left <= 380; left += 10) for (const width of [174, 240, 320]) {
    const l = menuLeft(left, width, 390);
    if (l + width > 390 - 16 || l < 16 && left >= 16) errors.push(`menuLeft(${left}, ${width}, 390): ${l}, right edge ${l + width}, want at most 374 and left 16 or more`);
  }
  // At 1440 a menu under a button that has room stays where it was.
  for (const [left, width] of [[120, 320], [400, 280], [1100, 320]]) {
    const l = menuLeft(left, width, 1440);
    if (l !== left) errors.push(`menuLeft(${left}, ${width}, 1440): ${l}, want ${left} (unmoved)`);
  }
};
