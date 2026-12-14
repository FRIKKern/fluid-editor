// The text bar under an unsaved-draft notice (draft-keep.js). A visitor comes back to a page with unsaved changes and
// starts writing in a heading near the top before pressing Restore or Discard. The notice floats 8 px below the top bar
// at z-index 70, and at 1024 it lay over the bar's middle tools (z-index 11): a pointer could not press them
// (text-bar-slide-left failed at 1024 in chrome-check run 49209517536, after standin-edit-scout15 left a draft). With the
// notice up, each heading's bar is opened at 1024: a pointer presses every tool where it stands, and Restore and Discard
// where they stand. On main the middle tools are under the notice and the rows fail.
import { BASE } from '../../lib/base.mjs';

const page = 'text-bar-draft-notice';
const key = `fluid-editor:model:v2:${page}`;
const lay = (area) => ({ area, z: 1, justify: 'flex-start', align: 'flex-start' });
const BLOCKS = [['left', [2, 2, 4, 9], [2, 2, 4, 5]], ['middle', [2, 10, 4, 18], [6, 4, 8, 8]], ['right', [2, 19, 4, 26], [10, 7, 12, 10]]];
const SIZES = [[1024, 800]];
const model = (title) => ({ version: 1, title, header: null, sections: [{ id: 's', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 8, mobile: 14 },
  blocks: BLOCKS.map(([id, d, m]) => ({ id, type: 'text', html: '<h2>About us</h2>', layout: { desktop: lay(d), mobile: lay(m) } })) }] });

// The heading opened for writing, then what a pointer reaches where it stands: each bar tool, and the notice's buttons.
const OPEN = (id) => `(async () => { const sleep = (x) => new Promise((r) => setTimeout(r, x));
  const d = document.getElementById('site-frame').contentDocument;
  d.querySelector('.fe-block[data-block-id="${id}"]').scrollIntoView({ block: 'center' }); await sleep(250);
  fe.edit('s', '${id}'); await sleep(400);
  const bar = document.getElementById('text-bar'), notice = document.querySelector('.draft-bar');
  const box = (e) => { const q = e?.getBoundingClientRect(); return q ? [q.left, q.top, q.right, q.bottom].map(Math.round) : null; };
  const at = (b) => { const q = b.getBoundingClientRect(), x = q.left + q.width / 2, y = q.top + q.height / 2;
    return q.left >= 0 && q.right <= innerWidth && q.top >= 0 && q.bottom <= innerHeight && document.elementFromPoint(x, y)?.closest('button') === b; };
  const tools = [...bar.querySelectorAll(':scope > .tx-row > button[data-fmt]')].filter((b) => !b.disabled && !b.hasAttribute('data-unbuilt') && b.dataset.fmt !== 'more');
  return JSON.stringify({ shown: !bar.hidden, notice: box(notice), bar: box(bar), tools: tools.length,
    missed: tools.filter((b) => !at(b)).map((b) => b.dataset.fmt), buttons: [...(notice?.querySelectorAll('button') || [])].map((b) => [b.textContent, at(b)]) }); })()`;

export default async ({ S, evalJs, goto, waitFor, viewport, pause, add, capture }) => {
  for (const [w, h] of SIZES) {
    viewport(S, w, h);
    goto(S, `${BASE}/index.html?replay`); waitFor(S, 'window.fe'); await pause(300);
    evalJs(S, `(() => { localStorage.setItem(${JSON.stringify(key)}, ${JSON.stringify(JSON.stringify(model('Saved')))});
      localStorage.setItem(${JSON.stringify(`${key}:draft`)}, ${JSON.stringify(JSON.stringify({ model: model('Unsaved') }))}); return 1; })()`);
    goto(S, `${BASE}/index.html?replay&page=${page}`);
    waitFor(S, '!!window.fe && !!document.querySelector(".draft-bar button")'); await pause(400);
    evalJs(S, `(() => { fe.setBp('desktop'); return 1; })()`); await pause(400);
    for (const [id] of BLOCKS) {
      const r = evalJs(S, OPEN(id));
      capture?.(`${w}-${id}`);
      add(`text bar under a draft notice ${w}, ${id} heading: a pointer reaches every tool, and Restore and Discard`,
        r.shown && !!r.notice && r.tools >= 16 && !r.missed.length && r.buttons.length === 2 && r.buttons.every(([, ok]) => ok), JSON.stringify(r));
      evalJs(S, `(() => { fe.select(null); return 1; })()`); await pause(250);
    }
  }
  evalJs(S, `(() => { for (const k of [${JSON.stringify(key)}, ${JSON.stringify(`${key}:draft`)}, 'fluid-editor:view:v1:${page}']) localStorage.removeItem(k);
    sessionStorage.removeItem('fluid-editor:place:v1:${page}'); return 1; })()`);
  viewport(S, 1600, 1000);
};
