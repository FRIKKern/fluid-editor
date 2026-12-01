// Download Page File and Open Page File (the developer menu, #dev-pop). Download writes the open page's model, the same JSON
// the editor keeps in this browser (editor.js persist), to <page-title>.json. Open reads such a file back: a model whose
// sections each hold a blocks list replaces the page as one undo step and stays unsaved until Save; anything else is refused
// with a note under the buttons and changes nothing. A .json file dropped on the window or the canvas opens the same way.

// A file name from the page title, as Export HTML names its file: lower case, letters, their vowel signs and digits of any
// script kept (é, ü, 東, हिन्दी), each run of other characters one dash (so / \ : * ? " < > | go), "page" when nothing is left.
export const fileName = (title, ext) => `${String(title || '').normalize('NFC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '') || 'page'}.${ext}`;

// The browser saves text as a file named name; returns the name.
export function saveFile(text, name, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  return name;
}

const isObject = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
// A page model: at least one section, each with an id, its rows and a blocks list, each block with an id and both layouts.
export const isPageModel = (m) => isObject(m) && Array.isArray(m.sections) && m.sections.length > 0
  && m.sections.every((s) => isObject(s) && typeof s.id === 'string' && isObject(s.rows) && Array.isArray(s.blocks)
    && s.blocks.every((b) => isObject(b) && typeof b.id === 'string' && Array.isArray(b.layout?.desktop?.area) && Array.isArray(b.layout?.mobile?.area)));

// A drag or drop whose first file is a page file: application/json, or a .json name once dropped (a drag shows the
// type only). A drop mixing kinds goes by its first file; pictures stay picture-drop.js's.
export function isPageDrop(e) {
  const dt = e.dataTransfer, f = dt?.files?.[0];
  if (f) return f.type === 'application/json' || /\.json$/i.test(f.name);
  const it = [...(dt?.items || [])].find((i) => i.kind === 'file');
  return !!it && it.type === 'application/json';
}

// read(): the open model, any open edit closed first. replace(next): next becomes the page as one undo step.
// told(text): the editor's own note of what happened. Returns watch(doc): the canvas frame's document takes a dropped
// page file as the window does.
export function bindPageFile({ read, replace, told }) {
  const input = document.getElementById('page-file-input');
  const out = document.getElementById('page-file-note');
  const say = (text) => { out.textContent = text; told(text); };
  document.getElementById('page-download').addEventListener('click', () => {
    const m = read();
    say(`Downloaded ${saveFile(JSON.stringify(m), fileName(m.title, 'json'), 'application/json')}`);
  });
  // Open Page File and a dropped page file: a page model replaces the page, anything else is refused.
  const open = async (file) => {
    let next = null;
    try { next = JSON.parse(await file.text()); } catch { next = null; }
    if (!isPageModel(next)) { say(`${file.name} is not a page file; nothing changed`); return; }
    replace(next);
    say(`Opened ${file.name}`);
  };
  document.getElementById('page-open').addEventListener('click', () => { input.value = ''; input.click(); });
  input.addEventListener('change', () => { const file = input.files?.[0]; if (file) open(file); });
  // The full-window layer while a page file is dragged over the window or the canvas; gone a moment after the last dragover.
  const layer = document.createElement('div');
  layer.className = 'page-drop-layer'; layer.hidden = true; layer.textContent = 'Drop to open this page file';
  document.body.append(layer);
  let gone = 0;
  const show = (on) => { clearTimeout(gone); layer.hidden = !on; if (on) gone = setTimeout(() => { layer.hidden = true; }, 200); };
  const watch = (doc) => {
    doc.addEventListener('dragover', (e) => {
      if (!isPageDrop(e)) return;
      e.preventDefault(); // else the browser opens the file in place of the editor
      e.dataTransfer.dropEffect = 'copy';
      show(true);
    });
    doc.addEventListener('drop', (e) => {
      if (!isPageDrop(e)) return;
      e.preventDefault();
      show(false);
      const file = e.dataTransfer.files?.[0];
      if (file) open(file);
    });
  };
  watch(document);
  return watch;
}
