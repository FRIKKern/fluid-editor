// A recovery offer can stay open while the first row of the phone canvas is being edited.
import { BASE } from '../../lib/base.mjs';
import { reload } from '../../lib/cmux.mjs';

const page = 'draft-clearance';
const key = `fluid-editor:model:v2:${page}`;
const url = `${BASE}/index.html?replay&page=${page}`;

export default ({ S, evalJs, goto, waitFor, viewport, mouse, browser, add }) => {
  viewport(S, 1600, 1000);
  goto(S, `${BASE}/index.html?replay`);
  evalJs(S, `(() => {
    const layout = (area) => ({ area, z: 1, justify: 'flex-start', align: 'flex-start' });
    const shape = { id: 'first-row', type: 'shape', fill: '#ddd',
      layout: { desktop: layout([1, 8, 3, 20]), mobile: layout([1, 2, 3, 10]) } };
    const model = { version: 1, title: 'Draft clearance', header: null, sections: [{
      id: 's', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 14, mobile: 14 }, blocks: [shape],
    }] };
    localStorage.setItem('${key}', JSON.stringify(model));
    shape.fill = '#acf';
    localStorage.setItem('${key}:draft', JSON.stringify({ model }));
    return 1;
  })()`);
  goto(S, url);
  waitFor(S, '!!window.fe');
  const read = () => evalJs(S, `(() => {
    const frame = document.getElementById('site-frame');
    const canvas = frame.getBoundingClientRect();
    const bar = document.querySelector('.draft-bar')?.getBoundingClientRect();
    const block = frame.contentDocument.querySelector('[data-block-id="first-row"]').getBoundingClientRect();
    const x = block.left + block.width / 2, y = block.top + 4;
    const point = [canvas.left + x, canvas.top + y];
    const hit = document.elementFromPoint(...point);
    return JSON.stringify({ view: fe.bp, width: innerWidth, header: document.getElementById('top-bar').getBoundingClientRect().bottom,
      canvasTop: canvas.top, canvasBottom: canvas.bottom, bar,
      point, hitsBlock: hit === frame && frame.contentDocument.elementFromPoint(x, y)?.closest('[data-block-id]')?.dataset.blockId === 'first-row',
      covered: !!hit?.closest('.draft-bar'), selected: fe.sel?.bid, draft: localStorage.getItem('${key}:draft') !== null });
  })()`);
  const clearsCanvas = ({ header, bar, canvasTop }) => bar?.top === header + 8 && canvasTop >= bar.bottom + 8;
  const desktop = read();
  add('draft clearance: Desktop keeps the offer 8 px below the header and the canvas flush',
    desktop.view === 'desktop' && desktop.bar?.top === desktop.header + 8 && desktop.canvasTop === desktop.header,
    JSON.stringify(desktop));

  browser(S, 'click', '#bp-mobile');
  const phone = read();
  add('draft clearance: Mobile reserves space for the bar above the canvas',
    phone.view === 'mobile' && clearsCanvas(phone) && phone.canvasBottom === desktop.canvasBottom,
    JSON.stringify(phone));

  mouse(S, 'move', ...phone.point);
  mouse(S, 'down', ...phone.point, { buttons: 1 });
  mouse(S, 'up', ...phone.point);
  const pressed = read();
  add('draft clearance: a real press selects the first-row block while the offer stays open',
    phone.hitsBlock && pressed.selected === 'first-row' && !!pressed.bar,
    JSON.stringify({ before: phone, after: pressed }));

  viewport(S, 320, 800);
  reload(S);
  waitFor(S, '!!window.fe && fe.bp === "mobile"');
  const narrow = read();
  add('draft clearance: a wrapping offer still fits and clears a narrow Mobile canvas after reload',
    narrow.width === 320 && clearsCanvas(narrow) && narrow.bar.left >= 8 && narrow.bar.right <= narrow.width - 8
      && narrow.bar.height > phone.bar?.height,
    JSON.stringify(narrow));

  browser(S, 'click', '.draft-bar button:last-of-type');
  const discarded = read();
  add('draft clearance: Discard returns the canvas to the header and clears the draft',
    discarded.view === 'mobile' && !discarded.bar && !discarded.draft && discarded.canvasTop === discarded.header
      && discarded.canvasBottom === narrow.canvasBottom,
    JSON.stringify(discarded));

  evalJs(S, `(() => {
    localStorage.removeItem('${key}');
    localStorage.removeItem('fluid-editor:view:v1:${page}');
    sessionStorage.removeItem('fluid-editor:place:v1:${page}');
    return 1;
  })()`);
  viewport(S, 1600, 1000);
};
