import { bindChartCsvFile, csvDownloadText } from '../../../app/src/chart-csv-file.js';
import { CHART_TABLE_SCRIPT } from '../../../app/src/chart-table.js';
import { chartCsv, parseCsv } from '../../../app/src/dialogs.js';

export default async ({ is }) => {
  const guard = "'\u2060\u2063\u2060";
  const original = [['=Label', 'Value'], ['  @name', '-1.25e-3'], ['Mar, "Q1"', '+note'], ['\tName', '-text']];
  const safe = [[`${guard}=Label`, 'Value'], [`${guard}  @name`, '-1.25e-3'], ['Mar, "Q1"', `${guard}+note`], [`${guard}\tName`, `${guard}-text`]];
  const exported = csvDownloadText(original);
  is('CSV downloads preserve quoting and signed numbers while exporting formula-like cells as text',
    exported.startsWith('\uFEFF') && JSON.stringify(parseCsv(exported.slice(1))) === JSON.stringify(safe));

  const wrap = {
    dataset: { rows: JSON.stringify(original) },
    querySelector: (selector) => selector === 'caption' ? { textContent: 'Sales' } : null,
  };
  let clickPublished, publishedBlob, publishedName;
  const doc = {
    defaultView: {
      Blob,
      MutationObserver: class { observe() {} },
      URL: { createObjectURL(blob) { publishedBlob = blob; return 'blob:test'; } },
      setTimeout() {},
    },
    addEventListener(type, fn) { if (type === 'click') clickPublished = fn; },
    querySelectorAll: () => [],
    contains: () => true,
    createElement: () => ({ click() { publishedName = this.download; } }),
  };
  new Function('document', CHART_TABLE_SCRIPT)(doc);
  clickPublished({ target: { closest: () => ({ dataset: { chartAct: 'csv' }, closest: () => wrap }) } });
  is('the published Download CSV saves the same spreadsheet-safe bytes as editor Download .csv',
    publishedName === 'sales.csv' && publishedBlob?.type === 'text/csv'
    && new TextDecoder('utf-8', { ignoreBOM: true }).decode(await publishedBlob.arrayBuffer()) === exported);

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

  const labels = [['Label', 'Value'], ['@North', '-3'], ["'@North", '+2'], ['@Mar, "Q1"\nQ2', '4'], ["'\u2063@North", '5'], [`${guard}@North`, '6']];
  const labelsCsv = chartCsv(labels);
  await open(new File([csvDownloadText(labels)], 'labels.csv'));
  is('opening a chart download removes only its guards before Update, preserving literal apostrophes and CSV quoting',
    area.value === labelsCsv && JSON.stringify(parseCsv(area.value)) === JSON.stringify(labels));
  const external = "Label,Value\n'@North,2\n\"'=April\",3\n=May,4";
  await open(new File([`\uFEFF${external}`], 'external.csv'));
  is('an ordinary UTF-8 CSV with a BOM keeps its literal apostrophes', area.value === external);
  const reexported = csvDownloadText(parseCsv(area.value));
  is('formula-like labels from external CSVs are protected when downloaded again',
    reexported.split('\n').at(-1) === `${guard}=May,4`);
  const otherDialect = `Label,Value\n"${guard}@North",2`;
  await open(new File([`\uFEFF${otherDialect}`], 'other-dialect.csv'));
  is('a guard-like string in a differently serialized CSV stays literal', area.value === otherDialect);
  const literalGuard = "Label,Value\n'\u2063=North,2";
  await open(new File([`\uFEFF${literalGuard}`], 'literal-guard.csv'));
  is('an external BOM CSV preserves the literal apostrophe and invisible separator through Update',
    area.value === literalGuard && parseCsv(area.value)[1]?.[0] === "'\u2063=North");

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
