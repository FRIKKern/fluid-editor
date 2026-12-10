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
    fe.load(m);
    return [...document.querySelectorAll('#page-map .pm-band')].slice(0, 2).map(b => b.title);
  })()`);
  add('scout page map: short titles keep all their words and width-limited titles end in an ellipsis',
    labels[0] === titles[0] && labels[1]?.endsWith('…') && titles[1].startsWith(labels[1].slice(0, -1) + ' '),
    JSON.stringify(labels));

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
  viewport(S, 1600, 1000);
};
