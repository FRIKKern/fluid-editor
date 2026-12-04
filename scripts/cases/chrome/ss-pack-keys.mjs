// scripts/cases/chrome/ss-pack-keys.mjs: the Site Styles pack popovers from the keyboard (ss-pack-keys.js). packStep goes
// round with the arrows, Home and End go to the ends, other keys give null; packFocusTarget picks the pressed tile, else
// the first; on a fake popover the arrows move the focus, Escape and Tab out close it onto the card; the cards say aria-haspopup.
import { packStep, packFocusTarget, bindPackKeys, packRedraw } from '../../../app/src/ss-pack-keys.js';
import { siteStylesHtml } from '../../../app/src/site-styles.js';

export default ({ errors }) => {
  const is = (what, got, want) => { if (got !== want) errors.push(`ss-pack-keys: ${what}: got ${got}, want ${want}`); };
  is('ArrowRight from 0 of 4', packStep('ArrowRight', 0, 4), 1);
  is('ArrowDown from 3 of 4 wraps', packStep('ArrowDown', 3, 4), 0);
  is('ArrowLeft from 0 of 4 wraps', packStep('ArrowLeft', 0, 4), 3);
  is('ArrowUp from 2 of 4', packStep('ArrowUp', 2, 4), 1);
  is('Home', packStep('Home', 2, 4), 0);
  is('End', packStep('End', 1, 4), 3);
  is('Enter', packStep('Enter', 1, 4), null);
  is('a letter', packStep('a', 1, 4), null);
  is('no tiles', packStep('ArrowRight', 0, 0), null);

  let focused = null;
  const tile = (v, pressed) => ({ dataset: { ssPick: 'font', v }, getAttribute: (a) => (a === 'aria-pressed' ? String(pressed) : null), closest() { return this; }, focus() { focused = this; } });
  const tiles = [tile('a', false), tile('b', true), tile('c', false)];
  is('packFocusTarget picks the pressed tile', packFocusTarget(tiles), tiles[1]);
  is('packFocusTarget else the first', packFocusTarget([tile('x', false), tile('y', false)])?.dataset.v, 'x');
  is('packFocusTarget with no tiles', packFocusTarget([]), null);

  const customize = { name: 'Customize', focus() { focused = this; } };
  const card = { name: 'Fonts card', focus() { focused = this; } };
  let keydown = null, closed = 0;
  const pop = {
    hidden: false,
    addEventListener(type, f) { if (type === 'keydown') keydown = f; },
    querySelectorAll: (q) => (q === 'button[data-ss-pick]' ? tiles : [...tiles, customize]),
    contains: (n) => tiles.includes(n) || n === customize,
  };
  bindPackKeys({ pop, opener: () => card, close: () => { closed++; pop.hidden = true; } });
  const key = (k, target, shiftKey = false) => {
    const e = { key: k, target, shiftKey, defaultPrevented: false, stopped: false, preventDefault() { this.defaultPrevented = true; }, stopPropagation() { this.stopped = true; } };
    keydown(e);
    return e;
  };
  key('ArrowRight', tiles[1]);
  is('ArrowRight from the second tile focuses the third', focused, tiles[2]);
  key('ArrowRight', tiles[2]);
  is('ArrowRight from the last tile wraps to the first', focused, tiles[0]);
  key('End', tiles[0]);
  is('End focuses the last tile', focused, tiles[2]);
  const enter = key('Enter', tiles[0]);
  is('Enter is left to the tile', enter.defaultPrevented, false);
  const tabIn = key('Tab', tiles[2]);
  is('Tab from the last tile to Customize stays in', tabIn.defaultPrevented || closed > 0, false);
  const esc = key('Escape', tiles[1]);
  is('Escape closes the popover', closed, 1);
  is('Escape focuses the card', focused, card);
  is('Escape is kept from the editor', esc.defaultPrevented && esc.stopped, true);
  pop.hidden = false; focused = null;
  key('Tab', customize);
  is('Tab out past Customize closes onto the card', closed === 2 && focused === card, true);
  pop.hidden = false; focused = null;
  key('Tab', tiles[0], true);
  is('Shift+Tab out past the first tile closes onto the card', closed === 3 && focused === card, true);

  // A redraw keeps the focus on the same pack: the new tile with the same pick and value gets it.
  const fresh = [tile('a', false), tile('b', true)];
  const redrawPop = { contains: () => true, querySelectorAll: () => fresh };
  focused = null;
  packRedraw(redrawPop, () => {}, tiles[1]);
  is('a redraw keeps the focus on the same pack', focused, fresh[1]);

  const html = siteStylesHtml({});
  for (const name of ['Themes', 'Fonts', 'Colors', 'Buttons', 'Forms']) {
    const m = html.match(new RegExp(`<button [^>]*data-ss-pop="${name}"[^>]*>`));
    is(`the ${name} card has aria-haspopup="dialog"`, !!m && m[0].includes('aria-haspopup="dialog"'), true);
  }
};
