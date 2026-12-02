// pop-up swipe: a phone visitor drags a Promotional Pop-up's Bar down or its Side panel sideways to close it, past a third
// of its size or flung (promo-swipe.js); Card keeps only its buttons. The page's script writes the binding and parses.
import { swipeClose } from '../../../app/src/promo-swipe.js';
import { PROMO_SCRIPT } from '../../../app/src/promo-popup.js';

export default function ({ is }) {
  for (const [args, want] of [[['bar', 0, 90, 240, 0], true], [['bar', 0, 40, 240, 0], false], [['bar', 0, 30, 240, 1.2], true],
    [['side-right', 140, 0, 360, 0], true], [['card', 0, 200, 240, 0], false], [['bar', 0, 30, 240, null], null], [['bar', 0, -90, 240, 1.2], false]]) {
    const got = swipeClose(...args);
    is(`pop-up swipe: swipeClose(${args.map((a) => JSON.stringify(a)).join(', ')}) is ${want} (${got})`, got === want);
  }
  is('pop-up swipe: PROMO_SCRIPT holds bindPromoSwipe and swipeClose, and parses', (() => { try { new Function(PROMO_SCRIPT); return PROMO_SCRIPT.includes('function bindPromoSwipe') && PROMO_SCRIPT.includes('function swipeClose'); } catch { return false; } })());
}
