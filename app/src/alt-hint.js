// Ours, not read on the oracle: an Image block with a picture and no alt text gets a note under its Image alt text box, with a
// button that writes words from the file name into the box (one undo step), focused and selected so they can be fixed at once.
// Alt text of a single space marks the picture as decoration: no note. The block's canvas pill gets a dot (editor.js).

// Words from a file name: no extension, no copy counter (_2, -1, " (3)"), separators to spaces, one capital.
// 'sunset-over-oslo_2.jpg' → 'Sunset over oslo', 'IMG_2041.JPG' → 'Img 2041'.
export const altFromName = (name) => {
  let s = String(name || '').normalize('NFC').split(/[/\\]/).pop().replace(/\.[a-z0-9]{1,5}$/i, '');
  const bare = s.replace(/(?:\s*\(\d{1,2}\)|[-_ ]\d{1,2})$/, '');
  if (/[\p{L}]/u.test(bare)) s = bare;
  s = s.replace(/[\s_.+\-–—]+/g, ' ').replace(/[^\p{L}\p{N}' &,]+/gu, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
  return s ? s[0].toUpperCase() + s.slice(1) : '';
};

// A picture that screen readers skip: it has one, its alt text is empty, and it is not marked as decoration.
export const needsAlt = (b) => !!b && !!b.src && !b.empty && !b.decorative && !b.alt;

export const altHintHtml = (c) => {
  if (!needsAlt(c)) return '';
  const use = altFromName(c.filename) ? ' <button type="button" class="bp-alt-hint-use" data-alt-hint-use>Use words from the file name</button>' : '';
  return `<p class="bp-note bp-alt-hint" role="status" data-alt-hint>No alt text: screen readers will skip this picture${use}</p>`;
};

// setAlt(words) stores the alt text as one undo step and redraws the panel.
export function bindAltHint(panel, setAlt) {
  panel.addEventListener('input', (e) => {
    if (!e.target.matches('input[data-content="alt"]')) return;
    const hint = panel.querySelector('[data-alt-hint]');
    if (hint) hint.hidden = e.target.value !== '';
  });
  panel.addEventListener('click', (e) => {
    if (!e.target.closest('[data-alt-hint-use]')) return;
    const words = altFromName(panel.querySelector('input[data-content="filename"]')?.value);
    if (!words) return;
    setAlt(words);
    const box = panel.querySelector('input[data-content="alt"]');
    if (box) { box.focus(); box.select(); }
  });
}
