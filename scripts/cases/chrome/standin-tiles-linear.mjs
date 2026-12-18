// scripts/cases/chrome/standin-tiles-linear.mjs: a Menu tile (standin-tiles.js) gives many menus of one name their ids in
// linear time. A name seen before took -2, -3 by trying every number from 2 again, so time grew with the square of the
// menus: 8,000 menus named Lunch took about 3 s to draw and 16,000 about 13 s. Each name now keeps its next number; the
// ids, and the whole tile, read as before.
import { tileHtml } from '../../../app/src/standin-tiles.js';

const CAP = 1000;
const menu = (mnText, id = 'm1') => ({ type: 'shape', label: 'Menu', id, sp: { mnText } });
// The ids of the menus' names, after the tile's own block id.
const ids = (html) => [...html.matchAll(/<label class="menu-select-labels[^"]*" id="([^"]*)"/g)].map((m) => m[1]);
const named = (titles) => titles.map((t) => `${t}\n=\n`).join('\n');

export default ({ errors }) => {
  const say = (what) => errors.push(`standin tiles linear: ${what}`);
  const same = (what, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) say(`${what}: got ${JSON.stringify(got)?.slice(0, 300)}, want ${JSON.stringify(want)?.slice(0, 300)}`); };
  const fast = (what, run) => {
    const t = performance.now(), got = run(), ms = performance.now() - t;
    if (ms > CAP) say(`${what} took ${Math.round(ms)} ms`);
    return got;
  };

  // Many menus of one name: block-<block>-lunch, then -lunch-2 up to -lunch-20000, in one pass.
  const N = 20000;
  const one = fast(`${N} menus named Lunch`, () => tileHtml(menu(named(Array(N).fill('Lunch'))), 0, true));
  const got = ids(one);
  same('how many ids', got.length, N);
  same('the first ids', got.slice(0, 4), ['block-m1-lunch', 'block-m1-lunch-2', 'block-m1-lunch-3', 'block-m1-lunch-4']);
  same('the last id', got.at(-1), `block-m1-lunch-${N}`);
  same('every id once', new Set(got).size, N);
  same('the hidden menus', one.split(' hidden>').length - 1, N - 1);

  // Two names taking turns, and a name whose slug is another's numbered id: each still counts on from where it was.
  const mixed = [];
  for (let i = 0; i < N / 2; i++) mixed.push('Lunch', 'Dinner');
  const two = ids(fast(`${N} menus, two names taking turns`, () => tileHtml(menu(named(['Lunch 3', ...mixed])), 0, true)));
  same('two names, the first ids', two.slice(0, 6), ['block-m1-lunch-3', 'block-m1-lunch', 'block-m1-dinner', 'block-m1-lunch-2', 'block-m1-dinner-2', 'block-m1-lunch-4']);
  same('two names, the last ids', two.slice(-2), [`block-m1-lunch-${N / 2 + 1}`, `block-m1-dinner-${N / 2}`]);
  same('two names, every id once', new Set(two).size, N + 1);

  // Names with no letters or digits take their place on the page: -1, -2, then the next number free.
  const bare = ids(fast(`${N} menus named !`, () => tileHtml(menu(named(['2', ...Array(N).fill('!')])), 0, true)));
  same('bare names, the first ids', bare.slice(0, 5), ['block-m1-2', 'block-m1-2-2', 'block-m1-3', 'block-m1-4', 'block-m1-5']);
  same('bare names, the last id', bare.at(-1), `block-m1-${N + 1}`);

  // Short menus: the ids as the old loop gave them.
  same('names and their numbers', ids(tileHtml(menu(named(['Lunch', 'lunch!', 'Lunch 2', 'LUNCH', '!', 'lunch-2', 'Lunch']), 'm1'), 0, true)), [
    'block-m1-lunch', 'block-m1-lunch-2', 'block-m1-lunch-2-2', 'block-m1-lunch-3', 'block-m1-5', 'block-m1-lunch-2-3', 'block-m1-lunch-4',
  ]);
  same('a block id with a quote', ids(tileHtml(menu(named(['A', 'a']), 'x"y'), 0, true)), ['block-x&quot;y-a', 'block-x&quot;y-a-2']);
  same('one menu has no name', ids(tileHtml(menu(named(['Lunch'])), 0, true)), []);
  same('the default menu', ids(tileHtml({ type: 'shape', label: 'Menu', id: 'm1', sp: {} }, 0, true)), ['block-m1-meals', 'block-m1-drinks']);
  same('a short tile, whole', tileHtml(menu('Lunch\n=\nA\n$5\n\nLunch\n=\nB\n+ $2 more'), 0, false),
    '<div class="sqs-block fe-drawn-tile sqs-block-menu menu-block-tile" data-block-type="1337" id="block-m1"><div class="sqs-block-content">'
    + '<div class="menu-block menu-layout-columns"><div class="menu-selects"><label class="menu-select-labels is-on" id="block-m1-lunch">Lunch</label> '
    + '<label class="menu-select-labels" id="block-m1-lunch-2">Lunch</label></div><div class="menus"><div class="menu" id="menu-m1-1"><div class="menu-section">'
    + '<div class="menu-items"><div class="menu-item"><div class="menu-item-title">A</div><div class="menu-item-price-bottom"><span class="currency-sign">$</span>5</div>'
    + '</div></div></div></div><div class="menu" id="menu-m1-2" hidden><div class="menu-section"><div class="menu-items"><div class="menu-item">'
    + '<div class="menu-item-title">B</div><div class="menu-item-option">+ <span class="currency-sign">$</span>2 more</div></div></div></div></div></div></div></div></div>');
};
