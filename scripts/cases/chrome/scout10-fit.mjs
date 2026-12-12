// scripts/cases/chrome/scout10-fit.mjs: scout 10 on main 5ed44bc3, slices 1, 2, 3, 6 and 13 of its list (ours), read from
// editor-shell.css. The Block Editor stops 8 px above the stage's foot and gives up its 500 px height where 500 does not
// fit; under 600 px it is 320 wide (a Code panel's 575 gives way), and Code's Mode takes its row so Display Source Code is
// whole. The width chip inside the canvas hides while a Block Editor is open. The Pages menu is
// at most 360 px and the window less 16 px wide, its names wrapping; Made here and Edited read 4.5:1 or more on a focused
// or hovered row's ground and on white. The browser half, as drawn: chrome-check fit-scout7.mjs and section-chrome-phone.mjs.
import { readFileSync } from 'node:fs';
import { placeholderRatio } from '../../lib/placeholder-contrast.mjs';

const css = readFileSync(new URL('../../../app/src/editor-shell.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ sel: m[1].trim(), body: m[2] }));
// The last value a selector (exactly) sets for a property, as the cascade gives it here.
const prop = (sel, name) => rules.filter((r) => r.sel.split(',').some((s) => s.trim() === sel))
  .map((r) => new RegExp(`(?:^|;|\\s)${name}\\s*:\\s*([^;]+)`).exec(r.body)?.[1]?.trim()).filter(Boolean).at(-1);
const rgb = (v) => {
  const s = String(v || '').trim();
  let m = /^#([0-9a-f]{3})$/i.exec(s);
  if (m) return `rgb(${[...m[1]].map((c) => parseInt(c + c, 16)).join(', ')})`;
  m = /^#([0-9a-f]{6})$/i.exec(s);
  if (m) return `rgb(${[0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16)).join(', ')})`;
  return null;
};

export default ({ errors }) => {
  const bad = (what, got) => errors.push(`scout 10 fit: ${what} (got ${JSON.stringify(got)})`);
  // Slice 1: the Block Editor in a short window.
  if (prop('.block-panel', 'bottom') !== '8px') bad('.block-panel has no bottom: 8px, so a short window cuts its foot off', prop('.block-panel', 'bottom'));
  const minH = parseFloat(prop('.block-panel', 'min-height'));
  if (!(minH < 500)) bad('.block-panel keeps min-height 500px, so it never fits a short window', prop('.block-panel', 'min-height'));
  if (prop('.block-panel', 'max-height') !== '500px') bad('.block-panel is no longer 500 tall at most', prop('.block-panel', 'max-height'));
  // Slice 2: 320 wide under 600 px, as it is placed, Code's top row wrapping there.
  if (!/@media \(max-width: 599\.98px\) \{ \.block-panel \{ max-width: 320px; \} \}/.test(css)) bad('under 600 px .block-panel is not held to 320 wide, so a Code panel runs past the window', null);
  if (!/@media \(max-width: 599\.98px\) \{\s*\.bp-code-top \{ flex-wrap: wrap; \}\s*\.bp-code-top \.bp-code-mode \{ flex: 1 1 100%; \}/.test(css)) bad('under 600 px .bp-code-top does not wrap with Mode across the row', null);
  // Slice 3: the width chip inside the canvas, while a Block Editor is open.
  if (prop('body:has(#block-panel:not([hidden])) .phone-width.is-inside', 'visibility') !== 'hidden') bad('the width chip inside the canvas still shows over an open Block Editor', null);
  // Slice 6: the Pages menu's width and its names.
  const mw = prop('.page-list', 'max-width');
  if (!/360px/.test(mw || '') || !/calc\(100vw - 16px\)/.test(mw || '')) bad('.page-list max-width is not min(360px, window less 16 px)', mw);
  if (prop('.page-list', 'white-space') !== 'normal') bad('.page-list keeps the bar\'s nowrap, so a long name never wraps', prop('.page-list', 'white-space'));
  if (prop('.page-list', 'width') !== 'max-content') bad('.page-list takes its width from the bar\'s narrow middle, so a long name gets 2 px', prop('.page-list', 'width'));
  if (prop('.pl-page', 'flex-wrap') !== 'wrap') bad('.pl-page does not let a long name take its own line', prop('.pl-page', 'flex-wrap'));
  if (prop('.pl-title', 'overflow-wrap') !== 'anywhere') bad('.pl-title does not wrap a long word', prop('.pl-title', 'overflow-wrap'));
  // Slice 13: Made here and Edited on a focused or hovered row, and on white.
  const fg = rgb(prop('.pl-edited', 'color'));
  for (const [where, bg] of [['a focused or hovered row', prop('.pl-page:focus', 'background')], ['white', '#fff']]) {
    const b = rgb(bg);
    if (!fg || !b) { bad(`Made here on ${where}: colours not read`, [prop('.pl-edited', 'color'), bg]); continue; }
    const q = placeholderRatio(fg, b);
    if (q < 4.5) bad(`Made here and Edited on ${where} are ${q}:1 (${fg} on ${b}), under 4.5:1 (WCAG 1.4.3)`, q);
  }
};
