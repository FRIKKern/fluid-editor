import { HEADER_FIT_SCRIPT } from '../../../app/src/header-fit.js';
import { HEADER_FIXED_SCRIPT } from '../../../app/src/header-fixed.js';
import { bindHeaderMenu } from '../../../app/src/header-menu.js';
import { moreHtml } from '../../../app/src/header-more.js';

function events() {
  const listeners = new Map();
  return {
    addEventListener: (type, fn) => listeners.set(type, fn),
    fire: (type, event) => listeners.get(type)?.(event),
  };
}

function classes() {
  const names = new Set();
  return {
    add: (name) => names.add(name),
    remove: (name) => names.delete(name),
    contains: (name) => names.has(name),
    toggle: (name, on) => on ? names.add(name) : names.delete(name),
  };
}

function headerFitFixture() {
  // These styles match direct children of .header-nav and stop applying when an anchor goes into More.
  const d = { defaultView: { getComputedStyle: (el) => ({
    ...el.css,
    display: el.hidden || (nav.children.includes(el) && el.navDisplayNone) ? 'none' : 'flex',
    visibility: (nav.children.includes(el) && el.navVisibilityHidden) || (menu.children.includes(el) && el.menuVisibilityHidden) ? 'hidden' : 'visible',
  }) } };
  const element = (selector, width, css = {}) => ({
    ...events(), css, width, children: [], scrollWidth: width,
    get nextElementSibling() { return nav.children[nav.children.indexOf(this) + 1] ?? null; },
    getBoundingClientRect() { return { width: this.width, height: 48 }; },
    matches: (selectors) => selectors.split(', ').includes(selector),
    focus() { d.activeElement = this; },
  });
  const links = [24, 40, 24, 40, 16, 80, 24].map((width) => element('.header-nav-item', width));
  links[0].navDisplayNone = links[2].navDisplayNone = links[6].navDisplayNone = true;
  links[4].navVisibilityHidden = true;
  const nav = element('.header-nav', 80, { columnGap: '10px' });
  const inner = element('.header-inner', 130);
  const header = { classList: classes(), isConnected: true,
    querySelector: (selector) => selector === '.header-nav' ? nav : inner, ownerDocument: d,
    getBoundingClientRect: () => ({ height: 48 }) };
  d.getElementById = () => header;
  const first = { style: { paddingTop: '72px' } };
  d.querySelector = () => first;
  inner.querySelector = () => nav;
  inner.children = [element('.header-title', 20), nav];
  nav.children = [...links];
  const box = element('.header-more', 30), menu = element('.header-more-menu', 0), button = element('.header-more-button', 30);
  button.setAttribute = (name, value) => { button[name] = value; };
  box.querySelector = (selector) => selector === '.header-more-button' ? button : menu;
  box.contains = (el) => el === button || menu.children.includes(el);
  menu.contains = (el) => menu.children.includes(el);
  menu.querySelectorAll = () => [...menu.children];
  menu.append = (a) => { nav.children.splice(nav.children.indexOf(a), 1); menu.children.push(a); };
  nav.insertBefore = (a, before) => { menu.children.splice(menu.children.indexOf(a), 1); nav.children.splice(nav.children.indexOf(before), 0, a); };
  nav.insertAdjacentHTML = () => { nav.children.push(box); nav.lastElementChild = box; box.hidden = true; menu.hidden = true; };
  const win = events();
  new Function('document', 'addEventListener', HEADER_FIT_SCRIPT)(d, win.addEventListener);
  return { d, header, inner, first, win, nav, links, box, menu, button };
}

