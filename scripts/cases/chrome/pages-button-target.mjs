// scripts/cases/chrome/pages-button-target.mjs: scout 6 on main 9862696f, slice 6 (ours, WCAG 2.5.8). The Pages button (the
// page name, .page-name) is 24 px tall or more, as read from its rule: its 16 px line, padding and borders; at 390 it is the
// only way to Pages. Its margins take the extra back, so the name and the state under it stay where the oracle's are.
// The browser half, its box and what a press at its top and bottom edge reaches: chrome-check scout6-names-targets.mjs.
import { readFileSync } from 'node:fs';

export default ({ errors }) => {
  const css = readFileSync(new URL('../../../app/src/editor-shell.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const body = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter((m) => m[1].trim() === '.page-name' && /font\s*:/.test(m[2])).map((m) => m[2]).at(-1);
  if (!body) { errors.push('Pages button: no .page-name rule with its font read in editor-shell.css'); return; }
  const get = (name) => new RegExp(`(?:^|;|\\s)${name}\\s*:\\s*([^;]+)`).exec(body)?.[1]?.trim();
  const px = (v) => (v ? v.split(/\s+/).map((x) => parseFloat(x) || 0) : [0]);
  const vertical = (v) => { const p = px(v); return [p[0], p[2] ?? p[0]]; }; // top, bottom of a 1 to 4 value shorthand
  const line = parseFloat(/\/(\d+(?:\.\d+)?)px/.exec(get('font') || '')?.[1] || '0');
  const [pt, pb] = vertical(get('padding'));
  const bw = get('border-width') ? vertical(get('border-width')) : /^0\b|none/.test(get('border') || '0') ? [0, 0] : vertical(/(\d+(?:\.\d+)?)px/.exec(get('border'))?.[0]);
  const [mt, mb] = vertical(get('margin'));
  const tall = line + pt + pb + bw[0] + bw[1];
  if (tall < 24) errors.push(`Pages button: ${tall} px tall (${line} line, ${pt}+${pb} padding, ${bw.join('+')} border), under 24 (WCAG 2.5.8)`);
  if (mt !== -(pt + bw[0]) || mb !== -(pb + bw[1])) errors.push(`Pages button: margins ${mt} and ${mb} do not take back the ${pt + bw[0]} and ${pb + bw[1]} px added, so the name moves`);
};
