// Open file and Download in the Code Editor view's head (Code and Markdown blocks). Ours, not read on the oracle.
// Open file reads a text file from this computer into the field: a Code block takes the Mode its ending names; a field
// with words asks Replace the code? first. A file over 1 MB, not text or with another ending is refused with a note, the
// field left as it was. Download saves the field's real text, folds and all, named after the page as Download Page File
// names its file, with the ending of the Mode.
import { fileName, saveFile } from './page-file.js';

export const CODE_FILE_MAX = 1024 * 1024;
// A file's ending and the Mode it gives.
export const CODE_FILE_MODES = { html: 'html', htm: 'html', css: 'css', js: 'javascript', mjs: 'javascript', md: 'markdown', txt: 'plain' };
// A Mode and the ending (and type) its download gets.
export const CODE_FILE_ENDS = { html: ['html', 'text/html'], css: ['css', 'text/css'], javascript: ['js', 'text/javascript'], markdown: ['md', 'text/markdown'], plain: ['txt', 'text/plain'] };
export const modeOfFile = (name) => CODE_FILE_MODES[/\.([^.]+)$/.exec(String(name))?.[1].toLowerCase()] ?? null;
export const codeFileName = (title, mode) => fileName(title, (CODE_FILE_ENDS[mode] || CODE_FILE_ENDS.html)[0]);

const ACCEPT = Object.keys(CODE_FILE_MODES).map((k) => `.${k}`).join(',');
export const codeFileHtml = () => `<div class="code-file"><button type="button" data-code-file="open">Open file</button><button type="button" data-code-file="download">Download</button><input type="file" accept="${ACCEPT}" hidden data-code-file-input>`
  + '<div class="code-file-ask" role="alertdialog" aria-label="Replace the code?" hidden><p>Replace the code?</p><button type="button" data-code-file="cancel">Cancel</button><button type="button" data-code-file="replace">Replace</button></div>'
  + '<p class="code-file-note" role="status"></p></div>';

// root: the view. field() gives its textarea; text(f) the field's real text; mode() the Mode a download is named by
// (markdown for a Markdown block); title() the page's title; open(text, mode) puts a file's text in the field as one undo
// step of the page (mode null on a Markdown block).
export function bindCodeFile(root, { field, text, mode, title, open, markdown }) {
  let pending = null;
  const q = (s) => root.querySelector(s);
  const say = (t) => { const n = q('.code-file-note'); if (n) n.textContent = t; };
  const ask = (on) => { const a = q('.code-file-ask'); if (a) a.hidden = !on; if (on) q('[data-code-file="replace"]')?.focus(); };
  const use = (p) => { pending = null; ask(false); open(p.text, markdown() ? null : p.mode); say(`Opened ${p.name}`); };
  root.addEventListener('click', (e) => {
    const k = e.target.closest?.('[data-code-file]')?.dataset.codeFile;
    if (k === 'open') { const input = q('[data-code-file-input]'); input.value = ''; input.click(); }
    if (k === 'download') { const f = field(); if (f) say(`Downloaded ${saveFile(text(f), codeFileName(title(), mode()), (CODE_FILE_ENDS[mode()] || CODE_FILE_ENDS.html)[1])}`); }
    if (k === 'cancel') { pending = null; ask(false); field()?.focus(); }
    if (k === 'replace' && pending) use(pending);
  });
  root.addEventListener('change', async (e) => {
    const input = e.target.closest?.('[data-code-file-input]'), file = input?.files?.[0];
    if (!file) return;
    const m = modeOfFile(file.name);
    if (!m) { say(`${file.name} is not a code file; nothing changed`); return; }
    if (file.size > CODE_FILE_MAX) { say(`${file.name} is over 1 MB; nothing changed`); return; }
    let t = '';
    try { t = await file.text(); } catch { t = '\0'; }
    // Binary files hold NUL bytes or bytes that are not UTF-8; a code file holds neither.
    if (/[\0�]/.test(t)) { say(`${file.name} is not a text file; nothing changed`); return; }
    const p = { name: file.name, text: t.replace(/^﻿/, '').replace(/\r\n?/g, '\n'), mode: m };
    const f = field();
    if (f && text(f).trim()) { pending = p; say(''); ask(true); } else use(p);
  });
}
