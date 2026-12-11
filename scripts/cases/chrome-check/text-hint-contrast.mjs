// An empty Text's 'Write here...' hint reads at 4.5:1 or more against its section's colour (ours, WCAG 1.4.3; the oracle's
// rgb(183, 183, 183) is about 2:1 on white, CAP-TEXTEMPTY.json): in each of the ten section themes, light, bright and dark,
// under the base colours, each of the 14 starter themes and each of the 8 palettes Site Styles gives, 1440 and 390 wide.
// Read in the editor as drawn: the hint's computed colour and the section's background. It follows a section that turns
// dark while it shows (Dark preview sets data-section-theme), without a redraw.
import { BASE } from '../../lib/base.mjs';
import { THEMES, PALETTES } from '../../../app/src/site-style-packs.js';
import { parseColor, ratio, over } from '../../../app/src/text-hint-color.js';

const KEYS = { light: ['white', 'white-bold', '', 'light-bold'], bright: ['bright', 'bright-inverse'], dark: ['dark', 'dark-bold', 'black', 'black-bold'] };
const SETS = [['base', null], ...THEMES.map((t) => [t.id, { theme: t.id }]), ...PALETTES.map((p) => [`palette ${p.id}`, { palette: p.id }])];

export default async ({ S, evalJs, goto, waitFor, viewport, pause, cleanStart, add }) => {
  const opaque = (c) => over(c, [255, 255, 255]);
  const ratioOf = (r) => { const h = parseColor(r.hint), b = parseColor(r.section); return h && b ? ratio(over(h, opaque(b)), opaque(b)) : 0; };
  const sections = Object.values(KEYS).flat().map((theme, n) => ({ id: `s${n}`, theme, height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 6, mobile: 6 },
    blocks: [{ id: `t${n}`, type: 'text', html: '<p></p>', layout: { desktop: { area: [2, 3, 4, 14], z: 1 }, mobile: { area: [2, 2, 4, 8], z: 1 } } }] }));
  const read = `(() => { const d = document.getElementById('site-frame').contentDocument, W = d.defaultView;
    return JSON.stringify([...d.querySelectorAll('main#page .page-section[data-section-id], main#page section.page-section')].map((s) => { const ce = s.querySelector('.sqs-html-content.is-text-empty'), p = ce?.firstElementChild, c = p && W.getComputedStyle(p, '::before');
      return { theme: s.getAttribute('data-section-theme') ?? '', hint: c?.content?.includes('Write here') ? c.color : null, section: W.getComputedStyle(s.querySelector(':scope > .section-background')).backgroundColor }; }).filter((r) => r.hint)); })()`;
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    viewport(S, w, h);
    cleanStart(S, BASE);
    goto(S, `${BASE}/index.html`);
    waitFor(S, '(() => !!window.fe)()', 20);
    const low = { light: [], bright: [], dark: [] }, seen = { light: 0, bright: 0, dark: 0 };
    for (const [name, siteStyles] of SETS) {
      evalJs(S, `(async () => { fe.setBp(${w < 768 ? "'mobile'" : "'desktop'"}); fe.load(${JSON.stringify({ version: 1, title: 'Hint', ...(siteStyles ? { siteStyles } : {}), sections })});
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); return 1; })()`);
      await pause(60);
      for (const r of evalJs(S, read)) {
        const kind = Object.keys(KEYS).find((k) => KEYS[k].includes(r.theme)), q = ratioOf(r);
        seen[kind]++;
        if (q < 4.5) low[kind].push(`${name} ${r.theme || 'light'} ${q.toFixed(2)} (${r.hint} on ${r.section})`);
      }
    }
    for (const kind of Object.keys(KEYS)) {
      const want = KEYS[kind].length * SETS.length;
      add(`text hint, ${w} wide: ${kind} section themes, under the base colours, 14 starter themes and 8 palettes, read 4.5:1 or more against the section (WCAG 1.4.3)`,
        seen[kind] === want && !low[kind].length, `${seen[kind]} of ${want} hints read; under 4.5: ${low[kind].slice(0, 6).join(' | ')}`);
    }
  }
  // Dark preview's way: a Lightest 1 section turned Darkest 1 by its attribute. The hint is painted again in a frame or two.
  evalJs(S, `(async () => { fe.setBp('desktop'); fe.load(${JSON.stringify({ version: 1, title: 'Hint', sections: sections.slice(0, 1) })}); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); return 1; })()`);
  await pause(60);
  const before = evalJs(S, read)[0];
  evalJs(S, `(() => { document.getElementById('site-frame').contentDocument.querySelector('main#page .page-section').setAttribute('data-section-theme', 'black'); return 1; })()`);
  await pause(150);
  const after = evalJs(S, read)[0];
  add('text hint: a section turned dark in place repaints its hint at 4.5:1 or more', !!before && !!after && after.section !== before.section && ratioOf(before) >= 4.5 && ratioOf(after) >= 4.5,
    JSON.stringify({ before, after, ratios: [before && ratioOf(before), after && ratioOf(after)] }));
};
