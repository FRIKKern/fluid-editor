// Chart's Import / Export tab, two file buttons under the Chart Data box. Open .csv file reads a chosen file into the box,
// as if typed, so Update (with its Are You Sure?) makes it the data; a file over 1 MB or not text is refused with a note
// under the box, the box left as it was. Download .csv saves the chart's data, as the box writes it, to <title or chart>.csv.
import { chartCsv } from './dialogs.js';
import { fileName, saveFile } from './page-file.js';

export const CSV_MAX = 1024 * 1024;

// Download .csv starts with a UTF-8 byte order mark: a spreadsheet reads a .csv without one in the old local code page,
// so Zürich would come out ZÃ¼rich. Open .csv drops it again (csvOpenText), so a download opened back reads the same.
export const csvDownloadText = (data) => `\uFEFF${chartCsv(data)}`;
export const csvOpenText = (text) => text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').replace(/\n+$/, '');

// read() gives the open Chart ({ title, data }, as chartOf) or null.
export function bindChartCsvFile(dialogEl, read) {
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
      if (c) say(`Downloaded ${saveFile(csvDownloadText(c.data), fileName(c.title || 'chart', 'csv'), 'text/csv')}`);
    }
  });
  dialogEl.addEventListener('change', async (e) => {
    const input = e.target.closest?.('[data-dl-file="csv-open"]'), file = input?.files?.[0];
    if (!file) return;
    if (file.size > CSV_MAX) { say(`${file.name} is over 1 MB; nothing changed`); return; }
    let text = '';
    try { text = await file.text(); } catch { text = '\0'; }
    // Binary files hold NUL bytes or bytes that are not UTF-8; a .csv holds neither.
    if (/[\0�]/.test(text)) { say(`${file.name} is not a text file; nothing changed`); return; }
    const area = dialogEl.querySelector('[data-dl-area]');
    if (!area) return;
    area.value = csvOpenText(text);
    area.dispatchEvent(new Event('input', { bubbles: true }));
    say(`Opened ${file.name}; press Update to use it`);
  });
}
