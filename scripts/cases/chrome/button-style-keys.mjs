// scripts/cases/chrome/button-style-keys.mjs: the Button's style menu from the keyboard (button-style-keys.js). A fake
// menu holds the real options (buttonStyleMenuHtml): opening focuses the current style, the arrows go round, End goes
// to the last, Enter picks the focused option as a press does and the focus goes back to the toolbar's style button.
import { buttonStyleKeys } from '../../../app/src/button-style-keys.js';
import { buttonStyleMenuHtml } from '../../../app/src/menus.js';

export default ({ errors }) => {
  let focused = null;
  const picked = [];
  const node = (name, attrs = {}) => ({ name, attrs, getAttribute: (k) => attrs[k] ?? null, focus() { focused = this; }, click() { picked.push(attrs['data-bstyle']); } });
  const html = buttonStyleMenuHtml('secondary');
  const opts = [...html.matchAll(/<button ([^>]*)>/g)].map((m) => node(m[1].match(/data-bstyle="(\w+)"/)[1], Object.fromEntries([...m[1].matchAll(/([\w-]+)="([^"]*)"/g)].map((a) => [a[1], a[2]]))));
  if (opts.length !== 3) { errors.push(`button-style-keys: want 3 options in the menu, got ${opts.length}`); return; }
  const menu = { hidden: true, querySelectorAll: (q) => (q === '[role="option"]' ? opts : []) };
  const bar = node('the toolbar style button');
  let opened = 0;
  const keys = buttonStyleKeys({ menu, button: () => bar, open: () => { opened++; menu.hidden = false; } });
  const key = (k, target = focused, more = {}) => { const e = { key: k, target, prevented: false, preventDefault() { this.prevented = true; }, stopPropagation() {}, ...more }; return [e, e.target === bar ? keys.onButtonKey(e) : keys.onMenuKey(e)]; };
  const want = (what, ok) => { if (!ok) errors.push(`button-style-keys: ${what} (focus on ${focused?.name})`); };

  const [, cmdTook] = key('ArrowDown', bar, { metaKey: true });
  want('Cmd+ArrowDown on the button leaves the menu closed', !cmdTook && menu.hidden);
  const [down, took] = key('ArrowDown', bar);
  want('ArrowDown on the button opens the menu on Secondary', took && down.prevented && opened === 1 && !menu.hidden && focused?.name === 'secondary');
  key('ArrowDown');
  want('ArrowDown goes to Tertiary', focused?.name === 'tertiary');
  key('ArrowDown');
  want('ArrowDown on the last wraps to Primary', focused?.name === 'primary');
  key('ArrowUp');
  want('ArrowUp on the first wraps to Tertiary', focused?.name === 'tertiary');
  key('Home');
  want('Home goes to Primary', focused?.name === 'primary');
  key('End');
  want('End goes to Tertiary', focused?.name === 'tertiary');
  const [, escTook] = key('Escape');
  want('Escape is left to the editor', !escTook);
  const [enter] = key('Enter');
  want('Enter picks the focused option as a press does', enter.prevented && picked.join() === 'tertiary');
  want('the focus goes back to the toolbar style button', focused === bar);

  menu.hidden = true; focused = bar;
  key('Enter', bar);
  want('Enter on the button opens the menu again on Secondary', opened === 2 && focused?.name === 'secondary');
  key(' ');
  want('Space picks as Enter does', picked.join() === 'tertiary,secondary' && focused === bar);
};
