// scripts/cases/chrome/marker-menu-keys.mjs: the List Marker menu from the keyboard (text-menu-keys.js). A fake bar holds
// the real menu (listMarkerMenuHtml, a bulleted list: Bullet, Check, Arrow, Dash and Accent): ArrowDown on List Marker opens
// it on Bullet, the arrows go round with Accent in the cycle, End goes to Accent, Escape closes it alone and gives List
// Marker the focus, and a key pick (a click with detail 0) gives List Marker the focus too.
import { textMenuKeys } from '../../../app/src/text-menu-keys.js';
import { listMarkerMenuHtml } from '../../../app/src/list-markers.js';

export default ({ errors }) => {
  let focused = null, closed = 0, open = false;
  const listeners = {};
  // A node matches a selector list when one of its parts is among its own selectors.
  const node = (name, own, parent = null, more = {}) => ({
    name, own, parent, ...more,
    matches(sel) { return sel.split(',').some((p) => this.own.includes(p.trim())); },
    closest(sel) { for (let n = this; n; n = n.parent) if (n.matches(sel)) return n; return null; },
    focus() { focused = this; },
  });
  const row = node('the bar row', ['.tx-row']);
  const button = node('List Marker', ['button[data-fmt]'], row, { dataset: { fmt: 'marker-menu' }, click() { open = true; } });
  const html = listMarkerMenuHtml({ tagName: 'UL', className: '' });
  const menu = node('the marker menu', ['.tx-markers']);
  const items = [...html.matchAll(/<button ([^>]*)>/g)].map((m) => {
    const a = Object.fromEntries([...m[1].matchAll(/([\w-]+)="([^"]*)"/g)].map((x) => [x[1], x[2]]));
    return node(a['aria-label'], ['button[data-fmt]', 'button'], menu, { dataset: { fmt: a['data-fmt'], v: a['data-v'] }, checked: a['aria-checked'] === 'true' });
  });
  menu.querySelectorAll = (q) => (q === 'button' ? items : []);
  menu.querySelector = (q) => (q === 'button[aria-checked="true"]' ? items.find((i) => i.checked) || null : null);
  const names = items.map((i) => i.name).join();
  if (names !== 'Bullet,Check,Arrow,Dash,Accent') { errors.push(`marker-menu-keys: want Bullet, Check, Arrow, Dash and Accent in the menu, got ${names}`); return; }
  const bar = {
    addEventListener(type, f) { listeners[type] = f; },
    querySelector(q) {
      if (q === '.tx-markers') return open ? menu : null;
      if (q === '.tx-row button[data-fmt="marker-menu"]') return button;
      return null;
    },
  };
  textMenuKeys({ bar, close: () => { closed++; open = false; } });
  const key = (k, target = focused) => {
    const e = { key: k, target, defaultPrevented: false, prevented: false, stopped: false, preventDefault() { this.prevented = true; }, stopPropagation() { this.stopped = true; } };
    listeners.keydown(e);
    return e;
  };
  const want = (what, ok) => { if (!ok) errors.push(`marker-menu-keys: ${what} (focus on ${focused?.name})`); };
  const at = (name) => items.find((i) => i.name === name);

  const down = key('ArrowDown', button);
  want('ArrowDown on List Marker opens the menu on Bullet', down.prevented && open && focused === at('Bullet'));
  key('ArrowDown', at('Bullet'));
  want('ArrowDown from Bullet focuses Check', focused === at('Check'));
  key('ArrowUp', at('Bullet'));
  want('ArrowUp from Bullet wraps to Accent', focused === at('Accent'));
  key('ArrowDown', at('Accent'));
  want('ArrowDown from Accent wraps to Bullet', focused === at('Bullet'));
  key('End', at('Bullet'));
  want('End focuses Accent', focused === at('Accent'));
  key('Home', at('Accent'));
  want('Home focuses Bullet', focused === at('Bullet'));
  const esc = key('Escape', at('Check'));
  want('Escape closes the menu alone, kept from the editor, and focuses List Marker', closed === 1 && esc.prevented && esc.stopped && focused === button);

  open = true; focused = at('Check');
  listeners.click({ target: at('Check'), detail: 0 });
  want('a key pick (a click with detail 0) focuses List Marker', focused === button);
  focused = at('Arrow');
  listeners.click({ target: at('Arrow'), detail: 1 });
  want('a mouse pick leaves the focus alone', focused === at('Arrow'));
};
