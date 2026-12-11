// scripts/cases/chrome/route-hint.mjs: the keys a block reached by Tab shows on its pill (key-hints-more.js, J14), from the
// Keyboard Shortcuts sheet's own rows: ⌥ and ⇧ on a Mac, Alt and Shift elsewhere; no half hint when a row is missing.
import { routeHintIn } from '../../../app/src/key-hints-more.js';

export default ({ errors }) => {
  const rows = [{ label: 'Toolbar', keys: 'Alt+F10' }, { label: "Section's buttons", keys: 'Alt+Shift+E' }];
  const want = [
    ['a Mac', rows, true, '⌥F10 tools · ⌥⇧E section'],
    ['Windows', rows, false, 'Alt+F10 tools · Alt+Shift+E section'],
    ['no Toolbar row', rows.slice(1), true, ''],
    ["no Section's buttons row", rows.slice(0, 1), false, ''],
  ];
  for (const [what, r, mac, w] of want) { const got = routeHintIn(r, mac); if (got !== w) errors.push(`route-hint: ${what}: want ${JSON.stringify(w)}, got ${JSON.stringify(got)}`); }
};
