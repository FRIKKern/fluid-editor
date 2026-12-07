// A typing burst adds a paragraph and pushes the blocks below it. Undo and Redo restore the
// rendered grid on both sides of the burst, including after the text edit closes.
import { isDeepStrictEqual } from 'node:util';
import { BASE } from '../../lib/base.mjs';
import { cdp } from '../../lib/cmux.mjs';

const original = '<p>First line</p><p>Second line</p>';
const typed = original + '<p>A</p>';
const layout = (area) => ({
  desktop: { area, z: 1, justify: 'flex-start', align: 'flex-start' },
  mobile: { area: [area[0], 2, area[2], 8], z: 1, justify: 'flex-start', align: 'flex-start' },
});
const shape = (id, area) => ({ id, type: 'shape', fill: '#ddd', layout: layout(area) });
const firstArea = [1, 2, 3, 14];
const below = [3, 2, 6, 8];

export default async ({ S, evalJs, goto, waitFor, viewport, browser, add }) => {
  goto(S, `${BASE}/index.html?replay`);
  waitFor(S, 'window.fe');
  viewport(S, 1600, 945);

  for (const [name, neighbors, pushed] of [
    ['one neighbor', [shape('below', below)], { below: '4/2/7/8' }],
    ['several neighbors', [shape('below', below), shape('alongside', [3, 17, 5, 22]), shape('farther', [8, 2, 11, 8])],
      { below: '4/2/7/8', farther: '9/2/12/8' }],
  ]) {
    const blocks = [{ id: 'text', type: 'text', html: original, layout: layout(firstArea) }, ...neighbors];
    const page = { version: 1, title: 'Undo layout', sections: [{
      id: 's', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 14, mobile: 14 }, blocks,
    }] };
    evalJs(S, `(() => { fe.setBp('desktop'); fe.load(${JSON.stringify(page)}); return 1; })()`);
    const read = () => evalJs(S, `(() => {
      const f = document.getElementById('site-frame'), d = f.contentDocument;
      const el = d.querySelector('[data-block-id="text"] .sqs-html-content');
      const areas = Array.from(d.querySelectorAll('.fe-block[data-block-id]'), (b) =>
        [b.dataset.blockId, f.contentWindow.getComputedStyle(b).gridArea.replaceAll(' ', '')]);
      return JSON.stringify({ html: el.innerHTML, areas: Object.fromEntries(areas),
        rows: fe.model.sections[0].rows.desktop, editing: el.isContentEditable });
    })()`);
    const check = (what, got, want) => {
      add(`text undo layout, ${name}: ${what}`, isDeepStrictEqual(got, want),
        `want ${JSON.stringify(want)}, got ${JSON.stringify(got)}`);
    };
    const typeBurst = () => {
      evalJs(S, `(() => { fe.edit('s', 'text'); return 1; })()`);
      cdp(S, { op: 'presses', keys: ['Enter', 'A'] });
    };
    const closeEdit = () => cdp(S, { op: 'presses', keys: ['Escape', 'Escape'] });
    const start = read();
    const initialAreas = Object.fromEntries(blocks.map((b) => [b.id, b.layout.desktop.area.join('/')]));
    check('initial text and grid at 1600 × 945', { ...start, viewport: evalJs(S, 'JSON.stringify([innerWidth, innerHeight])') },
      { html: original, areas: initialAreas, rows: 14, editing: false, viewport: [1600, 945] });

    typeBurst();
    const grown = read();
    check('typing grows the Text and pushes the overlapping and lower Shapes', grown, {
      html: typed,
      areas: { ...initialAreas, text: '1/2/4/14', ...pushed },
      rows: 15, editing: true,
    });

    browser(S, 'press', 'Meta+z');
    check('Undo restores the text, grid and section rows during editing', read(), { ...start, editing: true });
    closeEdit();
    check('closing the edit keeps the restored layout', read(), start);
    browser(S, 'press', 'Meta+Shift+z');
    check('Redo after closing restores the typed text and pushed layout', read(), { ...grown, editing: false });
    browser(S, 'press', 'Meta+z');
    check('Undo after Redo restores the original layout', read(), start);

    typeBurst();
    closeEdit();
    check('closing before Undo commits the grown layout', read(), { ...grown, editing: false });
    browser(S, 'press', 'Meta+z');
    check('Undo of the committed edit restores the original layout', read(), start);
  }
};
