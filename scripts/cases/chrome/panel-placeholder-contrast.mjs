// scripts/cases/chrome/panel-placeholder-contrast.mjs: placeholders in the editor's own panels read at 4.5:1 or more (scout 5,
// slice 6; ours, WCAG 1.4.3). Read from the stylesheets app/index.html links: a default ::placeholder rule exists (so no
// field falls back to the browser's grey, #757575, 4.12:1 on #f2f2f2), and every placeholder colour, each ::placeholder
// rule and each attr(data-placeholder) hint, reads 4.5:1 or more on white and on the darkest ground a field with a
// placeholder draws (FIELDS, read from the same CSS). The browser half, as drawn: chrome-check panels-scout5.mjs.
import { readFileSync } from 'node:fs';
import { placeholderRatio, PLACEHOLDER_MIN } from '../../lib/placeholder-contrast.mjs';

const APP = new URL('../../../app/', import.meta.url);
// Fields with a placeholder that paint their own ground (or the box they sit in): the Code panel, the link row, the file
// upload box, Notes, Search styles, the Site Styles row and font-pack searches, the block panel's Text and Description, a
// dialog's field, Add Section's search, Find an action, Keyboard shortcuts.
const FIELDS = ['.bp-code', '.lk-row', '.bp-fu-box', '.bp-sp-lf.is-notes .bp-sp-lfbox', '.ss-find-q', '.ss-rf-q', '.ss-pf-q', '.bp-text', '.bp-desc',
  '.dl-field input', '.as-find', '.af-input', '.ks-search'];

const rgb = (v) => {
  const s = v.trim();
  let m = /^#([0-9a-f]{3})$/i.exec(s);
  if (m) return `rgb(${[...m[1]].map((c) => parseInt(c + c, 16)).join(', ')})`;
  m = /^#([0-9a-f]{6})$/i.exec(s);
  if (m) return `rgb(${[0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16)).join(', ')})`;
  return /^rgba?\(/.test(s) ? s : s === 'white' ? 'rgb(255, 255, 255)' : null;
};

export default ({ errors }) => {
  const html = readFileSync(new URL('index.html', APP), 'utf8');
  const files = [...html.matchAll(/<link rel="stylesheet" href="(src\/[^"]+\.css)">/g)].map((m) => m[1]);
  const css = files.map((f) => readFileSync(new URL(f, APP), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')).join('\n');
  const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ sel: m[1].trim(), body: m[2] }));
  const vars = Object.fromEntries([...(rules.find((r) => r.sel === ':root')?.body ?? '').matchAll(/(--[\w-]+)\s*:\s*([^;]+)/g)].map((m) => [m[1], m[2].trim()]));
  const colour = (v) => rgb(v.replace(/var\((--[\w-]+)\)/g, (_, k) => vars[k] ?? ''));
  const prop = (body, name) => new RegExp(`(?:^|;|\\s)${name}\\s*:\\s*([^;]+)`).exec(body)?.[1];

  if (files.length < 10) errors.push(`panel placeholders: app/index.html links ${files.length} stylesheets, expected the shell's 10 or more`);
  if (!rules.some((r) => r.sel.split(',').some((s) => s.trim() === '::placeholder') && prop(r.body, 'color')))
    errors.push('panel placeholders: no default ::placeholder colour in the shell, so plain fields keep the browser grey (#757575, 4.12:1 on #f2f2f2)');

  const grounds = FIELDS.map((f) => {
    const bg = rules.filter((r) => r.sel.split(',').some((s) => s.trim() === f)).map((r) => prop(r.body, 'background(?:-color)?')).filter(Boolean).at(-1);
    return { f, bg: bg && colour(bg.split(' ')[0]) };
  });
  for (const g of grounds) if (!g.bg) errors.push(`panel placeholders: no background read for ${g.f}`);
  const darkest = grounds.filter((g) => g.bg).sort((a, b) => placeholderRatio('rgb(0, 0, 0)', a.bg) - placeholderRatio('rgb(0, 0, 0)', b.bg))[0];
  if (!darkest || placeholderRatio('rgb(0, 0, 0)', darkest.bg) > placeholderRatio('rgb(0, 0, 0)', 'rgb(242, 242, 242)') + 0.01)
    errors.push(`panel placeholders: the darkest field ground read is ${JSON.stringify(darkest)}, expected #f2f2f2 or darker`);

  const hints = rules.filter((r) => /::placeholder|::-webkit-input-placeholder/.test(r.sel) || /content:\s*attr\(data-placeholder\)/.test(r.body))
    .map((r) => ({ sel: r.sel, c: prop(r.body, 'color') })).filter((r) => r.c);
  if (hints.length < 10) errors.push(`panel placeholders: ${hints.length} placeholder colours read, expected 10 or more`);
  for (const h of hints) {
    const c = colour(h.c);
    if (!c) { errors.push(`panel placeholders: ${h.sel} colour ${h.c} not read`); continue; }
    for (const g of ['rgb(255, 255, 255)', darkest?.bg].filter(Boolean)) {
      const q = placeholderRatio(c, g);
      if (q < PLACEHOLDER_MIN) errors.push(`panel placeholders: ${h.sel} ${h.c} is ${q}:1 on ${g}, under ${PLACEHOLDER_MIN}:1 (WCAG 1.4.3)`);
    }
  }
};
