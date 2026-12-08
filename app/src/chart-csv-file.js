// Chart's Import / Export tab, two file buttons under the Chart Data box. Open .csv file reads a chosen file into the box,
// as if typed, so Update (with its Are You Sure?) makes it the data; a file over 1 MB or not text is refused with a note
// under the box, the box left as it was. Download .csv saves the chart's data, as the box writes it, to <title or chart>.csv,
// after a UTF-8 byte order mark: without one, Excel reads a .csv in the old local code page and Zürich shows as ZÃ¼rich.
// Open .csv drops that mark again. Download prefixes formula-like text with an apostrophe for spreadsheets.
import { chartCsv } from './dialogs.js';
import { fileName, saveFile } from './page-file.js';

export const CSV_MAX = 1024 * 1024;

const signedNumber = /^[+-](?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i;
const spreadsheetCell = (cell) => {
  const text = String(cell ?? ''), trimmed = text.trimStart();
  return /^[\t\r\n]/.test(text) || (/^[=+\-@＝＋－＠]/.test(trimmed) && !signedNumber.test(trimmed.trimEnd())) ? `'${text}` : text;
};
export const csvDownloadText = (data) => `\uFEFF${chartCsv(data.map((row) => row.map(spreadsheetCell)))}`;

// read() gives the open Chart ({ title, data }, as chartOf) or null. save is saveFile; a check hands its own.
export function bindChartCsvFile(dialogEl, read, save = saveFile) {
  let latest = 0;
  const say = (text) => { const n = dialogEl.querySelector('[data-dl-note]'); if (n) n.textContent = text; };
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
    const ticket = ++latest;
    if (file.size > CSV_MAX) { say(`${file.name} is over 1 MB; nothing changed`); return; }
    const area = dialogEl.querySelector('[data-dl-area]');
    if (!area) return;
    const original = area.value;
    let text;
    try { text = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer()); } catch {}
    if (ticket !== latest || area !== dialogEl.querySelector('[data-dl-area]') || area.value !== original) return;
    if (text == null || text.includes('\0')) { say(`${file.name} is not a text file; nothing changed`); return; }
    area.value = text.replace(/\r\n?/g, '\n').replace(/\n+$/, '');
    area.dispatchEvent(new Event('input', { bubbles: true }));
    say(`Opened ${file.name}; press Update to use it`);
  });
}
