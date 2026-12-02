// pop-up swipe: a phone visitor drags a Promotional Pop-up's Bar down or its Side panel sideways to close it, past a third
// of its size or flung (promo-swipe.js); Card keeps only its buttons. The page's script writes the binding and parses.
import { swipeLayout, swipeClose } from '../../../app/src/promo-swipe.js';
import { PROMO_SCRIPT } from '../../../app/src/promo-popup.js';

export default function ({ is }) {
  for (const [args, want] of [[['bar', 0, 90, 240, 0], true], [['bar', 0, 40, 240, 0], false], [['bar', 0, 30, 240, 1.2], true],
    [['side-right', 140, 0, 360, 0], true], [['card', 0, 200, 240, 0], false], [['bar', 0, 30, 240, null], null], [['bar', 0, -90, 240, 1.2], false]]) {
    const got = swipeClose(...args);
    is(`pop-up swipe: swipeClose(${args.map((a) => JSON.stringify(a)).join(', ')}) is ${want} (${got})`, got === want);
  }
  // the Side panel is a bottom sheet under 768 px wide (promo-layouts.js): it closes on a drag down, not sideways
  const side = { contains: (k) => k === 'fe-promo' || k === 'fe-promo-side' };
  for (const [width, want] of [[390, 'sheet'], [767, 'sheet'], [768, 'side-right'], [1280, 'side-right']]) {
    const got = swipeLayout(side, width);
    is(`pop-up swipe: a Side panel ${width} px wide drags off as ${want} (${got})`, got === want);
  }
  const sheet = swipeLayout(side, 390);
  is('pop-up swipe: a phone Side panel closes on a drag down past a third of its height', swipeClose(sheet, 0, 160, 400, 0) === true);
  is('pop-up swipe: a phone Side panel springs back from a sideways drag', swipeClose(sheet, 160, 0, 400, 0) === false);
  is('pop-up swipe: PROMO_SCRIPT holds swipeLayout', PROMO_SCRIPT.includes('function swipeLayout'));
  is('pop-up swipe: PROMO_SCRIPT holds bindPromoSwipe and swipeClose, and parses', (() => { try { new Function(PROMO_SCRIPT); return PROMO_SCRIPT.includes('function bindPromoSwipe') && PROMO_SCRIPT.includes('function swipeClose'); } catch { return false; } })());
}
