// Download the current editor model as JSON and reopen it through the picker or by dropping it onto the canvas.
// The same writer and loader serve Pages, Export, Find an action and the developer menu.

import { stylesMarkup } from './styles-file.js';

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
// Ids are letters, digits, _ and -, as the editor makes them: the page writes them into attributes and into CSS
// selectors inside style elements (data-section-id, id="block-…", .fe-block-…), where a '"' or '<' would end them.
const ID = /^[\w-]+$/;
const idOk = (v) => (typeof v === 'string' || typeof v === 'number') && ID.test(String(v));
const blockIdsOk = (b) => isObject(b) && idOk(b.id) && (b.children == null || (Array.isArray(b.children) && b.children.every(blockIdsOk)));
const sectionIdsOk = (s) => isObject(s) && idOk(s.id) && Array.isArray(s.blocks) && s.blocks.every(blockIdsOk);
// A page has sections with rows and blocks, and each block has both layouts. A versioned page can also be empty.
// Section, footer, block and child ids must be plain, and site styles must have no markup.
export const isPageModel = (m) => isObject(m) && Array.isArray(m.sections) && (m.sections.length > 0 || m.version === 1)
  && m.sections.every((s) => isObject(s) && typeof s.id === 'string' && isObject(s.rows) && Array.isArray(s.blocks)
    && s.blocks.every((b) => isObject(b) && typeof b.id === 'string' && Array.isArray(b.layout?.desktop?.area) && Array.isArray(b.layout?.mobile?.area)))
  && m.sections.every(sectionIdsOk) && (m.footer == null || (Array.isArray(m.footer) && m.footer.every(sectionIdsOk)))
  && !stylesMarkup(m.siteStyles);

// A drag or drop whose first file is a page file: application/json, or a .json name once dropped (a drag shows the
// type only). A drop mixing kinds goes by its first file; pictures stay picture-drop.js's.
export function isPageDrop(e) {
  const dt = e.dataTransfer, f = dt?.files?.[0];
  if (f) return f.type === 'application/json' || /\.json$/i.test(f.name);
  const it = [...(dt?.items || [])].find((i) => i.kind === 'file');
  return !!it && it.type === 'application/json';
}

// replace(next, opened, failed) asks about unsaved edits and calls opened only after the swap. told is the editor's note;
// report also shows the result in the author-facing shell.
export function bindPageFile({ read, replace, told, report }) {
  const input = document.getElementById('page-file-input');
  const out = document.getElementById('page-file-note');
  const say = (text, show) => { out.textContent = text; told(text); show?.(text); };
  const download = () => {
    const model = read();
    return saveFile(JSON.stringify(model), fileName(model.title, 'json'), 'application/json');
  };
  document.getElementById('page-download').addEventListener('click', () => say(`Downloaded ${download()}`));

  let request = 0, back, picked;
  const pick = (options = {}) => {
    request++;
    ({ back, picked } = options);
    input.value = '';
    input.click();
  };
  const open = async (file) => {
    const id = ++request;
    let next, isPage = false;
    try {
      next = JSON.parse(await file.text());
      isPage = isPageModel(next);
    } catch {}
    if (id !== request) return;
    const failed = () => say(`${file.name} is not a page file. Nothing changed.`, report.failed);
    if (!isPage) { failed(); return; }
    replace(next, () => say(`Opened ${file.name}`, report.saved), failed);
  };
  document.getElementById('page-open').addEventListener('click', () => {
    const from = document.activeElement;
    pick({ back: () => from?.focus({ preventScroll: true }) });
  });
  input.addEventListener('cancel', () => {
    const restore = back;
    back = picked = undefined;
    restore?.();
  });
  input.addEventListener('change', () => {
    const file = input.files?.[0], close = picked;
    back = picked = undefined;
    if (!file) return;
    close?.();
    open(file);
  });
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
  return { download, pick, watch };
}
