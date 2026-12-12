// scripts/cases/chrome/scout11-ss-pop-place.mjs: a Site Styles pack popover's left edge (site-styles.js stylePopoverPosition).
// Placed for the side panel as measured (frame right - 22 - 342), but held 8 px inside the window when the window is too
// narrow: in the sheet at 320 it started at -44 and cut "Themes" and its samples (scout 11).
import { stylePopoverPosition } from '../../../app/src/site-styles.js';

export default ({ errors }) => {
  const want = (what, args, left) => {
    const got = stylePopoverPosition('Themes', 100, ...args).left;
    if (got !== left) errors.push(`stylePopoverPosition ${what}: want left ${left}, got ${got}`);
  };
  want('at 1440 beside the side panel, as measured', [1104, 900, 1440, 342], 740);
  want('at 390 in the sheet (it fits, so as measured)', [390, 844, 390, 342], 26);
  want('at 320 in the sheet: 8 px in, not -44', [320, 640, 320, 304], 8);
  want('at 320 if the popover were still 342 wide: 8 px in, never off the left', [320, 640, 320, 342], 8);
};
