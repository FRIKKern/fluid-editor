// Download an earlier save (ours, not read on the oracle): the Download button at a row's right end in Save's earlier-saves
// menu (save-versions.js), or Shift+Enter on the row, writes the page as it was at that save to '<page name> 14-32.json',
// the same page file Download Page File writes (page-file.js), its pictures put back from the picture store
// (picture-store.js), so Open Page File reads it anywhere. A picture this browser's store lacks is left out and counted.
// Nothing changes the page; no undo step.
import { fileName, saveFile } from './page-file.js';
import { fillPictures } from './picture-store.js';

const two = (n) => String(n).padStart(2, '0');
const REF = /store:[0-9a-f]{32}/g;

// The page file's name: the page's file name with the save's time, 'about-us-14-32.json'; 'page-14-32.json' with no title.
export function versionFileName(title, at) {
  const d = new Date(at);
  return `${fileName(title, 'json').replace(/\.json$/, '')}-${two(d.getHours())}-${two(d.getMinutes())}.json`;
}

// The Download button of row k.
export const downloadButtonHtml = (k) => `<button type="button" class="cm-item save-download" tabindex="-1" data-download="${k}" aria-label="Download this save as a page file" title="Download" style="flex:none;width:32px;height:auto;justify-content:center;padding:0;color:#6b6b6b"><svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M6 1v6.5M3.2 4.8 6 7.6l2.8-2.8M1.5 10.5h9" fill="none" stroke="currentColor" stroke-width="1.4"/></svg></button>`;

// The kept save of time `at` under the page's key, its pictures back, saved as a page file. Resolves { name, text, missing,
// said } (missing: pictures left out; said: the note), or null when that save is gone. store and save stand in for tests.
export async function downloadVersion(key, at, title, { store = globalThis.localStorage, save = saveFile } = {}) {
  let list = [];
  try { list = JSON.parse(store.getItem(`${key}:saves`) || '[]'); } catch { list = []; }
  const v = Array.isArray(list) ? list.find((x) => x?.at === at && x.model?.sections) : null;
  if (!v) return null;
  const filled = JSON.stringify(await fillPictures(v.model)), missing = new Set(filled.match(REF) || []).size;
  const text = missing ? filled.replace(REF, '') : filled, name = versionFileName(title, at);
  save(text, name, 'application/json');
  const said = `Downloaded ${name}${missing ? `; ${missing} picture${missing === 1 ? '' : 's'} not in this browser left out` : ''}`;
  return { name, text, missing, said };
}
