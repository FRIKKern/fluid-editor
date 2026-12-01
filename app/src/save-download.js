// Download an earlier save (ours, not read on the oracle): a row of Save's earlier-saves menu (save-versions.js) has a
// Download button, and Shift+Enter on the row does the same. The page as it was at that save is written as a page file,
// '<page name>-14-32.json', the same JSON Download Page File writes (page-file.js), its pictures put back from the picture
// store (picture-store.js) so Open Page File reads it anywhere. A picture missing from this browser's store is left out
// and counted. Nothing changes the page and there is no undo step. This module reads the kept list itself (the key and
// shape save-versions.js writes) so neither module imports the other.
import { fileName, saveFile } from './page-file.js';
import { fillPictures } from './picture-store.js';

const two = (n) => String(n).padStart(2, '0');
const REF = /store:([0-9a-f]{32})/g;

// 'about-us-14-32.json' for 'About us' saved at 14:32; 'page-14-32.json' with no title.
export function versionFileName(title, at) {
  const d = new Date(at);
  return `${fileName(title, 'json').slice(0, -5)}-${two(d.getHours())}-${two(d.getMinutes())}.json`;
}

// The kept save of time `at` under key, or null. store: local storage, or a stand-in with getItem.
function versionOf(key, at, store) {
  try {
    const list = JSON.parse(store.getItem(`${key}:saves`) || '[]');
    return (Array.isArray(list) && list.find((v) => v?.at === at && v.model?.sections)) || null;
  } catch { return null; }
}

// Writes the save of time `at` as a page file. Resolves { name, text, missing } (missing: pictures left out), or null when
// that save is gone. save(text, name, type) writes the file (saveFile in the browser).
export async function downloadVersion(key, at, title, { store = globalThis.localStorage, save = saveFile } = {}) {
  const v = store && versionOf(key, at, store);
  if (!v) return null;
  const filled = JSON.stringify(await fillPictures(v.model));
  const missing = new Set([...filled.matchAll(REF)].map((x) => x[1])).size;
  const text = missing ? filled.replace(REF, '') : filled;
  const name = versionFileName(title ?? v.model.title, at);
  save(text, name, 'application/json');
  return { name, text, missing };
}
