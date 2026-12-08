// Download an earlier save (ours, not read on the oracle): the Download button at the right end of a row in Save's
// earlier-saves menu (save-versions.js), or Shift+Enter on the row, writes the page as it was at that save to
// '<page name> 14-32.json', the same page file Download Page File writes (page-file.js), its pictures put back in from the
// picture store (picture-store.js), so Open Page File reads it anywhere. A picture this browser's store no longer has is
// left out of the file and counted. Nothing changes the page; no undo step.
import { fileName, saveFile } from './page-file.js';
import { fillPictures } from './picture-store.js';
import { readSaves } from './save-pins.js';

const two = (n) => String(n).padStart(2, '0');
// 'About us' saved at 14:32 -> 'about-us-14-32.json'; no title -> 'page-14-32.json'.
export function versionFileName(title, at) {
  const d = new Date(at);
  const base = fileName(title, 'json').slice(0, -5);
  const suffix = `-${two(d.getHours())}-${two(d.getMinutes())}.json`;
  const { read } = new TextEncoder().encodeInto(base, new Uint8Array(255 - suffix.length));
  return base.slice(0, read).replace(/-+$/, '') + suffix;
}

const ARROW = '<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M6 1v7M3 5l3 3 3-3M2 10.5h8" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>';
// The row's Download button, beside its pin button; not a menuitem, so the arrow keys and the rows' order skip it.
export const downloadButtonHtml = (k) => `<button type="button" class="cm-item save-download" tabindex="-1" data-download="${k}" aria-label="Download this save as a page file" title="Download" style="flex:none;width:32px;height:auto;justify-content:center;padding:0;color:#6b6b6b">${ARROW}</button>`;

// The kept save selected by id under key, its pictures back, written as a page file. Resolves { text, name, missing } (missing:
// how many pictures were left out), or null when that save is gone. store, save and fill stand in for a test.
export async function downloadVersion(key, id, title, { store, save = saveFile, fill = fillPictures } = {}) {
  const v = readSaves(key, store).find((x) => x.id === id);
  if (!v) return null;
  const lost = new Set();
  const omitMissing = (value) => value.replace(/(?<![\w-])store:([0-9a-f]{32})(?![\w-])/g, (_, h) => { lost.add(h); return ''; });
  const text = JSON.stringify(await fill(v.model), (_, value) => typeof value === 'string' ? omitMissing(value) : value);
  const name = versionFileName(title ?? v.model.title, v.at);
  save(text, name, 'application/json');
  return { text, name, missing: lost.size };
}
