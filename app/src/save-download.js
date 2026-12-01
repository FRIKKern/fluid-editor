// Download an earlier save (ours, not read on the oracle): each row of Save's earlier-saves menu (save-versions.js) has a
// Download button at its right end, and Shift+Enter on a row does the same. The page as it was at that save is written as
// the page file Download Page File writes (page-file.js), named '<page name> 14-32', its pictures put back from this
// browser's picture store (picture-store.js), so Open Page File reads it anywhere. A picture the store lacks is left out
// and the note says how many. Nothing changes the page; no undo step.
import { fileName, saveFile } from './page-file.js';
import { fillPictures } from './picture-store.js';

const two = (n) => String(n).padStart(2, '0');
const REF = /store:([0-9a-f]{32})/g;

// 'about-us-14-32.json': the page file name of the title with the save's time; 'page-14-32.json' with no title.
export function versionFileName(title, at) {
  const d = new Date(at);
  return `${fileName(title, 'json').slice(0, -5)}-${two(d.getHours())}-${two(d.getMinutes())}.json`;
}

// The Download button of row k; data-save so pointing at it previews that save as the row does.
export const downloadButtonHtml = (k) => `<button type="button" class="cm-item save-download" tabindex="-1" data-save="${k}" data-download aria-label="Download this save" title="Download (Shift+Enter)" style="flex:none;width:32px;height:auto;justify-content:center;padding:0;color:#6b6b6b"><svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M6 1v6.5M3 5l3 3 3-3M2 10.5h8" fill="none" stroke="currentColor" stroke-width="1.4"/></svg></button>`;

// Writes the save of time `at` under key as a page file. Resolves { name, text, missing, note }, or null when that save is
// gone. store: where the saves are kept (local storage); save(text, name, type): writes the file (saveFile).
export async function downloadVersion(key, at, title, { store = globalThis.localStorage, save = saveFile } = {}) {
  let list = [];
  try { list = JSON.parse(store.getItem(`${key}:saves`) || '[]'); } catch { list = []; }
  const v = Array.isArray(list) ? list.find((x) => x?.at === at && x.model?.sections) : null;
  if (!v) return null;
  const model = typeof v.model === 'string' ? JSON.parse(v.model) : v.model;
  const filled = JSON.stringify(await fillPictures(model)), gone = new Set();
  const text = filled.replace(REF, (ref, h) => { gone.add(h); return ''; });
  const name = save(text, versionFileName(title, at), 'application/json');
  const missing = gone.size;
  const note = missing ? `Downloaded ${name} without ${missing} picture${missing === 1 ? '' : 's'} missing from this browser` : `Downloaded ${name}`;
  return { name, text, missing, note };
}
