// Chart's Import / Export tab, two file buttons under the Chart Data box. Open .csv file reads a chosen file into the box,
// as if typed, so Update (with its Are You Sure?) makes it the data; a file over 1 MB or not text is refused with a note
// under the box, the box left as it was. Download .csv saves the chart's data, as the box writes it, to <title or chart>.csv,
// after a UTF-8 byte order mark: without one, Excel reads a .csv in the old local code page and Zürich shows as ZÃ¼rich.
// Open .csv drops that mark again, so a downloaded file opens back to the same data.
import { chartCsv } from './dialogs.js';
import { fileName, saveFile } from './page-file.js';

export const CSV_MAX = 1024 * 1024;

export const csvDownloadText = (data) => `\uFEFF${chartCsv(data)}`;

// Preserve original line endings in the unchanged runs between disjoint edits. Bound the work for a large paste.
function unchangedReturns(before, after, source) {
  const width = after.length + 1;
  if (!source.includes('\r') || !after.includes('\n') || (before.length + 1) * width > 4_000_000) return after;
  const lengths = new Uint32Array((before.length + 1) * width);
  for (let i = before.length - 1; i >= 0; i--) {
    for (let j = after.length - 1; j >= 0; j--) {
      const at = i * width + j;
      lengths[at] = before[i] === after[j] ? lengths[at + width + 1] + 1 : Math.max(lengths[at + width], lengths[at + 1]);
    }
  }
  const parts = [];
  let i = 0, j = 0, copied = 0;
  while (i < before.length && j < after.length) {
    if (before[i] === after[j]) {
      const from = i, to = j;
      do { i++; j++; } while (i < before.length && j < after.length && before[i] === after[j]);
      // A matching newline by itself cannot distinguish a retained break from a newly typed one.
      if (i - from > 1) {
        parts.push(after.slice(copied, to), source.slice(from, i));
        copied = j;
      }
    } else if (lengths[(i + 1) * width + j] >= lengths[i * width + j + 1]) i++;
    else j++;
  }
  return parts.join('') + after.slice(copied);
}

function restoreReturns(before, after, source) {
  if (source === before) return after;
  let start = 0, oldEnd = before.length, newEnd = after.length;
  while (start < oldEnd && start < newEnd && before[start] === after[start]) start++;
  while (oldEnd > start && newEnd > start && before[oldEnd - 1] === after[newEnd - 1]) { oldEnd--; newEnd--; }
  const middle = unchangedReturns(before.slice(start, oldEnd), after.slice(start, newEnd), source.slice(start, oldEnd));
  return source.slice(0, start) + middle + source.slice(oldEnd);
}

// The source and textarea have the same length after CRLF folding. Track standalone CR across edits to the same box.
const openedText = new WeakMap();
export const chartCsvInput = (area) => {
  const value = area.value, opened = openedText.get(area);
  if (!opened) return value;
  if (value !== opened.visible) {
    opened.source = value === opened.originalVisible ? opened.originalSource : restoreReturns(opened.visible, value, opened.source);
    opened.visible = value;
  }
  // Encode a logical CR followed by a logical LF so the CSV reader's CRLF folding preserves both.
  return opened.source.replace(/\r\n/g, '\r\r\n');
};

// read() gives the open Chart ({ title, data }, as chartOf) or null. save is saveFile; a check hands its own.
export function bindChartCsvFile(dialogEl, read, save = saveFile) {
  let revision = 0;
  const say = (text) => { const n = dialogEl.querySelector('[data-dl-note]'); if (n) n.textContent = text; };
  dialogEl.addEventListener('input', (e) => {
    const area = e.target.closest?.('[data-dl-area]');
    if (area) { revision++; chartCsvInput(area); }
  });
  dialogEl.addEventListener('click', (e) => {
    const open = e.target.closest?.('[data-dl-action="csv-open"]');
    if (open && !open.disabled) {
      const input = dialogEl.querySelector('[data-dl-file="csv-open"]');
      if (input) { input.value = ''; input.click(); }
      return;
    }
    const down = e.target.closest?.('[data-dl-action="csv-download"]');
    if (down && !down.disabled) {
      const c = read();
      if (c) say(`Downloaded ${save(csvDownloadText(c.data), fileName(c.title || 'chart', 'csv'), 'text/csv')}`);
    }
  });
  dialogEl.addEventListener('change', async (e) => {
    const input = e.target.closest?.('[data-dl-file="csv-open"]'), file = input?.files?.[0];
    if (!file) return;
    const ticket = ++revision;
    if (file.size > CSV_MAX) { say(`${file.name} is over 1 MB; nothing changed`); return; }
    const area = dialogEl.querySelector('[data-dl-area]');
    if (!area) return;
    const original = area.value;
    let text;
    try { text = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer()); } catch {}
    if (ticket !== revision || dialogEl.hidden || area !== dialogEl.querySelector('[data-dl-area]') || area.value !== original) return;
    if (text == null || text.includes('\0')) { say(`${file.name} is not a text file; nothing changed`); return; }
    const source = text.replace(/[\r\n]+$/, '').replace(/\r\n/g, '\n'), visible = source.replace(/\r/g, '\n');
    openedText.set(area, { source, visible, originalSource: source, originalVisible: visible });
    area.value = visible;
    area.dispatchEvent(new Event('input', { bubbles: true }));
    say(`Opened ${file.name}; press Update to use it`);
  });
}
