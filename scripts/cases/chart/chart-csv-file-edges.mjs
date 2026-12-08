import { bindChartCsvFile, csvDownloadText } from '../../../app/src/chart-csv-file.js';
import { parseCsv } from '../../../app/src/dialogs.js';

export default async ({ is }) => {
  const original = [['=Label', 'Value'], ['  @name', '-1.25e-3'], ['Mar, "Q1"', '+note'], ['\tName', '-text']];
  const safe = [["'=Label", 'Value'], ["'  @name", '-1.25e-3'], ['Mar, "Q1"', "'+note"], ["'\tName", "'-text"]];
  const exported = csvDownloadText(original);
  is('CSV downloads preserve quoting and signed numbers while exporting formula-like cells as text',
    exported.startsWith('\uFEFF') && JSON.stringify(parseCsv(exported.slice(1))) === JSON.stringify(safe));

  const note = { textContent: '' }, input = { files: [] };
  const makeArea = () => ({ value: '', events: 0, dispatchEvent() { this.events++; } });
  let area = makeArea(), change;
  const dialog = {
    addEventListener(type, fn) { if (type === 'change') change = fn; },
    querySelector(selector) { return selector === '[data-dl-area]' ? area : selector === '[data-dl-note]' ? note : null; },
  };
  bindChartCsvFile(dialog, () => null);
  const open = (file) => {
    input.files = [file];
    return change({ target: { closest: () => input } });
  };
  await open(new File(['Label,Value\nToronto �,2'], 'valid.csv'));
  is('a valid UTF-8 replacement character in a label survives file import', area.value === 'Label,Value\nToronto �,2' && area.events === 1);
  const expectValid = area.value;
  await open(new File([Uint8Array.of(0xc3, 0x28)], 'invalid.csv'));
  is('changing to an invalid UTF-8 file preserves the valid text', expectValid !== '' && area.value === expectValid && note.textContent.startsWith('invalid.csv is not a text file'));

  const hold = (file) => {
    let release;
    const ready = new Promise((resolve) => { release = resolve; });
    const delayed = { name: file.name, size: file.size, async text() { await ready; return file.text(); }, async arrayBuffer() { await ready; return file.arrayBuffer(); } };
    return { pending: open(delayed), release };
  };
  const first = hold(new File(['Old,Value'], 'old.csv'));
  await open(new File(['New,Value'], 'new.csv'));
  first.release();
  await first.pending;
  is('an older file selection cannot overwrite a newer file', area.value === 'New,Value' && note.textContent.startsWith('Opened new.csv'));

  const previous = hold(new File(['Old,Value'], 'old.csv'));
  area = makeArea();
  area.value = 'Different chart';
  previous.release();
  await previous.pending;
  is('an open file cannot overwrite the import box after the dialog redraws', area.value === 'Different chart' && !area.events);

  const slow = hold(new File(['Old,Value'], 'old.csv'));
  area.value = 'Edited while reading';
  slow.release();
  await slow.pending;
  is('an open file cannot overwrite edits made while it was being read', area.value === 'Edited while reading' && !area.events);
};
