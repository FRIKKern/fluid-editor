// scripts/cases/chrome/scout6-contrast.mjs: scout 6 on main 9862696f, slices 1 and 10 (ours, WCAG 1.4.3). Read from the
// stylesheets: the "This section is empty" panel's three buttons (blank-hint.js) and the Mobile view note's button
// (phone-empty.js) read 4.5:1 or more, their words against their fill (was rgb(2, 122, 255), 4.01:1), and so do their
// focus rings against white; the Video Storage words read 4.5:1 or more on their #f2f2f2 (was #6f6f6f, 4.49:1).
// The browser half, as drawn: chrome-check phone-empty-narrow.mjs and scout6-names-targets.mjs.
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
  const css = read('editor-frame.css') + '\n' + read('editor-shell.css');
  const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ sel: m[1].trim(), body: m[2] }));
  // The last value a selector (exactly) sets for a property, as the cascade gives it here.
  const prop = (sel, name) => rules.filter((r) => r.sel.split(',').some((s) => s.trim() === sel))
    .map((r) => new RegExp(`(?:^|;|\\s)${name}\\s*:\\s*([^;]+)`).exec(r.body)?.[1]).filter(Boolean).at(-1);
  const pair = (what, fg, bg) => {
    const a = rgb(fg), b = rgb(bg);
    if (!a || !b) { errors.push(`scout 6 contrast: ${what}: colours not read (${fg} on ${bg})`); return; }
    const q = placeholderRatio(a, b);
    if (q < MIN) errors.push(`scout 6 contrast: ${what} is ${q}:1 (${a} on ${b}), under ${MIN}:1 (WCAG 1.4.3)`);
  };
  const ring = (sel) => /solid\s+(rgb\([^)]+\)|#[0-9a-f]{3,6})/i.exec(prop(sel, 'outline') || '')?.[1];
  pair('Add an Image / Pick a Layout words on their white', prop('.blank-hint-btn', 'color'), prop('.blank-hint-btn', 'background'));
  pair('Add Block words on its fill', prop('.blank-hint-btn[data-blank-hint="add-block"]', 'color'), prop('.blank-hint-btn[data-blank-hint="add-block"]', 'background'));
  pair('the panel buttons\' focus ring on white', ring('.blank-hint-btn:focus-visible'), '#fff');
  pair('the phone note\'s button words on its fill', prop('.fe-phone-empty-btn', 'color'), prop('.fe-phone-empty-btn', 'background'));
  pair('the phone note button\'s focus ring on white', ring('.fe-phone-empty-btn:focus-visible'), '#fff');
  pair('Video Storage words on their ground', prop('.bp-video-store', 'color'), prop('.bp-video-store', 'background'));
};
