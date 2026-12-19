// Search styles by value (ours): Poppins, 16px, 1 rem or #1a1a1a lists the style rows whose shown value holds it, any case,
// after the rows found by name. A row's value is read from its view as drawn with the site's styles as they stand, so a
// change shows at once; nothing is written. A colour shows as #hex.
import { TIERS, TIER_NAMES } from './button-tiers.js';
import { hexOf, rgbToHex } from './color-math.js';

const fold = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const unesc = (s) => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const reKey = (k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const ON = /\saria-checked="true"|\saria-pressed="true"|\sclass="[^"]*\bis-on\b|\schecked(?=[\s>/])/;

// The font rows (a button, not a slider or list, so the name index leaves them out): found here by the font they show.
export const FONT_ROWS = [
  { view: 'Headings', tier: '', key: 'h', label: 'Heading Font', path: 'Fonts > Headings > Font', font: true },
  { view: 'Paragraphs', tier: '', key: 'p', label: 'Paragraph Font', path: 'Fonts > Paragraphs > Font', font: true },
  { view: 'FontMisc', tier: '', key: 'misc', label: 'Miscellaneous Font', path: 'Fonts > Miscellaneous > Font', font: true },
  ...TIERS.map((t) => ({ view: 'FontButtons', tier: '', key: t, label: `${TIER_NAMES[t]} Button Font`, path: `Fonts > Buttons > ${TIER_NAMES[t]} Button Font`, font: true })),
];

// A colour as #hex: an HSL triple as the palette keeps it, hsl(), rgb() or a short hex. Anything else as it is.
function shown(v) {
  const s = String(v ?? '').trim();
  try {
    if (/^\d+(\.\d+)?,\s*\d+(\.\d+)?%,\s*\d+(\.\d+)?%$/.test(s)) return hexOf(s);
    const hsl = s.match(/^hsla?\(\s*([\d.]+)[\s,]+([\d.]+)%[\s,]+([\d.]+)%/i);
    if (hsl) return hexOf(`${hsl[1]},${hsl[2]}%,${hsl[3]}%`);
    const rgb = s.match(/^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)/i);
    if (rgb) return rgbToHex(rgb.slice(1, 4).map(Number));
  } catch { return s; }
  if (/^#[0-9a-f]{3}$/i.test(s)) return `#${[...s.slice(1)].map((c) => c + c).join('')}`.toUpperCase();
  return s;
}

// A drawn view's <button …> and <input …> tags, in order: [tag, at]. Each tag runs to the first > after it, and the next is
// looked for after that >, so the view is read once; with no > left no tag can close, so a run of unclosed <button is not
// read again from every <.
function* buttonTags(html) {
  const open = /<(?:button|input)\b/g;
  for (let m = open.exec(html); m; m = open.exec(html)) {
    const close = html.indexOf('>', m.index);
    if (close < 0) return;
    yield [html.slice(m.index, close + 1), m.index];
    open.lastIndex = close + 1;
  }
}
const SPAN = /<span>([^<]*)<\/span>/y;

// What a drawn view shows for a key: a slider's text box, a list's or font row's current pick, or a group's chosen button.
function readDrawn(html, key, font) {
  const attr = new RegExp(`\\sdata-ss-(${font ? 'fontrow' : 'set|select'})="${reKey(key)}"`);
  for (const [tag, at] of buttonTags(html)) {
    const kind = tag.match(attr)?.[1];
    if (!kind) continue;
    if (kind !== 'set') { SPAN.lastIndex = at + tag.length; return unesc(SPAN.exec(html)?.[1] ?? ''); }
    if (/\stype="text"/.test(tag)) return unesc(tag.match(/\svalue="([^"]*)"/)?.[1] ?? '');
    if (ON.test(tag)) return unesc(tag.match(/\saria-label="([^"]*)"/)?.[1] ?? tag.match(/\sdata-v="([^"]*)"/)?.[1] ?? '');
  }
  return '';
}

// A row's shown value. draw(view, tier) gives the view's HTML with the site's styles; a row with its own value(styles) reads
// that; a row with no view (or no draw) reads its dotted key (or path) in styles. '' when it shows none.
export function rowValue(row, styles, draw) {
  if (row.value) return shown(row.value(styles));
  if (row.view && draw) return shown(readDrawn(draw(row.view, row.tier || ''), row.key, row.font));
  const v = String(row.key ?? row.path ?? '').split('.').reduce((o, k) => (o && typeof o === 'object' ? o[k] : undefined), styles);
  return typeof v === 'string' || typeof v === 'number' ? shown(v) : '';
}

// The rows whose shown value holds the typed text: [{ row, value, at, len }], at and len the typed part in value. '1 rem'
// finds 1rem. Each view is drawn once a search.
export function valueHits(rows, styles, query, draw) {
  const q = fold(query || '').trim().replace(/\s+/g, ' ').replace(/(\d)\s+(?=[a-z%])/g, '$1');
  if (!q) return [];
  const drawn = new Map(), once = draw && ((view, tier) => { const id = `${view}|${tier}`; if (!drawn.has(id)) drawn.set(id, draw(view, tier)); return drawn.get(id); });
  const out = [];
  for (const row of rows) {
    let value = '';
    try { value = rowValue(row, styles, once); } catch { continue; }
    const f = fold(value), at = f.indexOf(q);
    if (value && at >= 0) out.push({ row, value, at: f.length === value.length ? at : value.length, len: f.length === value.length ? q.length : 0 });
  }
  return out;
}

// A value hit's line: 'Paragraph Font · Poppins', the typed part marked.
export function valueHitHtml({ row, value, at, len = value.length - at }) {
  const name = row.label ?? row.name ?? '';
  return `<span class="ss-find-l">${esc(name)} · <span class="ss-find-v">${esc(value.slice(0, at))}<mark>${esc(value.slice(at, at + len))}</mark>${esc(value.slice(at + len))}</span></span>`;
}
