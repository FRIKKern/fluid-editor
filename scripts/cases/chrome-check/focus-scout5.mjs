// Scout 5's keyboard focus (ours, none read on the oracle), at 1440 and 390 wide, by real key presses:
// - Add a Section: a section added by Enter on a tile, or by a real press on one, gives the focus to the new section's first
//   block, its ring drawn (:focus-visible, and the J12 hover ring on that block); a blank section gives it to its first
//   button (Add Block, or Switch to Desktop View to add blocks in Mobile View); before, the focus fell to <body> and the next Tab started at Save.
// - The Pages menu, its Start from step and the Sections list: the row with the keyboard focus has a ring, not only the
//   hover grey, so it no longer looks the same as the hovered row.
// - The link editor: its address field with the focus rings its grey row.
// - Site Styles: Escape with the focus in the panel closes it and gives the focus back to the Site Styles button, the side
//   panel (1440) as the sheet (390) already did. Since scout 8 Escape in a level below the top goes back one level first, so
//   from Fonts > Headings it takes three: to Fonts, to the top, and closed.
import { BASE } from '../../lib/base.mjs';

export default async ({ S, evalJs, goto, waitFor, viewport, pause, browser, cleanStart, add, capture = () => {} }) => {
  const read = (js) => evalJs(S, js);
  const press = (key) => browser(S, 'press', key);
  const open = () => {
    goto(S, `${BASE}/index.html?replay`);
    waitFor(S, '() => !!window.fe && !!document.querySelector("#site-frame")?.contentDocument?.querySelector(".fe-block")');
    if (read('!!document.querySelector(".draft-bar")')) browser(S, 'click', '.draft-bar button:last-of-type');
  };
  // The element with the focus, and its ring: :focus-visible with an outline drawn (the browser's own is auto 1px), or a shadow.
  const RING = `const ring = (el) => { if (!el?.matches(':focus-visible')) return false; const cs = el.ownerDocument.defaultView.getComputedStyle(el);
    return (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0) || cs.boxShadow !== 'none'; };`;
  // Add a Section opened from the keys: a block focused, Alt+Shift+E, the section's Add Section (below) focused, Enter.
  const addSection = async () => {
    read(`(() => { const f = document.querySelector('#site-frame'), d = f.contentDocument; d.defaultView.scrollTo(0, 0); f.focus(); d.querySelector('.fe-block').focus(); return 1; })()`);
    press('Alt+Shift+e');
    waitFor(S, `() => !!document.querySelector('#section-chrome [data-sc="add-section-below"]')?.offsetWidth`);
    read(`document.querySelector('#section-chrome [data-sc="add-section-below"]').focus()`);
    press('Enter');
    waitFor(S, `() => !document.querySelector('#add-section-panel').hidden && !!document.querySelector('#add-section-panel [data-as-template]')`);
    await pause(200);
  };
  const landed = (ids) => read(`(() => { ${RING}
    const f = document.getElementById('site-frame'), d = f.contentDocument, a = d.activeElement, was = ${JSON.stringify(ids)};
    const sec = a?.closest?.('section[data-section-id]'), id = sec?.dataset.sectionId || null;
    return { top: document.activeElement === f ? 'frame' : document.activeElement?.tagName || null, closed: document.getElementById('add-section-panel').hidden,
      isNew: !!id && !was.includes(id) && fe.model.sections.some((s) => s.id === id), block: a?.matches?.('.fe-block') ? a.dataset.blockId : (a?.className || a?.tagName || null),
      first: !!sec && a === [...sec.querySelectorAll('.fe-block[tabindex="0"]')].find((x) => x.getClientRects().length), keyed: !!a?.matches?.(':focus-visible'),
      ring: (() => { const rings = [...d.querySelectorAll('.fe-indicator.is-hover')].filter((x) => x.getClientRects().length), q = a?.getBoundingClientRect?.(), r = rings[0]?.getBoundingClientRect();
        return rings.length === 1 && !!q && !!r && Math.abs(r.left - q.left) <= 2 && Math.abs(r.top - q.top) <= 2 && Math.abs(r.width - q.width) <= 4 && Math.abs(r.height - q.height) <= 4; })() };
  })()`);
  const ids = () => read(`fe.model.sections.map((s) => s.id)`);

  for (const [w, h] of [[1440, 900], [390, 844]]) {
    const N = `focus scout 5 ${w}`, shot = (name) => capture(`${name}-${w}`);
    viewport(S, w, h);
    cleanStart(S, BASE);
    open();

    // Add a Section by keys: Enter on the first tile shown.
    await addSection();
    let was = ids();
    read(`document.querySelector('#add-section-panel [data-as-template]').focus()`);
    press('Enter');
    await pause(500);
    const keyed = landed(was);
    add(`${N}: a section added by Enter gives the focus to its first block, ring drawn`,
      keyed.closed && keyed.top === 'frame' && keyed.isNew && keyed.first && keyed.keyed && keyed.ring, JSON.stringify(keyed));
    shot('addsec-keys');

    // Add a Section by a real press on a tile.
    open();
    await addSection();
    was = ids();
    browser(S, 'click', '#add-section-panel [data-as-template]');
    await pause(500);
    const pressed = landed(was);
    add(`${N}: a section added by a press gives the focus to its first block, ring drawn`,
      pressed.closed && pressed.top === 'frame' && pressed.isNew && pressed.first && pressed.keyed && pressed.ring, JSON.stringify(pressed));
    shot('addsec-press');

    // Empty: a Blank section added by Enter gives the focus to its first button shown (desktop: the empty panel's Add Block;
    // Mobile View: its Switch to Desktop View to add blocks, scout 11), ring drawn.
    open();
    await addSection();
    was = ids();
    read(`document.querySelector('#add-section-panel [data-as="blank"]').focus()`);
    press('Enter');
    await pause(500);
    const blank = read(`(() => { ${RING} const f = document.getElementById('site-frame'), a = f.contentDocument.activeElement, id = a?.closest?.('section[data-section-id]')?.dataset.sectionId;
      return { top: document.activeElement === f, isNew: !!id && !${JSON.stringify(was)}.includes(id), button: a?.tagName === 'BUTTON' ? a.textContent.trim() : (a?.className || a?.tagName || null), ring: ring(a) }; })()`);
    add(`${N}: a blank section added by Enter gives the focus to its first button, ring drawn`,
      blank.top && blank.isNew && (blank.button === 'Add Block' || blank.button === 'Switch to Desktop View to add blocks') && blank.ring, JSON.stringify(blank));
    shot('addsec-blank');

    // The Pages menu by keys: the page being edited has the focus, ArrowUp moves it to Home; the focused row has a ring and
    // the hovered one (pointer over the demo's row) none.
    open();
    read(`(() => { fe.select(null); document.getElementById('pages-toggle').focus(); return 1; })()`);
    press('Enter');
    await pause(300);
    press('ArrowUp');
    await pause(150);
    browser(S, 'hover', '#page-list .pl-page[data-page=""]');
    await pause(150);
    const rows = (q) => read(`(() => { ${RING} const a = document.activeElement, hov = document.querySelector('${q}:hover');
      return { focus: a?.matches?.('${q}') ? (a.dataset.page ?? a.dataset.starter ?? a.textContent.trim().slice(0, 20)) : (a?.id || a?.className || a?.tagName || null), ring: ring(a),
        hover: hov && hov !== a ? { ring: ring(hov), outline: getComputedStyle(hov).outlineStyle } : null }; })()`);
    const pages = rows('.pl-page');
    add(`${N}: the Pages menu row with the keyboard focus has a ring, the hovered row none`,
      pages.focus === 'home' && pages.ring && !!pages.hover && !pages.hover.ring && pages.hover.outline === 'none', JSON.stringify(pages));
    shot('pages-row');

    // Start from by keys: ArrowDown to New Page, Enter; the step's rows take the arrows, and the focused one has a ring.
    for (let i = 0; i < 20 && !read(`!!document.activeElement?.matches?.('.pl-new')`); i++) { press('ArrowDown'); await pause(60); }
    press('Enter');
    await pause(300);
    for (let i = 0; i < 4 && !read(`!!document.activeElement?.matches?.('.pl-page')`); i++) { press('ArrowDown'); await pause(80); }
    press('ArrowDown');
    await pause(150);
    const start = rows('.pl-page');
    add(`${N}: the Start from row with the keyboard focus has a ring`,
      read(`!!document.querySelector('#page-list .pl-start-head')`) && typeof start.focus === 'string' && start.ring, JSON.stringify(start));
    shot('start-from-row');
    press('Escape');
    await pause(150);
    press('Escape');
    await pause(150);

    // The Sections list by keys: Enter on its button focuses the first row, ArrowDown the next; that row has a ring.
    read(`document.getElementById('sections-toggle').focus()`);
    press('Enter');
    await pause(300);
    press('ArrowDown');
    await pause(150);
    const outline = read(`(() => { ${RING} const a = document.activeElement; return { row: !!a?.matches?.('.so-row'), sid: a?.dataset?.sid || null, ring: ring(a) }; })()`);
    add(`${N}: the Sections list row with the keyboard focus has a ring`, outline.row && outline.ring, JSON.stringify(outline));
    shot('sections-row');
    press('Escape');
    await pause(150);

    // The link editor's address field: a Button block selected, Alt+F10 to the toolbar's Link (at 1440) or the panel's
    // Attach link by Tab (at 390, Mobile View's toolbar has no Link), Enter; the field has the focus and its row a ring.
    open();
    read(`(async () => { fe.select(null); await new Promise((r) => setTimeout(r, 150));
      const s = fe.model.sections.find((x) => x.blocks.some((b) => b.type === 'button' && b.label === 'Learn more')), b = s.blocks.find((x) => x.type === 'button' && x.label === 'Learn more');
      fe.select(s.id, b.id); await new Promise((r) => setTimeout(r, 300)); return 1; })()`);
    const toBar = async (tb) => {
      press('Alt+F10'); await pause(150);
      for (let i = 0; i < 12 && read('document.activeElement?.dataset?.tb || ""') !== tb; i++) { press('ArrowRight'); await pause(80); }
    };
    if (w >= 768) await toBar('link');
    else {
      await toBar('edit'); press('Enter'); await pause(400);
      for (let i = 0; i < 40 && !read(`!!document.activeElement?.matches?.('#block-panel .bp-attach')`); i++) { press('Tab'); await pause(60); }
    }
    press('Enter');
    await pause(600);
    const field = read(`(() => { const a = document.activeElement, row = a?.closest?.('.lk-row'), cs = row && getComputedStyle(row);
      return { field: !!a?.matches?.('#link-popover .lk-input'), shadow: cs?.boxShadow || null }; })()`);
    add(`${N}: the link editor's address field with the focus rings its row`, field.field && !!field.shadow && field.shadow !== 'none', JSON.stringify(field));
    shot('link-field');
    for (let i = 0; i < 3 && read('!document.getElementById("link-popover").hidden'); i++) { press('Escape'); await pause(200); }

    // Site Styles: opened by Enter on its button, the focus in the panel (Close, or the sheet's Done); Tab once, Escape.
    open();
    read(`(() => { fe.select(null); document.getElementById('site-styles-toggle').focus(); return 1; })()`);
    press('Enter');
    await pause(400);
    press('Tab');
    await pause(150);
    const inside = read(`document.getElementById('site-styles').contains(document.activeElement)`);
    shot('site-styles-open');
    // An open list in the panel takes the first Escape: Fonts, Headings, Weight opened by Enter; Escape closes only the list.
    for (const q of ['[data-ss-view="Fonts"]', '[data-ss-view="Headings"]', '[data-ss-select="type.h.weight"]']) {
      read(`document.querySelector('#site-styles ${q}')?.focus()`);
      press('Enter');
      await pause(300);
    }
    const listOpen = read(`!!document.querySelector('#site-styles .ss-options[role="listbox"]')`);
    press('Escape');
    await pause(300);
    const list = read(`({ listOpen: ${listOpen}, listClosed: !document.querySelector('#site-styles .ss-options[role="listbox"]'), panelOpen: !document.getElementById('site-styles').hidden,
      focus: document.activeElement?.dataset?.ssSelect || null })`);
    add(`${N}: Escape in an open list of Site Styles closes only the list`, list.listOpen && list.listClosed && list.panelOpen && list.focus === 'type.h.weight', JSON.stringify(list));
    for (let i = 0; i < 3; i++) { press('Escape'); await pause(i < 2 ? 250 : 400); } // Headings to Fonts, Fonts to the top, closed
    const esc = read(`(() => { ${RING} const t = document.getElementById('site-styles-toggle');
      const cs = getComputedStyle(t);
      return { closed: document.getElementById('site-styles').hidden, focus: document.activeElement === t, ring: ring(t), outline: cs.outlineStyle + ' ' + cs.outlineWidth, pressed: t.getAttribute('aria-pressed') }; })()`);
    add(`${N}: Escape in Site Styles closes it, the focus back on its button with a ring`,
      inside && esc.closed && esc.focus && esc.ring && esc.pressed === 'false', JSON.stringify({ inside, ...esc }));
    shot('site-styles-escape');
  }
  viewport(S, 1600, 1000);
};
