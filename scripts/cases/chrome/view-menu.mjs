// scripts/cases/chrome/view-menu.mjs: the View menu (view-menu.js). Our six switches (Autosave, Show Hidden Blocks,
// Animations, Changes, Reading order, Notes) sit in its popover, not in the bar, so none of them crosses the page name;
// the oracle's controls (parity/findings/TOPBAR.json) stay where they were. Its name, its place and its arrow keys, and
// the room the bar leaves the page name, or when it stacks (bar-fit.js).
// The boxes at each width, in a browser: scripts/cases/chrome-check/topbar-fit.mjs.
import { readFileSync } from 'node:fs';
import { viewName, popPlace, stepTo, VIEW_LISTS } from '../../../app/src/view-menu.js';
import { nameRoom, MIN_ROOM } from '../../../app/src/bar-fit.js';

const OURS = ['autosave', 'hidden-toggle', 'anim-marks-toggle', 'changes-toggle', 'reading-toggle', 'notes-toggle'];
const ORACLE = ['save', 'exit', 'undo', 'redo', 'bp-desktop', 'bp-mobile', 'site-styles-toggle', 'preview'];

export default ({ errors }) => {
  const html = readFileSync(new URL('../../../app/index.html', import.meta.url), 'utf8');
  const bar = html.slice(html.indexOf('<header class="bar" id="top-bar">'), html.indexOf('</header>'));
  const part = (from, to) => bar.slice(bar.indexOf(from), to ? bar.indexOf(to) : undefined);
  const pop = part('<div class="view-pop" id="view-pop"', '<div class="bar-center">');
  const left = part('<div class="bar-left">', '<div class="bar-center">');
  const outsidePop = left.replace(pop, '');
  if (!bar.includes('<div class="bar-view" data-dev>')) errors.push('view menu: want a data-dev .bar-view in the top bar, so the inventory skips it');
  if (!/<button id="view-toggle"[^>]* aria-expanded="false" aria-controls="view-pop"[^>]* data-dev>/.test(bar)) errors.push('view menu: want #view-toggle to disclose #view-pop (aria-expanded, aria-controls) and be data-dev');
  if (!/<div class="view-pop" id="view-pop" role="group" aria-label="View options" hidden>/.test(bar)) errors.push('view menu: want #view-pop a named group, hidden at first');
  for (const id of OURS) {
    if (!pop.includes(`id="${id}"`)) errors.push(`view menu: want #${id} in the View popover`);
    if (outsidePop.includes(`id="${id}"`)) errors.push(`view menu: #${id} is still in the bar outside the View popover, where it crosses the page name`);
  }
  // The oracle's controls stay in the bar, in the oracle's order, none of them in the popover.
  const at = ORACLE.map((id) => bar.indexOf(`id="${id}"`));
  if (at.some((i) => i < 0) || at.some((i, k) => k && i < at[k - 1])) errors.push(`view menu: want ${ORACLE.join(', ')} in the bar in that order, got places ${at.join(', ')}`);
  for (const id of ORACLE) if (pop.includes(`id="${id}"`)) errors.push(`view menu: the oracle's #${id} is in the View popover`);
  if (left.indexOf('id="redo"') > left.indexOf('id="view-toggle"')) errors.push('view menu: want View after Redo, so Save, Exit, Undo and Redo keep their places');
  if (!/<span class="tb-view-label">Show hidden blocks<\/span>/.test(pop)) errors.push('view menu: want Show Hidden Blocks to show its words in the menu');

  const names = [
    [[], false, 'View options'],
    [['Show Hidden Blocks'], false, 'View options, Show Hidden Blocks on'],
    [['Changes', 'Reading order'], false, 'View options, Changes, Reading order on'],
    [[], true, 'View options, Autosave failed'],
    [['Animations'], true, 'View options, Autosave failed; Animations on'],
  ];
  for (const [on, failed, want] of names) if (viewName(on, failed) !== want) errors.push(`view menu name ${JSON.stringify([on, failed])}: want "${want}", got "${viewName(on, failed)}"`);

  const r = { left: 238, bottom: 42 };
  const place = (args, want) => { const got = popPlace(...args); if (JSON.stringify(got) !== JSON.stringify(want)) errors.push(`view menu place ${JSON.stringify(args)}: want ${JSON.stringify(want)}, got ${JSON.stringify(got)}`); };
  place([r, 232, 1280], { left: 238, top: 48 });
  place([r, 232, 375], { left: 135, top: 48 }); // kept 8px from the right edge of a phone
  place([{ left: 2, bottom: 42 }, 232, 375], { left: 8, top: 48 });
  place([r, 232, 375, 141], { left: 135, top: 145 }); // a stacked bar: under the whole bar, never over the page name
  place([r, 400, 375], { left: 8, top: 48 }); // wider than the window: from its left gap

  const steps = [['ArrowDown', -1, 6, 0], ['ArrowDown', 0, 6, 1], ['ArrowDown', 5, 6, 0], ['ArrowUp', 0, 6, 5], ['ArrowUp', -1, 6, 5], ['Home', 3, 6, 0], ['End', 1, 6, 5], ['Enter', 2, 6, null], [' ', 2, 6, null], ['ArrowDown', -1, 0, null]];
  for (const [key, from, n, want] of steps) if (stepTo(key, from, n) !== want) errors.push(`view menu ${key} from ${from} of ${n}: want ${want}, got ${stepTo(key, from, n)}`);

  // The name's room: twice what the wider side leaves (the right one with the Pages chevron), less a 12px gap each side.
  const rooms = [
    [{ width: 1600, left: 304, right: 248 }, { stacked: false, room: 968 }], // the oracle's window, View after Redo
    [{ width: 1024, left: 304, right: 248 }, { stacked: false, room: 392 }],
    [{ width: 1000, left: 100, right: 300 }, { stacked: false, room: 328 }], // the right side the wider, with its chevron
    [{ width: 792, left: 304, right: 248 }, { stacked: false, room: MIN_ROOM }],
    [{ width: 791, left: 304, right: 248 }, { stacked: true, room: null }],
    [{ width: 688, left: 288, right: 158 }, { stacked: true, room: null }], // Site Styles open in a 1024 window
    [{ width: 375, left: 304, right: 226 }, { stacked: true, room: null }],
  ];
  for (const [args, want] of rooms) if (JSON.stringify(nameRoom(args)) !== JSON.stringify(want)) errors.push(`bar fit ${JSON.stringify(args)}: want ${JSON.stringify(want)}, got ${JSON.stringify(nameRoom(args))}`);

  for (const sel of ['.as-list', '.hl-pop', '#notes-list']) if (!VIEW_LISTS.split(', ').includes(sel)) errors.push(`view menu: want ${sel} counted as inside it, as the list an item opens`);
};
