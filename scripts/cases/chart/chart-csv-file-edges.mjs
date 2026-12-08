import { bindChartCsvFile } from '../../../app/src/chart-csv-file.js';
import { CHART_TABLE_SCRIPT } from '../../../app/src/chart-table.js';
import { chartCsv, parseCsv } from '../../../app/src/dialogs.js';

export default async ({ is }) => {
  const labels = ["'\u2060\u2063\u2060=North", "'\u2063=North", "'@North", '=May'];
  const header = ['Label', 'Value'];
  const data = [header, ...labels.map((label) => [label, '2']),
    ['  @name', '-1.25e-3'], ['@Mar, "Q1"\nQ2', '+note'], ['\tName', '-text'], ['Toronto \uFFFD', '3']];
  const csv = chartCsv(data);

  const wrap = {
    dataset: { rows: JSON.stringify(data) },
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
  is('the published Download CSV saves the chart rows as typed',
    publishedName === 'sales.csv' && publishedBlob?.type === 'text/csv'
    && new TextDecoder('utf-8', { ignoreBOM: true }).decode(await publishedBlob.arrayBuffer()) === csv);

  const note = { textContent: '' }, input = { files: [] };
  const makeArea = () => ({ value: '', events: 0, dispatchEvent() { this.events++; } });
  let area = makeArea(), downloaded;
  const on = {};
  const dialog = {
    hidden: false,
    addEventListener(type, fn) { on[type] = fn; },
    querySelector(selector) { return selector === '[data-dl-area]' ? area : selector === '[data-dl-note]' ? note : null; },
  };
  bindChartCsvFile(dialog, () => ({ title: 'Sales', data }), (text, name) => { downloaded = text; return name; });
  const open = (file) => {
    input.files = [file];
    return on.change({ target: { closest: (sel) => sel === '[data-dl-file="csv-open"]' ? input : null } });
  };
  const valid = 'Label,Value\nToronto \uFFFD,2\nMay,3';
  await open(new File(['\uFEFFLabel,Value\r\nToronto \uFFFD,2\rMay,3\r\n\n'], 'valid.csv'));
  is('Open .csv normalizes line endings and preserves a valid UTF-8 replacement character', area.value === valid && area.events === 1);
  await open(new File([Uint8Array.of(0xc3, 0x28)], 'invalid.csv'));
  is('Open .csv rejects invalid UTF-8 and preserves the previous text',
    area.value === valid && area.events === 1 && note.textContent.startsWith('invalid.csv is not a text file'));
  await open(new File(['Label,Value\nNorth\0,2'], 'nul.csv'));
  is('Open .csv rejects a NUL and preserves the previous text',
    area.value === valid && area.events === 1 && note.textContent.startsWith('nul.csv is not a text file'));
  await open(new File([`\uFEFF\uFEFF${valid}`], 'two-boms.csv'));
  is('Open .csv strips exactly one leading BOM', area.value === `\uFEFF${valid}`);

  for (const label of labels) {
    const external = `Label,Value\n${label},2`;
    await open(new File([`\uFEFF${external}`], 'external.csv'));
    is(`Open .csv preserves the literal external label ${JSON.stringify(label)}`,
      area.value === external && parseCsv(area.value)[1]?.[0] === label);
  }
  on.click({ target: { closest: (sel) => sel === '[data-dl-action="csv-download"]' ? { disabled: false } : null } });
  is('Download .csv saves a BOM followed by the chart rows as typed', downloaded === `\uFEFF${csv}`);
  await open(new File([downloaded], 'sales.csv'));
  is('Download .csv then Open .csv round-trips every label and value',
    area.value === csv && JSON.stringify(parseCsv(area.value)) === JSON.stringify(data));

  const hold = (file) => {
    let release;
    const ready = new Promise((resolve) => { release = resolve; });
    const delayed = { name: file.name, size: file.size, async arrayBuffer() { await ready; return file.arrayBuffer(); } };
    return { pending: open(delayed), release };
  };
  const first = hold(new File(['Old,Value'], 'old.csv'));
  await open(new File(['New,Value'], 'new.csv'));
  first.release();
  await first.pending;
  is('an older file selection cannot overwrite a newer file', area.value === 'New,Value' && note.textContent.startsWith('Opened new.csv'));

  const closed = hold(new File(['Old,Value'], 'old.csv'));
  dialog.hidden = true;
  const beforeClose = area.events;
  closed.release();
  await closed.pending;
  is('an open file cannot change the hidden dialog after it closes',
    area.value === 'New,Value' && area.events === beforeClose && note.textContent.startsWith('Opened new.csv'));
  dialog.hidden = false;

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
