// Compare's changes list in Site Styles (ours; not read on the oracle): every style changed since the panel opened, as
// 'Heading 1 Size: 4 rem → 4.5 rem', in the order of Site Styles' views. Held, Compare shows it; let go, a 'Changes (n)'
// button opens it. A row's press opens the view that holds its style with the row in sight, as Search styles does
// (ss-search.js). A row's Put back, and Put back all at the foot, set styles back as one undo step (ss-put-back.js). The list
// itself is not stored; it goes when Site Styles closes.
import { styleRowIndex } from './ss-search.js';
import { putBackLabel } from './ss-put-back.js';
import { TIER_NAMES } from './button-tiers.js';

const SHOWN = 12;
const SKIP = new Set(['type', 'buttons', 'colors', 'space', 'vars']);
const WORDS = { h: 'Headings', p: 'Paragraphs', misc: 'Miscellaneous Text', forms: 'Form', anim: 'Animation', size: 'Size', lh: 'Line Height', ls: 'Letter Spacing', tt: 'Text Transform', weight: 'Weight', style: 'Style', font: 'Font', radius: 'Corner', pad: 'Padding', width: 'Page Width', margin: 'Site Margin', palette: 'Palette', theme: 'Theme', button: 'Button Pack', accent: 'Accent', speed: 'Speed', scale: 'Scale' };
// Where a style no row names is changed: its first key's view.
const VIEW_OF = { type: 'Fonts', font: 'Fonts', colors: 'Colors', palette: 'Colors', theme: 'Colors', themeRows: 'Colors', buttons: 'Buttons', button: 'Buttons', forms: 'Forms', form: 'Forms', space: 'Spacing', anim: 'Animations' };
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const plain = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const word = (k) => WORDS[k] ?? (TIER_NAMES[k] ? `${TIER_NAMES[k]} Button` : /^h\d$/.test(k) ? `Heading ${k[1]}` : k.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, (c) => c.toUpperCase()));
const COLOUR = /^(#[0-9a-f]{3,8}|(rgb|hsl)a?\([\d\s.,%/]+\))$/i;
const isColour = (v) => typeof v === 'string' && COLOUR.test(v.trim());

// A style's name from its key: 'type.h.s1' is 'Heading 1 Size'; a leaf a row names takes the row's own words.
function nameOf(path, row) {
  const n = path.length, last = path[n - 1];
  if (n >= 2 && /^s\d$/.test(last) && (path[n - 2] === 'h' || path[n - 2] === 'p')) return `${path[n - 2] === 'h' ? 'Heading' : 'Paragraph'} ${last[1]} Size`;
  const head = path.slice(0, -1).filter((k) => !SKIP.has(k)).map(word);
  const leaf = row?.label || word(last);
  return [...head.filter((w) => !leaf.startsWith(w)), leaf].join(' ');
}
function show(v, unit) {
  if (v === undefined || v === null || v === '') return 'default';
  if (typeof v === 'boolean') return v ? 'On' : 'Off';
  // A plain number: digits, or digits around one dot with at least one after it. Written as two branches so a long run of
  // digits that is no number fails in one pass, not by splitting the digits every way between \d* and \d+.
  if (typeof v === 'number' || (typeof v === 'string' && /^-?(?:\d+|\d*\.\d+)$/.test(v.trim()))) return unit ? `${v} ${unit}` : String(v);
  const s = typeof v === 'string' ? v : JSON.stringify(v);
  return s.length > 40 ? `${s.slice(0, 39)}…` : s;
}

// Every style whose value differs between before and after (the site's styles), one row each:
// { key, name, words, from, to, colours: [from, to] | null, view, tier }. Put back to its first value, a style is not listed.
export function styleChanges(before, after) {
  // One path grows and shrinks as the walk goes down and back up; a changed leaf keeps its own copy, so a deep style costs
  // its depth once, not once per level above it.
  const leaves = [], path = [];
  const walk = (a, b) => {
    if (plain(a) || plain(b)) {
      const x = plain(a) ? a : {}, y = plain(b) ? b : {};
      for (const k of new Set([...Object.keys(y), ...Object.keys(x)])) { path.push(k); walk(x[k], y[k]); path.pop(); }
    } else if (path.length && JSON.stringify(a) !== JSON.stringify(b)) leaves.push({ path: [...path], a, b });
  };
  walk(before ?? {}, after ?? {});
  if (!leaves.length) return [];
  const index = styleRowIndex(), at = new Map();
  index.forEach((r, i) => { if (!at.has(r.key)) at.set(r.key, i); });
  const rows = leaves.map(({ path, a, b }, i) => {
    const key = path.join('.'), row = at.has(key) ? index[at.get(key)] : null, unit = row?.unit || '';
    const from = show(a, unit), to = show(b, unit), colours = isColour(a) && isColour(b) ? [a.trim(), b.trim()] : null;
    const name = nameOf(path, row), words = `${name}: ${from} → ${to}`;
    return { key, name, words, from, to, colours, view: row?.view || VIEW_OF[path[0]] || 'Miscellaneous', tier: row?.tier || '', hit: !!row, order: row ? at.get(key) : index.length + i };
  });
  return rows.sort((p, q) => p.order - q.order).map(({ order, ...r }) => r);
}

// The 'Changes (n)' button and the list under it: at most twelve rows, each with its Put back, then 'and n more' and Put
// back all. held: Compare is down, so the list shows in the button's place; open: the button was pressed. '' when nothing
// changed.
export function changesHtml(list, { held = false, open = false } = {}) {
  if (!list?.length) return '';
  const sw = (c) => `<i class="ss-chg-sw" style="background:${esc(c)}"></i>`;
  const row = (r) => `<button type="button" class="ss-chg-row" data-ss-chg-view="${esc(r.view)}"${r.tier ? ` data-ss-chg-tier="${esc(r.tier)}"` : ''}${r.hit ? ` data-ss-hit="${esc(r.key)}"` : ''}>${r.colours ? `${sw(r.colours[0])}${sw(r.colours[1])}` : ''}<span>${esc(r.words)}</span></button>`;
  const line = (r) => `<div class="ss-chg-line">${row(r)}<button type="button" class="ss-chg-put" data-ss-put-back="${esc(r.key)}" aria-label="${esc(putBackLabel(r))}">Put back</button></div>`;
  const more = list.length > SHOWN ? `<p class="ss-chg-more">and ${list.length - SHOWN} more</p>` : '';
  return `<button type="button" class="ss-chg-btn" data-ss-changes aria-expanded="${open}"${held ? ' hidden' : ''}>Changes (${list.length})</button><div class="ss-chg" role="group" aria-label="Changed since Site Styles opened"${held || open ? '' : ' hidden'}>${list.slice(0, SHOWN).map(line).join('')}${more}<button type="button" class="ss-chg-put ss-chg-put-all" data-ss-put-back="" aria-label="Put back all">Put back all</button></div>`;
}
