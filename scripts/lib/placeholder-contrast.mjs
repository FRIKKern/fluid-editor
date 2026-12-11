// A placeholder in the editor's own panels against the ground behind its field (ours, WCAG 1.4.3): the rows that read an
// oracle grey under 4.5:1 pass ours when it reads 4.5:1 or more instead, an intended difference (parity T10, T12). The
// ratio goes in the row's detail. Colours as getComputedStyle gives them; a see-through one is taken over white.
import { parseColor, ratio, over } from '../../app/src/text-hint-color.js';

export const PLACEHOLDER_MIN = 4.5;
const WHITE = [255, 255, 255];

export function placeholderRatio(colour, ground = 'rgb(255, 255, 255)') {
  const g = over(parseColor(ground) || WHITE, WHITE), c = parseColor(colour);
  return c ? Math.round(ratio(over(c, g), g) * 100) / 100 : 0;
}

// The oracle's colour, or ours at 4.5:1 or more where the oracle's is under it.
export const placeholderOk = (ours, oracle, ground) => ours === oracle
  || (placeholderRatio(oracle, ground) < PLACEHOLDER_MIN && placeholderRatio(ours, ground) >= PLACEHOLDER_MIN);
