// scripts/cases/chrome/scout11-contrast.mjs: scout 11 on main 58ce356a, PR A (ours, WCAG 1.4.3). Read from the stylesheets:
// the section's Add Section words on their fill (was rgb(2, 122, 255), 4.01:1; now the empty-section buttons' blue); the
// Block Editor's X and Y, in Transforms and in Anchor's Position popup, on their #f2f2f2 fields (was rgb(148, 148, 148),
// 2.71:1); Edit Section's anchor "#" on its box and Start from's hints on a hovered row's #f2f2f2 (were #6f6f6f, 4.49:1);
// the open Site Styles card's name on its #cfcfcf (was #666, 3.69:1). The browser half, as drawn: chrome-check
// scout11-contrast-targets.mjs.
import { readFileSync } from 'node:fs';
import { placeholderRatio } from '../../lib/placeholder-contrast.mjs';

const MIN = 4.5;
const read = (f) => readFileSync(new URL(`../../../app/src/${f}`, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const rgb = (v) => {
  const s = String(v || '').trim();
  let m = /^#([0-9a-f]{3})$/i.exec(s);
  if (m) return `rgb(${[...m[1]].map((c) => parseInt(c + c, 16)).join(', ')})`;
  m = /^#([0-9a-f]{6})$/i.exec(s);
  if (m) return `rgb(${[0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16)).join(', ')})`;
  return /^rgba?\(/.test(s) ? s : null;
};

export default ({ errors }) => {
  const css = read('editor-shell.css') + '\n' + read('page-settings.css');
  const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ sel: m[1].trim(), body: m[2] }));
  // The last value a selector (exactly) sets for a property, as the cascade gives it here.
  const prop = (sel, name) => rules.filter((r) => r.sel.split(',').some((s) => s.trim() === sel))
    .map((r) => new RegExp(`(?:^|;|\\s)${name}\\s*:\\s*([^;]+)`).exec(r.body)?.[1]).filter(Boolean).at(-1);
  const pair = (what, fg, bg) => {
    const a = rgb(fg), b = rgb(bg);
    if (!a || !b) { errors.push(`scout 11 contrast: ${what}: colours not read (${fg} on ${bg})`); return; }
    const q = placeholderRatio(a, b);
    if (q < MIN) errors.push(`scout 11 contrast: ${what} is ${q}:1 (${a} on ${b}), under ${MIN}:1 (WCAG 1.4.3)`);
  };
  pair('the section\'s Add Section words on their fill', prop('.sc-add-section', 'color'), prop('.sc-add-section', 'background'));
  pair('the Block Editor\'s X and Y on their field', prop('.an-axis', 'color'), prop('.sc-box', 'background'));
  pair('X and Y in Anchor\'s Position popup on their field', prop('.an-anchor-box .an-axis', 'color'), prop('.sc-box', 'background'));
  pair('Edit Section\'s anchor "#" on its box', prop('.sp-anchor span', 'color'), prop('.sp-anchor', 'background'));
  pair('Start from\'s hints on a hovered row', prop('.pl-hint', 'color'), '#f2f2f2');
  pair('the open Site Styles card\'s name on its fill', prop('.ss-card[aria-expanded="true"] .ss-name', 'color'), prop('.ss-card[aria-expanded="true"]', 'background'));
};
