// scripts/cases/chrome/menu-tab-links.mjs: a Menu block's names and menus (standin-tiles.js menuHtml, menu-tabs.js). Two menus
// with the same name get their own ids (-2, -3), each menu has an id, and bindMenuTabs links each name to its menu both ways.
import { tileHtml } from '../../../app/src/standin-tiles.js';
import { bindMenuTabs } from '../../../app/src/menu-tabs.js';

const menu = (id, text) => tileHtml({ id, type: 'shape', label: 'Menu', sp: { mnText: text } }, 0, true);
const tabIds = (html) => [...html.matchAll(/<label class="menu-select-labels[^"]*" id="([^"]*)"/g)].map((m) => m[1]);
const panelIds = (html) => [...html.matchAll(/<div class="menu"( id="([^"]*)")?/g)].map((m) => m[2] ?? null);

// A page with one Menu block, its names and menus as fake elements with the ids the tile wrote.
function fakePage(html) {
  const el = (id, cls) => {
    const a = new Map(); if (id) a.set('id', id);
    return { id: id || '', tabIndex: 0, style: {}, classList: { contains: (c) => cls.includes(c), toggle() {} }, setAttribute: (k, v) => { a.set(k, String(v)); }, getAttribute: (k) => a.get(k) ?? null, hasAttribute: (k) => a.has(k) };
  };
  const list = el('', []), tabs = tabIds(html).map((id, i) => Object.assign(el(id, i ? [] : ['is-on']), { parentElement: list })), menus = panelIds(html).map((id) => el(id, []));
  const block = { querySelectorAll: (s) => (s.includes('menu-select-labels') ? tabs : s.includes('.menu') ? menus : []) };
  const win = { location: { hash: '' }, addEventListener() {}, MutationObserver: class { observe() {} } };
  win.top = win;
  const doc = { defaultView: win, body: {}, querySelectorAll: (s) => (s === '.menu-block' ? [block] : []), addEventListener() {}, getElementById: () => null };
  bindMenuTabs(doc);
  return { tabs, menus };
}

export default ({ errors }) => {
  const two = menu('m1', 'Lunch\n===\n\nSoup\n$5\n\nlunch!\n===\n\nBread\n$3\n\nLunch\n===\n\nSalad\n$7');
  const ids = tabIds(two), want = ['block-m1-lunch', 'block-m1-lunch-2', 'block-m1-lunch-3'];
  if (ids.join() !== want.join()) errors.push(`menu-tab-links: three menus named Lunch, lunch! and Lunch: want tab ids ${want.join(', ')}, got ${ids.join(', ')}`);
  const panels = panelIds(two);
  if (panels.length !== 3 || panels.some((p) => !p) || new Set(panels).size !== 3) errors.push(`menu-tab-links: each of three menus has its own id: got ${JSON.stringify(panels)}`);
  const { tabs, menus } = fakePage(two);
  tabs.forEach((t, i) => {
    if (t.getAttribute('role') !== 'tab') errors.push(`menu-tab-links: name ${i + 1} is not a tab`);
    if (!menus[i].id || t.getAttribute('aria-controls') !== menus[i].id) errors.push(`menu-tab-links: name ${i + 1}'s aria-controls: want ${menus[i].id}, got ${t.getAttribute('aria-controls')}`);
    if (menus[i].getAttribute('aria-labelledby') !== t.id) errors.push(`menu-tab-links: menu ${i + 1}'s aria-labelledby: want ${t.id}, got ${menus[i].getAttribute('aria-labelledby')}`);
  });
  if (tabs.length !== 3) errors.push(`menu-tab-links: bindMenuTabs saw ${tabs.length} names, want 3`);
  // Unique names keep the ids they had: the address #block-m2-lunch still opens Lunch.
  const plain = tabIds(menu('m2', 'Lunch\n===\n\nSoup\n$5\n\nDinner\n===\n\nSteak\n$20'));
  if (plain.join() !== 'block-m2-lunch,block-m2-dinner') errors.push(`menu-tab-links: Lunch and Dinner: want block-m2-lunch, block-m2-dinner, got ${plain.join(', ')}`);
  // One menu: no names, so no tabs and no menu id to link.
  const one = menu('m3', 'Lunch\n===\n\nSoup\n$5');
  if (tabIds(one).length || one.includes('menu-selects')) errors.push('menu-tab-links: one menu gets no names');
  const solo = fakePage(one);
  if (solo.tabs.length || solo.menus.some((m) => m.getAttribute('role') || m.id)) errors.push('menu-tab-links: one menu gets no tab roles and no id');
};
