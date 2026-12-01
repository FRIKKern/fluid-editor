// Download an earlier save (ours, not read on the oracle): the Download button at a row's right end in Save's earlier-saves
// menu (save-versions.js), or Shift+Enter on the row, writes the page as it was at that save to '<page name> 14-32.json', the
// same page file Download Page File writes (page-file.js), its pictures put back from the picture store (picture-store.js),
// so Open Page File reads it anywhere. A picture this browser's store lacks is left out and counted. The page is not touched.
import { fileName, saveFile } from './page-file.js';
import { fillPictures } from './picture-store.js';
import { clockOf } from './save-versions.js';

// 'About us' saved at 14:32 is 'about-us-14-32.json'; no title is 'page-14-32.json'.
export const versionFileName = (title, at) => fileName(`${String(title ?? '').trim() || 'page'} ${clockOf(at).replace(':', '-')}`, 'json');

// The kept save of time `at` under key, written as a page file. store: where the saves are kept (local storage);
// save(text, name, type): the browser's download. Resolves { text, name, missing } (missing: pictures left out), or null
// when that save is gone.
export async function downloadVersion(key, at, title, { store = globalThis.localStorage, save = saveFile } = {}) {
  let list = [];
  try { list = JSON.parse(store?.getItem(`${key}:saves`) || '[]'); } catch { list = []; }
  const v = Array.isArray(list) ? list.find((x) => x?.at === at && x.model?.sections) : null;
  if (!v) return null;
  const gone = new Set();
  const text = JSON.stringify(await fillPictures(v.model)).replace(/store:([0-9a-f]{32})/g, (ref, h) => { gone.add(h); return ''; });
  const name = versionFileName(title, at);
  save(text, name, 'application/json');
  return { text, name, missing: gone.size };
}
