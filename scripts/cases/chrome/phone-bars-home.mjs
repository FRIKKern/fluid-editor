// scripts/cases/chrome/phone-bars-home.mjs: Show phone bars rings blocks under the home bar at the first screen's foot
// (phone-bars-home.js); a Button there is named as hard to tap; widths without a home bar ring nothing.
import { underHome, homeRingText } from '../../../app/src/phone-bars-home.js';

export default ({ errors }) => {
  const blocks = [{ id: 'a', top: 790, bottom: 830, kind: 'button' }, { id: 'b', top: 100, bottom: 200, kind: 'text' }, { id: 'c', top: 800, bottom: 900, kind: 'text' }];
  const at390 = JSON.stringify(underHome(blocks, 390, 844)), want = JSON.stringify([{ id: 'a', tap: true }, { id: 'c', tap: false }]);
  if (at390 !== want) errors.push(`underHome at 390: want ${want}, got ${at390}`);
  const at375 = JSON.stringify(underHome(blocks, 375, 667));
  if (at375 !== '[]') errors.push(`underHome at 375 (no home bar): want [], got ${at375}`);
  const below = JSON.stringify(underHome([{ id: 'd', top: 900, bottom: 950, kind: 'button' }], 390, 844));
  if (below !== '[]') errors.push(`underHome of a block below the first screen: want [], got ${below}`);
  if (homeRingText(true) !== 'Hard to tap: under the home bar') errors.push(`homeRingText(true): got ${homeRingText(true)}`);
  if (homeRingText(false) !== 'Under the home bar on phones') errors.push(`homeRingText(false): got ${homeRingText(false)}`);
};