export default ({ query }) => {
  const { d, header, inner, first, win, nav, links, box, menu, button } = headerFitFixture();
  query(!header.classList.contains('is-collapsed') && [0, 1, 2, 4, 6].every((i) => nav.children.includes(links[i]))
    && menu.children.length === 2 && menu.children[0] === links[3] && menu.children[1] === links[5],
    'Header fitting leaves CSS-hidden links in the nav and moves only visible overflow links into More in order');
  button.fire('click');
  const firstVisible = d.activeElement === links[3];
  const stillOpen = [0, -1].every((width) => {
    inner.width = width;
    win.fire('resize');
    return !header.classList.contains('is-collapsed') && !box.hidden && !menu.hidden && first.style.paddingTop === '72px';
  });
  query(stillOpen, 'An unmeasurable header leaves the current navigation and section padding alone');
  header.classList.remove('is-collapsed');
  inner.width = 130;
  win.fire('resize');
  button.fire('click');
  menu.fire('click', { target: { closest: () => links[3] } });
  query(firstVisible && menu.hidden && d.activeElement === button && button['aria-expanded'] === 'false',
    'More focuses its first visible link and returns focus to the button when the link is activated');
  links[3].menuVisibilityHidden = true;
  button.fire('click');
  query(d.activeElement === links[5], 'Opening More skips an overflow link hidden by menu styles');
  box.fire('focusout', { relatedTarget: {} });
  const closedByTab = menu.hidden && button['aria-expanded'] === 'false';
  inner.width = 250;
  win.fire('resize');
  query(closedByTab && box.hidden && links.every((link, i) => nav.children[i] === link),
    'Tabbing out closes More and widening the header restores every link in order');
  query(!moreHtml().includes('aria-haspopup') && moreHtml().includes('aria-controls="header-more-menu"'),
    'More describes a disclosure with ordinary navigation links');

  const fixed = { ...events(), isConnected: true, dataset: { fixed: 'scroll' }, classList: classes(),
    style: { setProperty() {} }, getBoundingClientRect: () => ({ height: 50 }) };
  const view = { scrollY: 0, location: new URL('https://site.example/page.html?page=home') };
  const fixedDoc = { getElementById: () => fixed, defaultView: view,
    documentElement: { style: { setProperty() {} } }, querySelector: () => null };
  const fixedEvents = events();
  new Function('document', 'addEventListener', HEADER_FIXED_SCRIPT)(fixedDoc, fixedEvents.addEventListener);
  view.scrollY = 120;
  fixedEvents.fire('scroll');
  const click = (href) => fixedEvents.fire('click', { target: { closest: () => new URL(href, view.location) } });
  click('https://other.example/page.html?page=home#team');
  const afterExternal = fixed.classList.contains('is-away');
  click('?page=about#team');
  const afterOtherPage = fixed.classList.contains('is-away');
  click('#team');
  query(afterExternal && afterOtherPage && !fixed.classList.contains('is-away'),
    'Scroll Back shows for a section on this document only, including on a query-based page URL');

  const root = { style: { overflow: 'auto', paddingRight: '' }, clientWidth: 360 };
  const panel = { ...events(), style: { overflow: 'clip' }, getBoundingClientRect: () => ({ top: 0, height: 180 }) };
  const burger = { getBoundingClientRect: () => ({ bottom: 40 }) };
  const animations = [];
  panel.querySelector = (selector) => selector === '.header-burger' ? burger : selector === '.header-title' ? null : {};
  panel.animate = () => {
    const animation = { cancel() { this.cancelled = true; } };
    animations.push(animation);
    return animation;
  };
  bindHeaderMenu({ getElementById: () => panel, documentElement: root,
    defaultView: { innerWidth: 375, scrollX: 0, scrollY: 0, scrollTo() {},
      getComputedStyle: () => ({ paddingBottom: '8px', paddingRight: '0px' }) } }, () => {});
  panel.feMenuMoved(true);
  panel.feMenuMoved(false);
  const closed = panel.style.overflow === 'clip' && root.style.overflow === 'auto' && animations[0].cancelled;
  panel.feMenuMoved(true);
  animations[0].oncancel();
  const reopened = panel.style.overflow === 'hidden' && root.style.overflow === 'hidden';
  animations[1].onfinish();
  query(closed && reopened && panel.style.overflow === 'clip', 'Closing and reopening the phone menu preserves the header overflow across queued animation events');
};
