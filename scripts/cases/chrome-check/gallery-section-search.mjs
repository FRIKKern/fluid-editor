// U10, Add a Section's search (ours; addsec-search.js ALSO_WORDS): "gallery" finds the Images layouts of several pictures,
// Three in a row and Two by two, as Fluid has no Gallery block (T8, docs/decisions/0005). It said No sections match while
// "images" found three (scout shot 16). A word no template holds still says No sections match, with Clear; ArrowDown from
// the box reaches the first found tile and Enter adds it.
import { BASE } from '../../lib/base.mjs';

export default async ({ S, evalJs, goto, waitFor, viewport, pause, browser, cleanStart, add, capture = () => {} }) => {
  viewport(S, 1440, 900);
  cleanStart(S, BASE);
  goto(S, `${BASE}/index.html?replay`);
  waitFor(S, '() => !!window.fe && !!document.querySelector("#site-frame")?.contentDocument?.querySelector(".fe-block")');
  if (evalJs(S, '!!document.querySelector(".draft-bar")')) browser(S, 'click', '.draft-bar button:last-of-type');
  // The first section's Add Section below, as a hover shows it.
  const opened = evalJs(S, `(async () => { const sleep = (x) => new Promise((res) => setTimeout(res, x));
    const f = document.getElementById('site-frame'), sec = f.contentDocument.querySelectorAll('section.page-section')[0]; f.contentWindow.scrollTo(0, 0); await sleep(200);
    const q = sec.getBoundingClientRect(); sec.dispatchEvent(new f.contentWindow.PointerEvent('pointermove', { bubbles: true, clientX: q.left + 300, clientY: q.bottom - 40 })); await sleep(200);
    ([...document.querySelectorAll('#section-chrome [data-sc="add-section-below"]')].find((b) => b.getBoundingClientRect().width > 0) || document.querySelector('#section-chrome [data-sc="add-section-below"]'))?.click(); await sleep(300);
    return !document.getElementById('add-section-panel').hidden && !!document.querySelector('#add-section-panel [data-as-search]'); })()`);
  const read = () => evalJs(S, `(() => { const P = document.getElementById('add-section-panel');
    return JSON.stringify({ keys: [...P.querySelectorAll('.as-hits [data-as-template]')].map((t) => t.dataset.asTemplate),
      cats: [...P.querySelectorAll('.as-hits-cat')].map((h) => h.textContent), status: P.querySelector('.as-hits [role=status]')?.textContent || null,
      clear: !!P.querySelector('.as-hits [data-as-clear]'), focus: document.activeElement?.dataset.asTemplate || (document.activeElement?.matches('[data-as-search]') ? 'box' : null) }); })()`);
  const search = async (words, shot) => { browser(S, 'fill', '#add-section-panel [data-as-search]', words); await pause(400); if (shot) capture(shot); return read(); };

  const gallery = await search('gallery', 'gallery-search');
  add('section search: "gallery" finds Images: Three in a row and Two by two, under Images',
    opened && gallery.keys.join() === 'images-three,images-grid' && gallery.cats.join() === 'Images' && gallery.status === '2 sections match',
    JSON.stringify({ opened, gallery }));
  const photos = await search('Photos');
  const images = await search('images');
  add('section search: "Photos" finds the same two, and "images" still the three Images layouts',
    photos.keys.join() === 'images-three,images-grid' && images.keys.join() === 'images-three,images-wide-caption,images-grid',
    JSON.stringify({ photos, images }));
  const none = await search('zzqx', 'no-match-search');
  add('section search: a word no template holds says No sections match, with Clear', none.keys.length === 0 && none.status === 'No sections match' && none.clear,
    JSON.stringify(none));

  // The keyboard: ArrowDown from the box to the first found tile, Enter adds that layout as one undo step.
  await search('gallery');
  const before = evalJs(S, 'JSON.stringify({ n: fe.model.sections.length, undo: fe.undoDepth })');
  browser(S, 'press', 'ArrowDown');
  await pause(200);
  const onTile = read().focus;
  browser(S, 'press', 'Enter');
  await pause(500);
  const after = evalJs(S, `JSON.stringify({ n: fe.model.sections.length, undo: fe.undoDepth, closed: document.getElementById('add-section-panel').hidden,
    images: fe.model.sections[1]?.blocks.filter((b) => b.type === 'image').length })`);
  add('section search: ArrowDown from "gallery" reaches Three in a row, and Enter adds it with its three pictures, one undo step',
    onTile === 'images-three' && after.n === before.n + 1 && after.undo === before.undo + 1 && after.closed && after.images === 3,
    JSON.stringify({ onTile, before, after }));
};
