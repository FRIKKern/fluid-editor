// scripts/cases/chrome/y5-no-layout-script.mjs: Y5, the published page has no layout JavaScript (QUALITY.md, M6), the
// static half (the browser half is scripts/y5-noscript-boxes.mjs). In Export HTML of the demo and of a page with an
// overlapped, a phone-only-moved and a stretched block, every block's grid-area is in the <style>, in the mobile-first
// rule and in the min-width: 768px rule, at the model's area; and no inline script sets the grid's rows, or a grid
// area, top, left, width or height on a .fe-block or its grid (a scan of each script's text, named by its first words).
import { exportHtml } from '../../../app/src/render.js';
import { demoModel } from '../../../app/src/demo.js';

const esc = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Each block of each exported section whose grid-area rule is missing or not the model's, as 'id mobile' or 'id desktop'.
export function missingAreas(model, html) {
  const out = [];
  for (const s of model.sections || []) {
    if (s.hidden || !html.includes(`data-section-id="${s.id}"`)) continue;
    for (const b of s.blocks || []) {
      const rule = new RegExp(`(@media \\(min-width: 768px\\) \\{\\s*)?\\.fe-block-${esc(b.id)} \\{\\s*grid-area: ([^;]+);`, 'g');
      const found = [...html.matchAll(rule)], first = (wide) => found.find((m) => !!m[1] === wide)?.[2];
      if (first(false) !== b.layout.mobile.area.join('/')) out.push(`${b.id} mobile`);
      if (first(true) !== b.layout.desktop.area.join('/')) out.push(`${b.id} desktop`);
    }
  }
  return out;
}

