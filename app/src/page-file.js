// Download Page File and Open Page File (the developer menu, #dev-pop). Download writes the open page's model, the same JSON
// the editor keeps in this browser (editor.js persist), to <page-title>.json. Open reads such a file back: a model whose
// sections each hold a blocks list replaces the page as one undo step and stays unsaved until Save; anything else is refused
// with a note under the buttons and changes nothing.

// A file name from the page title, as Export HTML names its file: lower case, letters and digits of any script kept (é, ü,
// 東), each run of other characters one dash (so / \ : * ? " < > | go), "page" when nothing is left.
export const fileName = (title, ext) => `${String(title || '').normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '') || 'page'}.${ext}`;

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

// read(): the open model, any open edit closed first. replace(next): next becomes the page as one undo step.
// told(text): the editor's own note of what happened.
export function bindPageFile({ read, replace, told }) {
  const input = document.getElementById('page-file-input');
  const out = document.getElementById('page-file-note');
  const say = (text) => { out.textContent = text; told(text); };
  document.getElementById('page-download').addEventListener('click', () => {
    const m = read();
    say(`Downloaded ${saveFile(JSON.stringify(m), fileName(m.title, 'json'), 'application/json')}`);
  });
  document.getElementById('page-open').addEventListener('click', () => { input.value = ''; input.click(); });
  input.addEventListener('change', async () => {
    const file = input.files?.[0];
    if (!file) return;
    let next = null;
    try { next = JSON.parse(await file.text()); } catch { next = null; }
    if (!isPageModel(next)) { say(`${file.name} is not a page file; nothing changed`); return; }
    replace(next);
    say(`Opened ${file.name}`);
  });
}
