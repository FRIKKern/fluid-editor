// A Markdown quote whose first line is a GitHub alert marker ([!NOTE], [!TIP], [!IMPORTANT], [!WARNING] or [!CAUTION],
// any case; a title or a fold mark may follow it, md-alert-fold.js) draws as a Text callout (text-callout.js): its classes, band, icon and the kind as its
// title, the rest of the quote as its body. Any other quote, an unknown marker too, stays a quote. Ours, as documentation
// Markdown does. The box is a note named by its kind, so a screen reader hears the kind first. The site's palette is not
// known to the Markdown reader, so the colours are the base palette's.
import { CALLOUT_CSS, CALLOUT_ICON, calloutCss } from './text-callout.js';

// [the marker's word, the Text callout kind it draws as, its title]. Caution takes Important's red, as GitHub's does.
export const ALERTS = [['note', 'note', 'Note'], ['tip', 'tip', 'Tip'], ['important', 'important', 'Important'], ['warning', 'warning', 'Warning'], ['caution', 'important', 'Caution']];

export const alertKind = (firstLine) => {
  const m = /^\s*\[!([a-z]+)\]\s*$/i.exec(String(firstLine ?? ''));
  return (m && ALERTS.find(([k]) => k === m[1].toLowerCase())?.[0]) || null;
};

// own: the title typed after the marker (md-alert-fold.js alertHead), drawn in place of the kind's name; the box is then
// named 'Tip: Packing list'.
export function alertHtml(kind, bodyHtml, own) {
  const a = ALERTS.find(([k]) => k === kind);
  if (!a) return bodyHtml;
  const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const [, look, name] = a, k = calloutCss(null, look), title = esc(own || name);
  return `<div class="fe-callout fe-callout-${look} fe-alert-${kind}" role="note" aria-label="${esc(own ? `${name}: ${own}` : name)}" style="--fe-co-band: ${k.band}; --fe-co-bg: ${k.bg}; --fe-co-title: ${k.title}; --fe-co-ink: ${k.ink};">`
    + `<p class="fe-callout-title"><svg viewBox="0 0 24 24" aria-hidden="true">${CALLOUT_ICON[look]}</svg><span>${title}</span></p><div class="fe-callout-body">\n${bodyHtml}</div></div>\n${CALLOUT_CSS}\n`;
}