const PROPS = '(?:gridArea|gridRow|gridColumn|gridRowStart|gridRowEnd|gridColumnStart|gridColumnEnd|gridTemplateRows|top|left|width|height)';
const CSS = '(?:grid-area|grid-row|grid-column|grid-template-rows|top|left|width|height)';
// A selector whose last part is a .fe-block or a section's .fluid-engine grid, in quotes.
const SEL = `['"\`][^'"\`]*\\.(?:fe-block|fluid-engine)(?:\\[[^\\]]*\\])*['"\`]`;
const writes = (who) => new RegExp(`${who}\\.style(?:\\.${PROPS}\\s*=(?!=)|\\.cssText\\s*=(?!=)|\\.setProperty\\(\\s*['"\`]${CSS}['"\`])|Object\\.assign\\(\\s*${who}\\.style\\s*,\\s*\\{[^}]*\\b${PROPS}\\s*:`);
// The text from i to the end of the block it stands in (braces counted).
const scopeFrom = (js, i) => { let d = 0; for (let k = i; k < js.length; k++) { if (js[k] === '{') d++; else if (js[k] === '}' && --d < 0) return js.slice(i, k); } return js.slice(i); };
// What one inline script does that would lay the page out: the grid's rows set anywhere, or a grid area or a top, left,
// width or height set on a .fe-block or a .fluid-engine: one the script found by such a selector (the name it binds, up to
// the end of that block) or reached straight from the lookup. A write through a helper the element is handed to is not seen.
export function layoutWrites(js) {
  const out = [];
  if (/\.gridTemplateRows\s*=(?!=)|setProperty\(\s*['"`]grid-template-rows/.test(js)) out.push("sets the grid's rows");
  const hits = [...js.matchAll(new RegExp(`(?:const|let|var|,)\\s*(\\w+)\\s*=[^;\\n]*?(?:querySelector|closest|matches)[^;\\n]*?${SEL}`, 'g')),
    ...js.matchAll(new RegExp(`for\\s*\\(\\s*(?:const|let|var)\\s+(\\w+)\\s+of[^)]*${SEL}`, 'g'))];
  const direct = writes(`${SEL}\\)\\??`).test(js);
  if (direct || hits.some((m) => writes(`\\b${m[1]}`).test(scopeFrom(js, m.index + m[0].length)))) out.push('sets a grid area or a box on a .fe-block or its grid');
  return out;
}

const inlineScripts = (html) => [...html.matchAll(/<script(?![^>]*\bsrc=)(?![^>]*type="application\/(?:ld\+)?json")[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
const nameOf = (js) => js.trim().replace(/\s+/g, ' ').slice(0, 60);

export default ({ errors }) => {
  const at = (m, d = m) => ({ mobile: { area: m, z: 1, justify: 'flex-start', align: 'flex-start' }, desktop: { area: d, z: 1, justify: 'flex-start', align: 'flex-start' } });
  const page = { version: 1, title: 'Y5', header: { title: 'Y5', nav: [], actions: [] }, sections: [{ id: 'y5s', theme: '', height: 'large', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 12, mobile: 16 }, blocks: [
    { id: 'y5a', type: 'shape', label: 'Under', fill: '#ccc', layout: at([1, 2, 6, 12]) },
    { id: 'y5b', type: 'shape', label: 'Over', fill: '#999', layout: { ...at([3, 4, 8, 14]), desktop: { area: [3, 4, 8, 14], z: 2, justify: 'flex-start', align: 'flex-start' } } },
    { id: 'y5c', type: 'text', html: '<p>Moved on phones</p>', layout: at([10, 2, 12, 12], [2, 16, 4, 24]) },
    { id: 'y5d', type: 'shape', label: 'Stretched', stretch: true, fill: '#333', layout: at([13, 2, 16, 26], [6, 2, 12, 26]) },
  ] }] };
  const cases = [['demo', demoModel()], ['overlapped, phone-moved and stretched', page]];
  let scanned = 0;
  for (const [name, model] of cases) {
    const html = exportHtml(model, '');
    const blocks = model.sections.reduce((n, s) => n + s.blocks.length, 0);
    if (!blocks) errors.push(`Y5 ${name}: the model has no blocks to check`);
    const miss = missingAreas(model, html);
    if (miss.length) errors.push(`Y5 ${name}: Export HTML's <style> lacks the model's grid-area for ${miss.slice(0, 6).join(', ')}${miss.length > 6 ? ` and ${miss.length - 6} more` : ''}`);
    // No skip-pass: the same scan finds a rule taken out.
    const id = model.sections[0].blocks[0].id, cut = html.replace(new RegExp(`(@media \\(min-width: 768px\\) \\{\\s*\\.fe-block-${esc(id)} \\{\\s*)grid-area: [^;]+;`), '$1');
    if (!missingAreas(model, cut).includes(`${id} desktop`)) errors.push(`Y5 ${name}: with ${id}'s min-width: 768px grid-area taken out the scan still finds it`);
    const scripts = inlineScripts(html);
    scanned += scripts.length;
    for (const js of scripts) for (const w of layoutWrites(js)) errors.push(`Y5 ${name}: the inline script '${nameOf(js)}' ${w}`);
  }
  if (scanned < 2) errors.push(`Y5: only ${scanned} inline scripts found in the two exports; the scan has nothing to check`);
  // The scan catches what it is for.
  const bad = [
    ['gridArea', "document.querySelector('.fe-block').style.gridArea = '1/2/3/4';"],
    ['gridTemplateRows', "for (const f of document.querySelectorAll('.fluid-engine')) f.style.gridTemplateRows = 'auto';"],
    ['a .fe-block top', "for (const el of document.querySelectorAll('.fe-block[data-block-id]')) el.style.top = '4px';"],
    ['a .fe-block width', "const b = e.target.closest('.fe-block'); b.style.width = '10px';"],
  ];
  for (const [what, js] of bad) if (!layoutWrites(js).length) errors.push(`Y5: the script scan misses a script that sets ${what}`);
  if (layoutWrites("const tip = document.createElement('span'); tip.style.top = '4px'; for (const el of document.querySelectorAll('.fe-block')) el.style.display = 'none';").length) errors.push('Y5: the script scan flags a tooltip top or a .fe-block display');
};
