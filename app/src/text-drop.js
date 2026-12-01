// A .txt or .md file dropped from the computer on a section adds a Text block at the cell under the drop, kept inside the
// section's columns, its rows grown to the words. A .txt is one paragraph per line, as a plain paste is; a .md is read by the
// Markdown block's rules (markdown.js) and cleaned as a paste into a text is (paste.js): headings, lists, quotes, bold, safe
// links. Several dropped at once land side by side in one undo step, as several pictures do (picture-drop.js). A file over
// 1 MB, or one with no words, is refused with a note naming it. A .csv or .tsv becomes a Chart or a Markdown block (csv-drop.js);
// a .html or .htm is cleaned as a paste from a web page, its main or article taken, its scripts left out (html-drop.js).
// Ours, not read on the oracle.
import { dropCell, placeInRow } from './picture-drop.js';
import { cleanPaste } from './paste.js';
import { markdownHtml } from './markdown.js';
import { isTableFile, tableFill } from './csv-drop.js';
import { isHtmlFile, htmlFileBody } from './html-drop.js';

export const MAX_TEXT = 1024 * 1024;
const TEXT_TYPES = ['text/plain', 'text/markdown', 'text/x-markdown', 'text/csv', 'text/tab-separated-values', 'text/html'];
const isMd = (f) => /\.(?:md|markdown)$/i.test(f.name || '') || /markdown/.test(f.type || '');
export const isTextFile = (f) => !!f && (/\.(?:txt|md|markdown|csv|tsv|html?)$/i.test(f.name || '') || TEXT_TYPES.includes(f.type));

// A drop whose files are all text files; while dragged, only the types show, so every file item a text type.
export function isTextDrop(e) {
  const dt = e.dataTransfer, files = [...(dt?.files || [])];
  if (files.length) return files.every(isTextFile);
  const items = [...(dt?.items || [])].filter((i) => i.kind === 'file');
  return items.length > 0 && items.every((i) => TEXT_TYPES.includes(i.type));
}

// The Text block's html for a file's words, '' when it has none.
export function textFileHtml(doc, file, text) {
  if (isHtmlFile(file)) return htmlFileBody(doc, text);
  const nodes = isMd(file) ? cleanPaste(doc, markdownHtml(text), text) : cleanPaste(doc, '', text);
  return nodes.filter((n) => n.textContent.trim()).map((n) => n.outerHTML).join('');
}

// ed: picture-drop.js's ed (off, sectionOf, hover, refuse) and addTexts(sid, fills) one new Text per fill(block, section, view),
// in order, selected together, its rows grown to its words, one undo step. A fill's kind ('Chart', 'Markdown') adds that block instead.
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
    const cell = dropCell(m, e.clientX, e.clientY), fills = [], skipped = [];
    for (const file of files) {
      if (file.size > MAX_TEXT) { skipped.push(`${file.name} is over 1 MB`); continue; }
      const text = await file.text().catch(() => '');
      if (isTableFile(file)) { const t = tableFill(file, text); if (t.fill) fills.push(t.fill); else skipped.push(t.why); continue; }
      const html = textFileHtml(doc, file, text);
      if (html) fills.push((b) => { b.html = html; }); else skipped.push(`${file.name} has no words`);
    }
    if (!fills.length) { ed.refuse(`Nothing added, ${skipped.join(', ')}`); return; }
    const place = placeInRow(cell);
    ed.addTexts(sid, fills.map((fill) => Object.assign((b, s, bp) => {
      fill(b);
      if (bp === 'desktop') place(b, s);
    }, { kind: fill.kind || 'Text' })));
    if (skipped.length) ed.refuse(`${fills.length} added, ${skipped.join(', ')}`);
  });
}
