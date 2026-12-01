// Sections as named regions on the published page and in Export HTML (ours, the landmark and skip-link practice; not on
// the oracle, 0005). Each .page-section in <main> and in the site footer takes role region and a name: its first heading's
// words, else its Anchor Link (link-suggest.js), else 'Section 3' by its place. The Skip to content link gains a Sections
// button beside it, shown while the link or the button has the focus; it opens a menu of the page's section names, the
// footer's after a separator. ArrowUp and ArrowDown move, Home and End go to the ends, Enter scrolls to the section and
// focuses it, Escape closes the menu and gives the focus back to the button. The sectionHtml markup stays as read; this
// script adds the roles. It runs as source (code-copy.js appends it), so it names nothing outside itself.
export function bindPageRegions(doc) {
  const win = doc.defaultView;
  if (win.__pageRegions) return;
  win.__pageRegions = true;
  const words = (e) => (e?.textContent || '').replace(/\s+/g, ' ').trim();
  const groups = () => [
    [...doc.querySelectorAll('#page .page-section')],
    [...doc.querySelectorAll('#footer-sections .page-section')],
  ];
  const nameOf = (s, i) => words(s.querySelector('h1, h2, h3, h4, h5, h6')) || s.id || `Section ${i + 1}`;
  const label = () => {
    for (const list of groups()) list.forEach((s, i) => {
      if (s.getAttribute('role') !== 'region') s.setAttribute('role', 'region');
      const name = nameOf(s, i);
      if (s.getAttribute('aria-label') !== name) s.setAttribute('aria-label', name);
    });
  };
  label();
  // A redraw of the page (page.html draws a newer Save in place) brings new sections.
  new win.MutationObserver(label).observe(doc.body, { childList: true, subtree: true });

  const skip = doc.querySelector('.skip-link');
  if (!skip) return;
  const css = doc.createElement('style');
  css.textContent = '.skip-link.fe-skip-open{left:8px;top:8px}'
    + '.fe-skip-sections{position:absolute;left:-9999px;top:8px;z-index:10000;padding:10px 16px;background:#fff;color:#000;border:0;font:500 16px/1.4 Poppins,sans-serif;cursor:pointer}'
    + '.fe-skip-sections:focus{outline:2px solid currentColor;outline-offset:2px}'
    + '.fe-skip-menu{position:absolute;z-index:10000;min-width:200px;max-width:min(360px,calc(100vw - 16px));max-height:60vh;overflow:auto;margin:0;padding:4px 0;background:#fff;color:#000;font:15px/1.4 Poppins,sans-serif;box-shadow:0 4px 16px rgba(0,0,0,.25)}'
    + '.fe-skip-menu[hidden]{display:none}'
    + '.fe-skip-menu button{display:block;width:100%;padding:6px 16px;border:0;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer}'
    + '.fe-skip-menu button:focus{outline:2px solid currentColor;outline-offset:-2px}'
    + '.fe-skip-menu hr{margin:4px 0;border:0;border-top:1px solid #ccc}'
    + '.page-section[data-fe-jumped]:focus{outline:none}'
    + '@media print{.fe-skip-sections,.fe-skip-menu{display:none!important}}';
  doc.head.append(css);
  const btn = doc.createElement('button');
  btn.type = 'button';
  btn.className = 'fe-skip-sections';
  btn.textContent = 'Sections';
  btn.setAttribute('aria-haspopup', 'menu');
  btn.setAttribute('aria-expanded', 'false');
  btn.setAttribute('aria-controls', 'fe-skip-menu');
  const menu = doc.createElement('div');
  menu.className = 'fe-skip-menu';
  menu.id = 'fe-skip-menu';
  menu.setAttribute('role', 'menu');
  menu.setAttribute('aria-label', 'Sections');
  menu.hidden = true;
  skip.after(btn, menu);
  const items = () => [...menu.querySelectorAll('[role="menuitem"]')];
  const inside = (e) => e && (e === skip || e === btn || menu.contains(e));
  // The link sits off screen until focused (site.css); while the focus is on any of the three, the link and button show.
  const place = () => {
    const on = inside(doc.activeElement);
    skip.classList.toggle('fe-skip-open', on);
    btn.style.left = on ? `${skip.offsetLeft + skip.offsetWidth + 8}px` : '';
    if (!menu.hidden) { menu.style.left = btn.style.left; menu.style.top = `${btn.offsetTop + btn.offsetHeight + 4}px`; }
  };
  const close = (back) => {
    if (menu.hidden) return;
    menu.hidden = true;
    btn.setAttribute('aria-expanded', 'false');
    if (back) btn.focus();
    place();
  };
  const jump = (s) => {
    close(false);
    if (!s.hasAttribute('tabindex')) { s.setAttribute('tabindex', '-1'); s.setAttribute('data-fe-jumped', ''); }
    s.focus({ preventScroll: true });
    s.scrollIntoView({ block: 'start' });
    place();
  };
  const open = (at) => {
    menu.textContent = '';
    const [main, foot] = groups();
    const add = (s, i) => {
      const it = doc.createElement('button');
      it.type = 'button';
      it.setAttribute('role', 'menuitem');
      it.tabIndex = -1;
      it.textContent = nameOf(s, i);
      it.addEventListener('click', () => jump(s));
      menu.append(it);
    };
    main.forEach(add);
    if (main.length && foot.length) { const hr = doc.createElement('hr'); hr.setAttribute('role', 'separator'); menu.append(hr); }
    foot.forEach(add);
    const list = items();
    if (!list.length) return;
    menu.hidden = false;
    btn.setAttribute('aria-expanded', 'true');
    place();
    list[at === 'last' ? list.length - 1 : 0].focus();
  };
  btn.addEventListener('click', () => (menu.hidden ? open('first') : close(true)));
  btn.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    open(e.key === 'ArrowUp' ? 'last' : 'first');
  });
  menu.addEventListener('keydown', (e) => {
    const list = items(), k = list.indexOf(doc.activeElement);
    let to = -1;
    if (e.key === 'ArrowDown') to = (k + 1) % list.length;
    else if (e.key === 'ArrowUp') to = (k - 1 + list.length) % list.length;
    else if (e.key === 'Home') to = 0;
    else if (e.key === 'End') to = list.length - 1;
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(true); return; }
    else if (e.key === 'Tab') { close(true); return; } // the Tab then goes on from the button
    else return;
    e.preventDefault();
    list[to]?.focus();
  });
  doc.addEventListener('focusin', place);
  doc.addEventListener('focusout', () => win.setTimeout(() => { if (!inside(doc.activeElement)) close(false); place(); }, 0));
  doc.addEventListener('pointerdown', (e) => { if (!menu.hidden && !inside(e.target)) close(false); });
}
export const PAGE_REGIONS_SCRIPT = `(${bindPageRegions})(document);`;
