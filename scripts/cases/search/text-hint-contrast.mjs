// An empty Text's 'Write here...' hint (text-hint-color.js; ours, WCAG 1.4.3 where the oracle draws rgb(183, 183, 183)):
// at least 4.5:1 against the section colour in every section theme of every starter theme and palette Site Styles gives,
// the ten themes' colours read from site.css as the page draws them, and weaker than the text it stands in for. Any text
// colour over any background still reaches 4.5:1, a text colour under 4.5:1 there included.
import { readFileSync } from 'node:fs';
import { hintColor, parseColor, ratio, HINT_MIN, ORACLE_HINT } from '../../../app/src/text-hint-color.js';
import { THEMES, PALETTES, VARS, BASE_VARS } from '../../../app/src/site-style-packs.js';
import { hslToRgb } from '../../../app/src/color-math.js';

export default ({ query }) => {
  const css = readFileSync(new URL('../../../app/src/site.css', import.meta.url), 'utf8');
  // Each section theme's ground and ink as palette roles: the plain .page-section rule is the theme a section without one has.
  const role = (body, name) => new RegExp(`${name}: hsla\\(var\\(--(\\w+)-hsl\\), 1\\)`).exec(body)?.[1];
  const themes = [...css.matchAll(/^\.page-section(?:\[data-section-theme="([\w-]+)"\])? \{([^}]*--section-bg[^}]*)\}/gm)]
    .map(([, key, body]) => [key || '(none)', role(body, '--section-bg'), role(body, '--section-ink')]);
  query(themes.length === 10 && themes.every(([, bg, ink]) => VARS.includes(bg) && VARS.includes(ink)), `text hint: site.css gives 10 section themes with a ground and an ink, got ${JSON.stringify(themes)}`);
  const sets = [['base', BASE_VARS], ...THEMES.map((t) => [t.id, t.vars]), ...PALETTES.map((p) => [`palette ${p.id}`, p.vars])];
  query(sets.length === 23, `text hint: 23 colour sets (the base, 14 starter themes, 8 palettes), got ${sets.length}`);
  const fails = [], same = [];
  let low = Infinity;
  for (const [name, vars] of sets) for (const [key, bg, ink] of themes) {
    const b = hslToRgb(vars[VARS.indexOf(bg)]), i = hslToRgb(vars[VARS.indexOf(ink)]), h = parseColor(hintColor(i, b)), r = ratio(h, b);
    low = Math.min(low, r);
    if (r < HINT_MIN) fails.push(`${name} ${key} ${r.toFixed(2)}`);
    if (ratio(i, b) >= HINT_MIN && ratio(h, b) >= ratio(i, b)) same.push(`${name} ${key}`);
  }
  query(!fails.length, `text hint: every section theme of every colour set at ${HINT_MIN}:1 or more (lowest ${low.toFixed(2)}); under: ${fails.join(', ')}`);
  query(!same.length, `text hint: weaker than its section's text wherever that text reads at ${HINT_MIN}:1; not weaker: ${same.join(', ')}`);
  query(ratio(parseColor(ORACLE_HINT), [255, 255, 255]) < HINT_MIN, 'text hint: the oracle\'s grey is under 4.5:1 on white, the reason ours differs');
  // Black on white: the text at 60%, rgb(102, 102, 102), 5.74:1. White on black: rgb(153, 153, 153), 7.37:1.
  query(hintColor('rgb(0, 0, 0)', 'rgb(255, 255, 255)') === 'rgb(102, 102, 102)', `text hint: black text on white gives rgb(102, 102, 102), got ${hintColor('rgb(0, 0, 0)', 'rgb(255, 255, 255)')}`);
  query(hintColor('rgb(255, 255, 255)', 'rgb(0, 0, 0)') === 'rgb(153, 153, 153)', `text hint: white text on black gives rgb(153, 153, 153), got ${hintColor('rgb(255, 255, 255)', 'rgb(0, 0, 0)')}`);
  // Any text over any ground: a grid of greys and colours, a text colour the same as its ground and a see-through one.
  const steps = [0, 51, 102, 119, 128, 153, 187, 204, 255], all = [];
  for (const r of steps) for (const g of steps) for (const b of steps) all.push([r, g, b]);
  const sweep = all.filter((_, n) => n % 7 === 0);
  const bad = [];
  for (const b of sweep) for (const i of sweep) { const r = ratio(parseColor(hintColor(i, b)), b); if (r < HINT_MIN) bad.push(`${i} on ${b}: ${r.toFixed(2)}`); }
  query(!bad.length, `text hint: any text over any ground reaches ${HINT_MIN}:1 (${sweep.length ** 2} pairs); under: ${bad.slice(0, 5).join(' | ')}`);
  query(ratio(parseColor(hintColor('rgba(0, 0, 0, 0.2)', 'rgb(255, 255, 255)')), [255, 255, 255]) >= HINT_MIN, 'text hint: a see-through text colour is taken over its ground first');
  query(parseColor('color(srgb 1 0.5 0 / 50%)')?.join() === '255,127.5,0,0.5' && parseColor('rgba(1, 2, 3, 0.25)')?.join() === '1,2,3,0.25', 'text hint: reads rgb(), rgba() and color(srgb) as the browser gives them');
};
