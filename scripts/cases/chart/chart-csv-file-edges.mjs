import { bindChartCsvFile, chartCsvInput } from '../../../app/src/chart-csv-file.js';
import { readHtmlTable, tableKindOf } from '../../../app/src/chart-import-tables.js';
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
  const makeArea = () => ({
    text: '', events: 0,
    get value() { return this.text; },
    set value(value) { this.text = value.replace(/\r\n?/g, '\n'); },
    closest(selector) { return selector === '[data-dl-area]' ? this : null; },
    dispatchEvent(event) { this.events++; on[event.type]?.({ target: this }); },
  });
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

  const lineEnds = 'Label,Value\r\n"North\rEast",4\r"South\r\nWest",5\n"North\r\r\nWest",6\r\n';
  const lineRows = [header, ['North\rEast', '4'], ['South\nWest', '5'], ['North\r\nWest', '6']];
  await open(new File([lineEnds], 'line-ends.csv'));
  is('Open .csv and Update normalize CRLF while preserving standalone CR inside quoted cells',
    area.value === 'Label,Value\n"North\nEast",4\n"South\nWest",5\n"North\n\nWest",6'
    && JSON.stringify(parseCsv(chartCsvInput(area))) === JSON.stringify(lineRows));

  const literalMarkup = [header, ['North<table>', '2'], ['<table><tr><td>North</td></tr></table>', '2']];
  await open(new File([`\uFEFF${chartCsv(literalMarkup)}`], 'sales.csv'));
  is('Open .csv and Update round-trip literal table markup',
    JSON.stringify(parseCsv(chartCsvInput(area))) === JSON.stringify(literalMarkup));

  const table = '<table><tr><th>Label</th><th>Value</th></tr><tr><td>North</td><td>2</td></tr></table>';
  const htmlRows = [header, ['North', '2']];
  const ignored = '<table><tr><td>Ignore</td></tr></table>';
  for (const [name, html] of [
    ['a clipboard document', `<html><body>${table}</body></html>`],
    ['a fragment followed by plain text', `${table} Copied from Reports, sheet 1`],
    ['a fragment after a comment containing a table', `<!-- ${ignored} -->${table}`],
    ['a fragment after style and script text containing tables', `<style>/* ${ignored} */</style><script>const sample = '${ignored}'</script>${table}`],
  ]) {
    is(`Update reads HTML from ${name}`,
      tableKindOf(html) === 'html' && JSON.stringify(parseCsv(html)) === JSON.stringify(htmlRows)
      && JSON.stringify(readHtmlTable(html)) === JSON.stringify(htmlRows));
  }
  const markupCells = [['<table><tr><td>North</td></tr></table>', '<value>']];
  is('Update preserves a row starting with a table-shaped CSV cell',
    JSON.stringify(parseCsv(chartCsv(markupCells))) === JSON.stringify(markupCells));
  for (const tableCell of [ignored, ignored.replace('<table>', '<table title="May, June">')]) {
    const rows = [['<b>Label</b>', tableCell], ['North', '4'], ['Other', '<unknown>']];
    const text = chartCsv(rows);
    is('Update keeps CSV rows with a complete HTML table in the second cell',
      tableKindOf(text) === 'csv' && JSON.stringify(parseCsv(text)) === JSON.stringify(rows));
  }

  await open(new File(['Label,Value\r\n"North\rEast",4\r\nOther,5'], 'edits.csv'));
  const originalText = area.value;
  area.value = originalText.replace('Other,5', 'Other,6');
  on.input({ target: area, inputType: 'insertText' });
  is('Update retains standalone CR in an untouched label after editing another cell',
    JSON.stringify(parseCsv(chartCsvInput(area))) === JSON.stringify([header, ['North\rEast', '4'], ['Other', '6']]));
  area.value = area.value.replace('Label,Value', 'Region,Count').replace('Other,6', 'Other,7');
  is('Update retains unchanged standalone CR between disjoint edits',
    JSON.stringify(parseCsv(chartCsvInput(area))) === JSON.stringify([['Region', 'Count'], ['North\rEast', '4'], ['Other', '7']]));
  area.value = area.value.replace('East', '\nEast');
  is('an LF inserted next to a retained CR stays a separate line break',
    parseCsv(chartCsvInput(area))[1]?.[0] === 'North\r\nEast');
  area.value = originalText;
  on.input({ target: area, inputType: 'historyUndo' });
  is('undoing edits back to the opened text recovers the file’s line breaks',
    JSON.stringify(parseCsv(chartCsvInput(area))) === JSON.stringify([header, ['North\rEast', '4'], ['Other', '5']]));
  await open(new File(['Label,Value\n"North\rEast",2'], 'edits.csv'));
  area.value = 'Label,Value\nWest,4';
  is('Update reads the edited textarea after opening a file with carriage returns',
    JSON.stringify(parseCsv(chartCsvInput(area))) === JSON.stringify([header, ['West', '4']]));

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

  const beforeUndo = area.value;
  const undone = hold(new File(['Old,Value'], 'old.csv'));
  area.value = 'A new edit';
  on.input({ target: area, inputType: 'insertText' });
  area.value = beforeUndo;
  on.input({ target: area, inputType: 'historyUndo' });
  undone.release();
  await undone.pending;
  is('an open file cannot overwrite an edit undone to the original text', area.value === beforeUndo && !area.events);
};
