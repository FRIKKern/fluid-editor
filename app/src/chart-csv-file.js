// Chart's Import / Export tab, two file buttons under the Chart Data box. Open .csv file reads a chosen file into the box,
// as if typed, so Update (with its Are You Sure?) makes it the data; a file over 1 MB or not text is refused with a note
// under the box, the box left as it was. Download .csv saves the chart's data, as the box writes it, to <title or chart>.csv,
// after a UTF-8 byte order mark: without one, Excel reads a .csv in the old local code page and Zürich shows as ZÃ¼rich.
// Open .csv drops that mark and decodes the download's cell guards.
import { chartCsv, csvCell } from './dialogs.js';
import { delimitedRows, textRecords } from './chart-import-tables.js';
import { fileName, saveFile } from './page-file.js';

export const CSV_MAX = 1024 * 1024;
const UTF8_BOM = '\uFEFF';

// The apostrophe keeps formulas inert in spreadsheets. Two word joiners around the invisible separator identify
// the chart's guard. A literal apostrophe followed by just the separator remains ordinary CSV content.
// Escape this full prefix with a second copy so a literal guard can round-trip as well.
const CSV_GUARD = "'\u2060\u2063\u2060";
const needsCsvGuard = (text) => {
  const signedNumber = /^[+-](?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i;
  return text.startsWith(CSV_GUARD) || /^[\t\r\n]/.test(text)
    || (/^[=+\-@＝＋－＠]/.test(text.trimStart()) && !signedNumber.test(text.trim()));
};
export const csvDownloadText = (data) => UTF8_BOM + chartCsv(data.map((row) => row.map((cell) => {
  const text = String(cell ?? '');
  return needsCsvGuard(text) ? CSV_GUARD + text : text;
})));

// The published page embeds this serializer as source and uses the same guard as the editor.
export const CSV_DOWNLOAD_SOURCE = `(() => {
  const UTF8_BOM = ${JSON.stringify(UTF8_BOM)}, CSV_GUARD = ${JSON.stringify(CSV_GUARD)}, needsCsvGuard = ${needsCsvGuard};
  const csvCell = ${csvCell}, chartCsv = ${chartCsv};
  return ${csvDownloadText};
})()`;

const decodeCsvGuards = (text) => {
  const hasBom = text.startsWith(UTF8_BOM);
  const csv = (hasBom ? text.slice(1) : text).replace(/\r\n?/g, '\n').replace(/\n+$/, '');
  if (!hasBom || !csv.includes(CSV_GUARD)) return csv;
  const rows = delimitedRows(textRecords(csv, ','), ',').map((row) => row.map((cell) => {
    if (!cell.startsWith(CSV_GUARD)) return cell;
    const value = cell.slice(CSV_GUARD.length);
    return needsCsvGuard(value) ? value : cell;
  }));
  // Require the chart's exact serialization as well as the guard prefix before decoding.
  return csvDownloadText(rows) === UTF8_BOM + csv ? chartCsv(rows) : csv;
};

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
    try { text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(await file.arrayBuffer()); } catch {}
    if (ticket !== latest || area !== dialogEl.querySelector('[data-dl-area]') || area.value !== original) return;
    if (text == null || text.includes('\0')) { say(`${file.name} is not a text file; nothing changed`); return; }
    area.value = decodeCsvGuards(text);
    area.dispatchEvent(new Event('input', { bubbles: true }));
    say(`Opened ${file.name}; press Update to use it`);
  });
}
