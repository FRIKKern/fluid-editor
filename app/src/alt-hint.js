// Ours, not read on the oracle: an Image block with a picture and no alt text gets a note under its Image alt text box, with a
// button that writes words from the file name into the box (one undo step), focused and selected so they can be fixed at once,
// and one for each of the block's own words (its Title, Caption and link). Decoration writes alt text of a single space, which
// marks the picture as decoration: no 'No alt text' note, no Check Page row. The block's canvas pill gets a dot (editor.js).

// Words from a file name ('IMG_2041.JPG' → 'Img 2041') and the block's own words for it (alt-context.js).
import { altFromName, altSuggestions, isCameraName } from './alt-context.js';
export { altFromName };

const esc = (v) => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// A site page's title for a link, from the Link menu's pages ({ href, label }).
const pageTitleIn = (groups) => (href) => (groups || []).flatMap((g) => g.pages || []).find((p) => p.href === href)?.label || '';

export const isDecor = (b) => !!b?.decorative || b?.alt === ' ';
const hasAlt = (alt) => typeof alt === 'string' && alt.trim() !== '';
// A picture that screen readers skip: it has one, its alt text is empty, and it is not marked as decoration.
export const needsAlt = (b) => !!b?.src && !b.empty && !isDecor(b) && !hasAlt(b.alt);

export const altHintHtml = (c) => {
  if (c?.src && !c.empty && isDecor(c)) return '<p class="bp-note bp-alt-hint" role="status" data-alt-decor-note>Decoration: screen readers will skip this picture</p>';
  if (!needsAlt(c)) return '';
  const name = altFromName(c.filename);
  const use = name && !isCameraName(name) && !isCameraName(c.filename) ? ' <button type="button" class="bp-alt-hint-use" data-alt-hint-use>Use words from the file name</button>' : '';
  // The block's Title, Caption and link words, best first; then Decoration, alt text of a single space.
  const more = altSuggestions(c, pageTitleIn(c.pages)).map((t) => `<button type="button" class="bp-alt-hint-use" data-alt-suggest="${esc(t)}">Use “${esc(t)}”</button>`).join('');
  const decor = '<button type="button" class="bp-alt-hint-use" data-alt-decor title="Screen readers will skip this picture">Decoration</button>';
  return `<p class="bp-note bp-alt-hint" role="status" data-alt-hint>No alt text: screen readers will skip this picture${use}${more}${decor}</p>`;
};

// setAlt(words) stores the alt text as one undo step and redraws the panel.
export function bindAltHint(panel, setAlt) {
  panel.addEventListener('input', (e) => {
    if (!e.target.matches('input[data-content="alt"]')) return;
    const hint = panel.querySelector('[data-alt-hint]'), decor = panel.querySelector('[data-alt-decor-note]');
    const decorative = isDecor({ alt: e.target.value });
    if (hint) hint.hidden = decorative || hasAlt(e.target.value);
    if (decor) decor.hidden = !decorative;
  });
  panel.addEventListener('click', (e) => {
    if (e.target.closest('[data-alt-decor]')) { setAlt(' '); return; }
    const pick = e.target.closest('[data-alt-suggest], [data-alt-hint-use]');
    if (!pick) return;
    const words = pick.dataset.altSuggest ?? altFromName(panel.querySelector('input[data-content="filename"]')?.value);
    if (!words) return;
    setAlt(words);
    const box = panel.querySelector('input[data-content="alt"]');
    if (box) { box.focus(); box.select(); }
  });
}
