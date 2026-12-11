// scripts/cases/chrome/width-chip-words.mjs: the width chips name what the author sees (scout 5, slices 7 and 8; ours).
// The phone chip names the width the canvas is drawn at: a kept 428 in a 390 stage is drawn, and named, 390; a stage
// wider than the pick names the pick; Preview's Rotate keeps the pick. The Desktop chip's Fit says what it fits.
import { phoneDrawnWidth } from '../../../app/src/phone-width.js';
import { deskWidthName } from '../../../app/src/tablet-width.js';

export default ({ errors }) => {
  for (const [pick, room, sideways, want] of [[428, 390, false, 390], [428, 1440, false, 428], [375, 390, false, 375], [390, 390, false, 390],
    [428, 389.6, false, 390], [428, 0, false, 428], [428, 390, true, 428]]) {
    const got = phoneDrawnWidth(pick, room, sideways);
    if (got !== want) errors.push(`phoneDrawnWidth(${pick}, ${room}, ${sideways}): want ${want}, got ${got}`);
  }
  if (deskWidthName(0) !== 'Fit to window') errors.push(`deskWidthName(0): want 'Fit to window', got '${deskWidthName(0)}'`);
};
