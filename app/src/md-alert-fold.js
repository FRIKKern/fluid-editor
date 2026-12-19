// A Markdown alert's first line beyond the bare marker (md-alerts.js): words after the marker are the callout's title in
// place of the kind's name ('> [!TIP] Packing list'); a minus after the marker folds it shut ('> [!NOTE]-'), a plus draws
// it open but foldable ('> [!WARNING]+'). A folded one is a <details> whose <summary> is the title row with its icon and a
// turning chevron, so Enter and Space work as on any summary and the browser's Find opens it; the Search Field opens it too
// (search-find.js). Print shows it open. Ours, as documentation Markdown does.
import { ALERTS } from './md-alerts.js';
import { CALLOUT_CSS, CALLOUT_ICON, calloutCss } from './text-callout.js';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// { kind, title, fold }: title null for the kind's own name; fold 'shut', 'open' or null. Null when not a marker line.
// The line was read whole as /^\s*\[!([a-z]+)\]([+-]?)(?:[ \t]+(.*?))?\s*$/i, whose lazy title tried \s*$ at each of
// its places and, on a line break inside the title, every shorter run of spaces before it too: 4,000 spaces and a line
// break took about 19 s. The marker is read by its own anchored pattern, then the rest in one pass: the spaces and tabs
// after it, the trailing white space found from the end, the title between them, which may not hold a line break.
const MARKER = /^\s*\[!([a-z]+)\]([+-]?)/i;
const SPACE = /\s/;
const BREAK = /[\n\r\u2028\u2029]/;
export const alertHead = (firstLine) => {
  const line = String(firstLine ?? '');
  const m = MARKER.exec(line);
  const kind = m && ALERTS.find(([k]) => k === m[1].toLowerCase())?.[0];
  if (!kind) return null;
  const rest = line.slice(m[0].length);
  let lead = 0, end = rest.length;
  while (lead < rest.length && (rest[lead] === ' ' || rest[lead] === '\t')) lead++;
  while (end > 0 && SPACE.test(rest[end - 1])) end--;
  if (lead === 0 ? end > 0 : end > lead && BREAK.test(rest.slice(lead, end))) return null;
  return { kind, title: (end > lead && rest.slice(lead, end)) || null, fold: m[2] === '-' ? 'shut' : m[2] === '+' ? 'open' : null };
};

// The box's classes, band and name: 'Tip', or 'Tip: Packing list' with its own title, so a screen reader hears the kind first.
export function alertBox(kind, title) {
  const [, look, name] = ALERTS.find(([k]) => k === kind), k = calloutCss(null, look);
  return {
    look,
    title: esc(title || name),
    open: `<div class="fe-callout fe-callout-${look} fe-alert-${kind}" role="note" aria-label="${esc(title ? `${name}: ${title}` : name)}" style="--fe-co-band: ${k.band}; --fe-co-bg: ${k.bg}; --fe-co-title: ${k.title}; --fe-co-ink: ${k.ink};">`,
  };
}

const CHEVRON = '<svg class="fe-alert-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
export const FOLD_CSS = '<style class="fe-alert-fold-css">.fe-alert-fold > summary { cursor: pointer; list-style: none; } .fe-alert-fold > summary::-webkit-details-marker { display: none; }'
  + ' .fe-alert-fold:not([open]) > summary { margin-bottom: 0; } .fe-alert-fold > summary > span { flex: 1; } .fe-alert-chev { transition: transform .15s; }'
  + ' .fe-alert-fold[open] .fe-alert-chev { transform: rotate(90deg); } .fe-alert-fold > summary:focus-visible { outline: 2px solid currentColor; outline-offset: 2px; }'
  + ' @media print { .fe-alert-fold::details-content { content-visibility: visible; display: block; } .fe-alert-chev { display: none; } }</style>';

export function foldedAlertHtml(kind, title, open, bodyHtml) {
  if (!ALERTS.some(([k]) => k === kind)) return bodyHtml;
  const box = alertBox(kind, title);
  return `${box.open}<details class="fe-alert-fold"${open ? ' open' : ''}><summary class="fe-callout-title"><svg viewBox="0 0 24 24" aria-hidden="true">${CALLOUT_ICON[box.look]}</svg><span>${box.title}</span>${CHEVRON}</summary>`
    + `<div class="fe-callout-body">\n${bodyHtml}</div></details></div>\n${CALLOUT_CSS}\n${FOLD_CSS}\n`;
}
