// A Text block's Callout (ours, not read on the oracle; it follows the Text's Background and Stroke, a box drawn around its
// words from the Design tab): None, Note, Tip, Warning, Success, Question, Important, Example or Quote (callout-more.js).
// A callout draws the words in a box with a 4 px band down its left, a small icon and a bold title (the kind's name, or
// what the Design tab's Title field holds), on a background tinted from the band. Note's band is the palette's Accent and
// Tip's its Dark accent; Warning and Success take fixed hues.
// The box is opaque, so it reads the same on any section theme: the words in a near black, the title in the band's colour
// darkened until it reads at 4.5:1 or better on the box (contrastOf, the formula of Edit Color Theme's marks). The box is a
// note (role=note, its role description the kind's name) named by its title, which comes first, so a screen reader hears
// the kind and the title before the words; Quote's title is off until typed, the box then named by the kind. Kept in the
// block's desktop design; the canvas, Preview, the published page and the export draw the same.
import { contrastOf } from './theme-rows.js';
import { hslToRgb } from './color-math.js';
import { resolveSiteStyles, VARS, BASE_VARS } from './site-style-packs.js';
import { MORE_CALLOUTS } from './callout-more.js';

export const CALLOUT_ICON = {
  note: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
  tip: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>',
  warning: '<path d="M12 3.5L2.5 20h19z"/><path d="M12 10v4.5M12 17.2v.3"/>',
  success: '<circle cx="12" cy="12" r="9"/><path d="M7.5 12.5l3 3 6-6.5"/>',
  ...Object.fromEntries(MORE_CALLOUTS.map(([k, , , svg]) => [k, svg])),
};
// [key, name, palette role or a fixed 'h,s%,l%', and for the later kinds { mix, noTitle }].
export const CALLOUTS = [['note', 'Note', 'accent'], ['tip', 'Tip', 'darkAccent'], ['warning', 'Warning', '38,92%,50%'], ['success', 'Success', '142,64%,38%'], ...MORE_CALLOUTS.map(([k, n, r, , o]) => [k, n, r, o])];
const INK = [17, 17, 17], LINE = 4.5, TINT = 0.14;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const calloutOf = (d) => {
  const c = CALLOUTS.find(([k]) => k === d?.callout);
  if (!c) return null;
  const t = String(d.calloutTitle ?? '').trim();
  return { kind: c[0], name: c[1], role: c[2], title: t || (c[3]?.noTitle ? '' : c[1]) };
};
// A typed Title as stored: null for nothing or the kind's own name (the name shows; a kind with its title off keeps it).
export const calloutTitleValue = (typed, kind) => {
  const t = String(typed).trim().slice(0, 60), c = CALLOUTS.find(([k]) => k === kind);
  return t && (t !== c?.[1] || c?.[3]?.noTitle) ? t : null;
};

const rgb = (c) => `rgb(${c.map(Math.round).join(', ')})`;
// The colours of a kind's box on the site's palette: band, background, title and words, as rgb().
export function calloutCss(styles, kind) {
  const c = CALLOUTS.find(([k]) => k === kind);
  if (!c) return null;
  const vars = resolveSiteStyles(styles).vars || BASE_VARS, at = VARS.indexOf(c[2]);
  const hsl = at >= 0 ? vars[at] : c[2], mix = c[3]?.mix ?? 1, band = hslToRgb(hsl).map((x) => x * mix + 255 * (1 - mix));
  const bg = band.map((x) => x * TINT + 255 * (1 - TINT));
  // The title: the band's own hue and saturation, its lightness stepped down until it reads at 4.5 on the box.
  const [h, s, l] = String(hsl).split(',').map(parseFloat);
  let title = band;
  for (let x = l; x >= 0 && contrastOf({ rgb: title }, { rgb: bg }, {}) < LINE; x -= 1) title = hslToRgb(`${h},${s}%,${Math.max(0, x)}%`);
  if (contrastOf({ rgb: title }, { rgb: bg }, {}) < LINE) title = INK;
  return { band: rgb(band), bg: rgb(bg), title: rgb(title), ink: rgb(INK) };
}

export const CALLOUT_CSS = '<style class="fe-callout-css">.fe-callout { border-left: 4px solid var(--fe-co-band); border-radius: 4px; background: var(--fe-co-bg); color: var(--fe-co-ink); padding: 1em 1.25em; }'
  + ' .fe-callout-title { display: flex; align-items: center; gap: .5em; margin: 0 0 .5em; font-weight: 700; color: var(--fe-co-title); }'
  + ' .fe-callout-quote .fe-callout-title svg { width: 2em; height: 2em; } .fe-callout-title svg { flex: none; width: 1.15em; height: 1.15em; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }'
  + ' .fe-block .fe-callout.fe-callout .sqs-html-content, .fe-block .fe-callout.fe-callout .sqs-html-content * { color: inherit; }'
  + ' .fe-callout .sqs-html-content > :first-child { margin-top: 0; } .fe-callout .sqs-html-content > :last-child { margin-bottom: 0; }'
  + ' .fe-callout.fe-callout .fe-callout-body, .fe-callout.fe-callout .fe-callout-body * { color: inherit; }'
  + ' .fe-callout-body > :first-child { margin-top: 0; } .fe-callout-body > :last-child { margin-bottom: 0; }</style>';

// The text case's content: inner is the block's words (and their Read more); styles the site's styles.
export function calloutHtml(b, inner, styles) {
  const c = b.type === 'text' ? calloutOf(b.design) : null;
  if (!c) return inner;
  const k = calloutCss(styles, c.kind), id = `fe-callout-${esc(b.id)}`;
  const name = c.title ? `aria-labelledby="${id}"` : `aria-label="${c.name}"`;
  return `<div class="fe-callout fe-callout-${c.kind}" role="note" aria-roledescription="${c.name}" ${name} style="--fe-co-band: ${k.band}; --fe-co-bg: ${k.bg}; --fe-co-title: ${k.title}; --fe-co-ink: ${k.ink};">`
    + `<p class="fe-callout-title" id="${id}"><svg viewBox="0 0 24 24" aria-hidden="true">${CALLOUT_ICON[c.kind]}</svg>${c.title ? `<span>${esc(c.title)}</span>` : ''}</p>${inner}</div>${CALLOUT_CSS}`;
}

// The Design tab's rows: Callout (None and the eight kinds), and with one picked, its Title.
export function calloutRows(d) {
  const c = calloutOf(d);
  const seg = (v, label) => { const on = (c?.kind || '') === v; return `<button type="button" role="radio" class="sp-seg sp-txt${on ? ' is-on' : ''}" aria-checked="${on}" data-dset="callout" data-v="${v}" aria-label="${label}">${label}</button>`; };
  const row = `<div class="sp-row bp-callout"><span class="sp-label">Callout</span><span class="sp-ctl" role="radiogroup" aria-label="Callout">${seg('', 'None')}${CALLOUTS.map(([k, n]) => seg(k, n)).join('')}</span></div>`;
  if (!c) return row;
  return row + `<div class="bp-field"><span class="bp-flabel">Callout title</span><input class="bp-text" type="text" aria-label="Callout title" placeholder="${c.name}" maxlength="60" data-design="calloutTitle" value="${esc(c.title)}"></div>`;
}
