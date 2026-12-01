// A .txt or .md file dropped from the computer on a section adds a Text block at the cell under the drop, kept inside the
// section's columns, its rows grown to the words. A .txt is one paragraph per line, as a plain paste is; a .md is read by the
// Markdown block's rules (markdown.js) and cleaned as a paste into a text is (paste.js): headings, lists, quotes, bold, safe
// links. Several dropped at once land side by side in one undo step, as several pictures do (picture-drop.js). A file over
// 1 MB, or one with no words, is refused with a note naming it. Ours, not read on the oracle.
import { dropCell, placeInRow } from './picture-drop.js';
import { cleanPaste } from './paste.js';
import { markdownHtml } from './markdown.js';

export const MAX_TEXT = 1024 * 1024;
const TEXT_TYPES = ['text/plain', 'text/markdown', 'text/x-markdown'];
const isMd = (f) => /\.(?:md|markdown)$/i.test(f.name || '') || /markdown/.test(f.type || '');
export const isTextFile = (f) => !!f && (/\.(?:txt|md|markdown)$/i.test(f.name || '') || TEXT_TYPES.includes(f.type));

// A drop whose files are all text files; while dragged, only the types show, so every file item a text type.
export function isTextDrop(e) {
  const dt = e.dataTransfer, files = [...(dt?.files || [])];
  if (files.length) return files.every(isTextFile);
  const items = [...(dt?.items || [])].filter((i) => i.kind === 'file');
  return items.length > 0 && items.every((i) => TEXT_TYPES.includes(i.type));
}

// The Text block's html for a file's words, '' when it has none.
export function textFileHtml(doc, file, text) {
  const nodes = isMd(file) ? cleanPaste(doc, markdownHtml(text), text) : cleanPaste(doc, '', text);
  return nodes.filter((n) => n.textContent.trim()).map((n) => n.outerHTML).join('');
}

// ed: picture-drop.js's ed (off, sectionOf, hover, refuse) and addTexts(sid, fills) one new Text per fill(block, section, view),
// in order, selected together, its rows grown to its words, one undo step.
export function bindTextDrop(doc, ed) {
  const sidOf = (e) => e.target.closest?.('section.page-section[data-section-id]')?.dataset.sectionId || null;
  doc.addEventListener('dragover', (e) => {
    if (!isTextDrop(e) || ed.off()) return;
    e.preventDefault(); // else the browser opens the file in the frame
    const sid = sidOf(e);
    e.dataTransfer.dropEffect = sid ? 'copy' : 'none';
    if (sid) ed.hover(sid);
  });
  doc.addEventListener('drop', async (e) => {
    if (!isTextDrop(e) || ed.off()) return;
    e.preventDefault();
    const sid = sidOf(e), files = [...(e.dataTransfer.files || [])], m = sid && ed.sectionOf(sid);
    if (!m || !files.length) return;
    const cell = dropCell(m, e.clientX, e.clientY), texts = [], skipped = [];
    for (const file of files) {
      if (file.size > MAX_TEXT) { skipped.push(`${file.name} is over 1 MB`); continue; }
      const html = textFileHtml(doc, file, await file.text().catch(() => ''));
      if (html) texts.push(html); else skipped.push(`${file.name} has no words`);
    }
    if (!texts.length) { ed.refuse(`Nothing added, ${skipped.join(', ')}`); return; }
    const place = placeInRow(cell);
    ed.addTexts(sid, texts.map((html) => (b, s, bp) => {
      b.html = html;
      if (bp === 'desktop') place(b, s);
    }));
    if (skipped.length) ed.refuse(`${texts.length} added, ${skipped.join(', ')}`);
  });
}
