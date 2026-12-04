// scripts/cases/chrome/find-lookin-keys.mjs: the Find bar's Look in menu from the keyboard (lookInKey, find-lookin.js). A
// fake menu holds the real rows (lookInHtml(['words']): Words, Link addresses, Alt text, Button labels): ArrowDown on Look
// in unhides it, sets aria-expanded true and focuses Words; the arrows go round, Home and End go to the ends; Space and
// Enter press the row with the focus kept; Tab hides it with aria-expanded false; other keys are not the menu's.
import { lookInHtml, lookInKey } from '../../../app/src/find-lookin.js';

export default ({ errors }) => {
  let focused = null;
  const pressed = [];
  const node = (name, more = {}) => ({ name, attrs: {}, ...more, setAttribute(k, v) { this.attrs[k] = v; }, focus() { focused = this; }, click() { pressed.push(this.name); } });
  const html = lookInHtml(['words']);
  const btn = node('Look in');
  btn.attrs['aria-expanded'] = /aria-expanded="([^"]*)"/.exec(html)?.[1];
  const rows = [...html.matchAll(/<button type="button" role="menuitemcheckbox"[^>]*>([^<]*)<\/button>/g)].map((m) => node(m[1]));
  const menu = { hidden: / role="menu"[^>]* hidden>/.test(html), querySelectorAll: (q) => (q === '[data-find-look]' ? rows : []) };
  const names = rows.map((r) => r.name).join();
  if (names !== 'Words,Link addresses,Alt text,Button labels' || !menu.hidden) { errors.push(`find-lookin-keys: want a hidden menu of Words, Link addresses, Alt text and Button labels, got ${names} hidden ${menu.hidden}`); return; }
  const key = (k, target = focused, more = {}) => {
    const e = { key: k, target, prevented: false, ...more, preventDefault() { this.prevented = true; } };
    return { took: lookInKey(e, menu, btn), prevented: e.prevented };
  };
  const want = (what, ok) => { if (!ok) errors.push(`find-lookin-keys: ${what} (focus on ${focused?.name}, hidden ${menu.hidden}, aria-expanded ${btn.attrs['aria-expanded']})`); };
  const at = (name) => rows.find((r) => r.name === name);

  want('a key on Look in with the menu shut is not the menu\'s', !key('Enter', btn).took && !key('ArrowUp', btn).took && menu.hidden);
  const down = key('ArrowDown', btn);
  want('ArrowDown on Look in opens the menu on Words with aria-expanded true', down.took && down.prevented && !menu.hidden && btn.attrs['aria-expanded'] === 'true' && focused === at('Words'));
  key('ArrowDown');
  want('ArrowDown from Words focuses Link addresses', focused === at('Link addresses'));
  key('ArrowUp', at('Words'));
  want('ArrowUp from Words wraps to Button labels', focused === at('Button labels'));
  key('ArrowDown');
  want('ArrowDown from Button labels wraps to Words', focused === at('Words'));
  key('End');
  want('End focuses Button labels', focused === at('Button labels'));
  key('Home');
  want('Home focuses Words', focused === at('Words'));
  key('ArrowDown');
  const space = key(' ');
  want('Space presses Link addresses and keeps the focus there', space.took && space.prevented && pressed.join() === 'Link addresses' && focused === at('Link addresses') && !menu.hidden);
  const enter = key('Enter');
  want('Enter presses it again with the focus kept', enter.took && enter.prevented && pressed.join() === 'Link addresses,Link addresses' && focused === at('Link addresses'));
  want('other keys are not the menu\'s', !key('a').took && !key('Escape').took && !key('ArrowDown', at('Words'), { altKey: true }).took && !key('ArrowDown', node('the Find box')).took);
  const tab = key('Tab');
  want('Tab hides the menu with aria-expanded false and leaves the move to Tab', tab.took && !tab.prevented && menu.hidden && btn.attrs['aria-expanded'] === 'false');
  want('a key on a row of the shut menu is not the menu\'s', !key('ArrowDown', at('Words')).took);
};
