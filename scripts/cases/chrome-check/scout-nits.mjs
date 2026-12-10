import { BASE } from '../../lib/base.mjs';

const layers = '#section-chrome [data-sc="layers"]';
const addBlock = '#section-chrome [data-sc="add-block"]';
const titles = ['A full title with six short words', 'A longer title with several words repeated to exceed the width available in a compact hover label'];

export default async ({ S, evalJs, goto, waitFor, viewport, pause, mouse, browser, cleanStart, add, capture = () => {} }) => {
  const open = () => {
    goto(S, `${BASE}/index.html?replay`);
    waitFor(S, '() => !!window.fe && !!document.querySelector("#site-frame")?.contentDocument?.querySelector(".fe-block")');
    if (evalJs(S, '!!document.querySelector(".draft-bar")')) browser(S, 'click', '.draft-bar button:last-of-type');
  };
  const press = (key) => browser(S, 'press', key);
  const click = (selector) => browser(S, 'click', selector);
  const read = () => evalJs(S, `(() => {
    const f = document.getElementById('site-frame'), d = f.contentDocument, bar = document.getElementById('block-toolbar');
    const box = (el) => el?.getClientRects().length ? el.getBoundingClientRect().toJSON() : null;
    const hit = (el) => {
      const q = box(el);
      return !!q && el.contains(document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2));
    };
    const burger = box(d.querySelector('.header-burger')), frame = box(f);
    const clearMenu = burger && document.elementFromPoint(frame.left + burger.right - 1, frame.top + burger.top + burger.height / 2) === f;
    return { bar: box(bar), anchor: bar.offsetLeft, stageLeft: box(document.getElementById('stage')).left,
      layerBox: box(document.querySelector('${layers}')), layers: hit(document.querySelector('${layers}')),
      add: hit(document.querySelector('${addBlock}')), clearMenu,
      map: box(document.getElementById('page-map')), frame, selected: fe.sel?.bid || null };
  })()`);

  viewport(S, 1280, 800);
  cleanStart(S, BASE);
  open();
  mouse(S, 'move', 620, 420);
  waitFor(S, `() => !!document.querySelector('${addBlock}')?.offsetWidth`);
  await pause(200); // the section buttons' entrance
  click(addBlock);
  click('#add-block-menu [data-add="Text"]');
  await pause(250);
  const picked = read();
  add('scout toolbar: a top-left Text keeps the Layers button clear', !!picked.selected && picked.layers
    && picked.bar?.left >= picked.layerBox?.right && picked.stageLeft + picked.anchor < picked.layerBox?.right,
    JSON.stringify(picked));
  capture('toolbar-clear-of-layers');
  click(layers);
  add('scout toolbar: a pointer press on Layers opens the panel', evalJs(S, '!document.getElementById("layers-panel").hidden'));
  press('Escape');
  evalJs(S, `(() => {
    const id = ${JSON.stringify(picked.selected)};
    const block = document.getElementById('site-frame').contentDocument.querySelector('[data-block-id="' + id + '"]');
    if (!block) return;
    fe.select(block.closest('[data-section-id]').dataset.sectionId, id);
    block.focus();
  })()`);
  press('Alt+Shift+e');
  await pause(250);
  const both = read();
  add('scout toolbar: Layers and Add Block can both be reached with section controls shown', both.layers && both.add && !!both.bar,
    JSON.stringify(both));
  capture('toolbar-clear-of-section-controls');
  click(addBlock);
  add('scout toolbar: a pointer press on the visible Add Block opens its menu', evalJs(S, '!document.getElementById("add-block-menu").hidden'));

  open();
  const labels = evalJs(S, `(() => {
    const m = structuredClone(fe.model);
    const texts = ${JSON.stringify(titles)};
    for (const [i, text] of texts.entries()) {
      const s = m.sections[i];
      delete s.name;
      s.blocks = [{ ...s.blocks[0], type: 'text', html: '<p>' + text + '</p>' }];
    }
    const third = m.sections[2];
    delete third.name;
    third.blocks = [{ ...third.blocks[0], id: 'pm-head', type: 'text', html: '<h2>Our team</h2>' }, { ...third.blocks[0], id: 'pm-body', type: 'text', html: '<p>Body words follow the heading</p>' }];
    fe.load(m);
    return [...document.querySelectorAll('#page-map .pm-band')].slice(0, 3).map(b => b.title);
  })()`);
  add('scout page map: short titles keep all their words and width-limited titles end in an ellipsis',
    labels[0] === titles[0] && labels[1]?.endsWith('…') && titles[1].startsWith(labels[1].slice(0, -1) + ' '),
    JSON.stringify(labels));
  add("scout page map: a hover title is its section's first block, not the heading run into the body",
    labels[2] === 'Our team', JSON.stringify(labels));

  viewport(S, 375, 800);
  open();
  await pause(300);
  const narrow = read();
  add('scout page map: the rail stays off the canvas and menu at 375', !narrow.map && narrow.clearMenu,
    JSON.stringify(narrow));
  capture('page-map-hidden-at-375');
  viewport(S, 1280, 800);
  await pause(300);
  const wide = read();
  add('scout page map: the rail returns as the canvas widens', wide.map?.width === 10, JSON.stringify(wide));
  click('#bp-mobile');
  mouse(S, 'move', 5, 5);
  await pause(300);
  const phone = read();
  add('scout page map: the rail has room beside the phone on a wide window', phone.map?.left > phone.frame.right, JSON.stringify(phone));
  capture('page-map-beside-phone');

  // 390 wide (a phone-sized window on the Desktop view): the bar clears Layers and Add Block without covering the
  // selected block, and its size chip stays on the stage. Boxes are read in the window's coordinates.
  viewport(S, 390, 844);
  open();
  await pause(300);
  const pick = (sid, bid, y) => {
    const at = evalJs(S, `(async () => {
      const f = document.getElementById('site-frame'), W = f.contentWindow, el = f.contentDocument.querySelector('.fe-block[data-block-id="${bid}"]');
      W.scrollTo(0, W.scrollY + el.getBoundingClientRect().top - ${y}); await new Promise((r) => setTimeout(r, 250));
      fe.select(${JSON.stringify(sid)}, ${JSON.stringify(bid)}); await new Promise((r) => setTimeout(r, 150));
      const q = el.getBoundingClientRect(), fr = f.getBoundingClientRect();
      return { x: fr.left + q.left + Math.min(q.width / 2, 60), y: fr.top + q.top + Math.min(q.height / 2, 20) };
    })()`);
    mouse(S, 'move', at.x, at.y);
  };
  const geo = () => evalJs(S, `(() => {
    const f = document.getElementById('site-frame'), d = f.contentDocument, fr = f.getBoundingClientRect();
    const box = (el, dx = 0, dy = 0) => el?.getClientRects().length ? (({ left, top, right, bottom }) => ({ left: left + dx, top: top + dy, right: right + dx, bottom: bottom + dy }))(el.getBoundingClientRect()) : null;
    const tb = document.getElementById('block-toolbar'), engine = d.querySelector('section[data-section-id="' + fe.sel?.sid + '"] .fluid-engine');
    return { sel: fe.sel?.bid || null, bar: tb.hidden ? null : box(tb), chip: box(tb.querySelector('.tb-size')),
      ring: box(engine?.querySelector(':scope > .fe-indicator:not(.is-member):not(.is-hover)'), fr.left, fr.top),
      layers: box(document.querySelector('${layers}')), add: box(document.querySelector('${addBlock}')),
      stage: box(document.getElementById('stage')) };
  })()`);
  const meet = (a, b) => !!a && !!b && a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
  const check = (label, g) => {
    const parts = [g.bar, g.chip].filter(Boolean), detail = JSON.stringify(g);
    add(`scout toolbar 390: ${label}: the bar stays off the selected block's ring`, !!g.bar && !!g.ring && !parts.some((p) => meet(p, g.ring)), detail);
    add(`scout toolbar 390: ${label}: the bar stays off Layers and Add Block`, !!g.bar && !!g.layers && !parts.some((p) => meet(p, g.layers) || meet(p, g.add)), detail);
    add(`scout toolbar 390: ${label}: the size chip is inside the stage`, !!g.chip && g.chip.left >= g.stage.left && g.chip.right <= g.stage.right, detail);
  };
  // The sign-off's case on the sample page: section 2's first block with its top 308 px down the canvas, where the bar's
  // anchor touched Layers and the bar went under the block's content but inside its ring.
  const first2 = evalJs(S, `(() => {
    const sec = document.getElementById('site-frame').contentDocument.querySelectorAll('section.page-section')[1];
    const els = [...sec.querySelectorAll('.fe-block')].filter((e) => !e.parentElement.closest('.fe-block')).sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top);
    return { sid: sec.dataset.sectionId, bid: els[0].dataset.blockId };
  })()`);
  pick(first2.sid, first2.bid, 308);
  await pause(400);
  check('the sample page\'s section 2 first block', geo());
  capture('toolbar-390-sample-s2-first');
  // Three sections whose desktop and phone places match, so the ring is drawn where the block shows: each one's first
  // and last block, scrolled 300 px down the canvas.
  const area = (r0, r1) => ({ area: [r0, 2, r1, 9], z: 1, justify: 'flex-start', align: 'flex-start' });
  const text = (id, html, r0, r1) => ({ id, type: 'text', html, layout: { desktop: area(r0, r1), mobile: area(r0, r1) } });
  const sections = [1, 2, 3].map((n) => ({ id: `n${n}`, theme: '', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 16, mobile: 16 },
    blocks: [text(`n${n}a`, `<h2>Section ${n}</h2><p>Each block in this section stores where it starts and where it ends on the grid.</p>`, 2, 8),
      text(`n${n}z`, `<p>The last block of section ${n} sits lower down, under the first, with words enough for a few lines.</p>`, 10, 16)] }));
  evalJs(S, `(async () => { fe.load(${JSON.stringify({ version: 1, title: 'Narrow', sections })}); await new Promise((r) => setTimeout(r, 300)); return 1; })()`);
  for (const s of sections) for (const [k, b] of [['first', s.blocks[0]], ['last', s.blocks[1]]].values()) {
    pick(s.id, b.id, 300);
    await pause(400);
    check(`section ${s.id.slice(1)}'s ${k} block`, geo());
    capture(`toolbar-390-section-${s.id.slice(1)}-${k}`);
  }
  // Layers and Add Block shown together (Alt+Shift+E) over a first block.
  pick('n2', 'n2a', 300);
  await pause(300);
  press('Alt+Shift+e');
  await pause(300);
  check('section 2 first block with Add Block shown', geo());

  // The Sections list on the sample page stands wholly in the 390 window, its search field too.
  open();
  await pause(300);
  click('#sections-toggle');
  await pause(300);
  const list = evalJs(S, `(() => {
    const box = (el) => el?.getClientRects().length ? el.getBoundingClientRect().toJSON() : null;
    const list = document.getElementById('section-outline');
    return { list: box(list), field: box(list.querySelector('.so-filter-box')), w: innerWidth, h: innerHeight };
  })()`);
  const inside = (b) => !!b && b.left >= 0 && b.top >= 0 && b.right <= list.w && b.bottom <= list.h;
  add('scout sections list 390: the list and its search field are inside the window', inside(list.list) && inside(list.field), JSON.stringify(list));
  capture('sections-list-390');
  click('#sections-toggle');
  viewport(S, 1600, 1000);
};
