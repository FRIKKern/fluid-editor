import { bindChartCsvFile, chartCsvInput } from '../../../app/src/chart-csv-file.js';
import { readHtmlTable, tableKindOf } from '../../../app/src/chart-import-tables.js';
import { CHART_TABLE_SCRIPT } from '../../../app/src/chart-table.js';
import { chartCsv, dialogHtml, parseCsv } from '../../../app/src/dialogs.js';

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
  let area = makeArea(), downloaded, savedRows = data;
  const on = {};
  const dialog = {
    hidden: false,
    addEventListener(type, fn) { on[type] = fn; },
    querySelector(selector) { return selector === '[data-dl-area]' ? area : selector === '[data-dl-note]' ? note : null; },
  };
  bindChartCsvFile(dialog, () => ({ title: 'Sales', data: savedRows }), (text, name) => { downloaded = text; return name; });
  const download = () => on.click({ target: { closest: (sel) => sel === '[data-dl-action="csv-download"]' ? { disabled: false } : null } });
  const update = () => parseCsv(chartCsvInput(area));
  const replace = (start, end, text, inputType) => {
    area.selectionStart = start;
    area.selectionEnd = end;
    on.beforeinput({ target: area, inputType });
    area.value = area.value.slice(0, start) + text + area.value.slice(end);
    area.selectionStart = area.selectionEnd = start + text.length;
    on.input({ target: area, inputType });
  };
  const history = (inputType, value) => {
    on.beforeinput({ target: area, inputType });
    area.value = value;
    on.input({ target: area, inputType });
  };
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
  download();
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

  // External CRLF is one LF. A preceding standalone CR makes the run two logical breaks.
  const repeatedBreaks = 'Label,Value\n"North\r\r\nEast",4\n"West\r\r\r\n\nEnd",5';
  const repeatedRows = [header, ['North\r\nEast', '4'], ['West\r\r\n\nEnd', '5']];
  await open(new File([repeatedBreaks], 'adjacent.csv'));
  let stable = true;
  for (let i = 0; i < 3; i++) {
    savedRows = update();
    download();
    stable &&= JSON.stringify(savedRows) === JSON.stringify(repeatedRows) && downloaded === `\uFEFF${repeatedBreaks}`;
    await open(new File([downloaded], 'adjacent.csv'));
  }
  is('repeated Open, Update and Download cycles preserve adjacent CR and LF without adding breaks', stable);
  is('Export then Update also keeps consecutive standalone CR and LF',
    JSON.stringify(parseCsv(chartCsv(repeatedRows))) === JSON.stringify(repeatedRows));

  const importHtml = dialogHtml({ type: 'shape', label: 'Chart', chartData: repeatedRows }, 'Import / Export');
  const encoded = /<textarea [^>]+>([\s\S]*?)<\/textarea>/.exec(importHtml)?.[1] ?? '';
  is('the import box escapes stored CRs before HTML can normalize them', encoded.includes('North&#13;&#13;\nEast'));
  area = makeArea();
  area.defaultValue = encoded.replaceAll('&#13;', '\r').replaceAll('&quot;', '"');
  area.value = area.defaultValue;
  replace(area.value.indexOf('East'), area.value.indexOf('East') + 4, 'Lake', 'insertText');
  is('editing an existing chart in the import box preserves stored adjacent breaks',
    update()[1]?.[0] === 'North\r\nLake' && update()[2]?.[0] === 'West\r\r\n\nEnd');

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
    ['a fragment after a comment containing a table', `<!-- ignored,	${ignored} -->${table}`],
    ['an indented wrapped table with a comma in its attribute', `<div title="May, June">
	${table}
</div> Copied, sheet 1`],
    ['a fragment after style and script text containing tables', `<style>/* ${ignored} */</style><script>const sample = '${ignored}'</script>${table}`],
  ]) {
    is(`Update reads HTML from ${name}`,
      tableKindOf(html) === 'html' && JSON.stringify(parseCsv(html)) === JSON.stringify(htmlRows)
      && JSON.stringify(readHtmlTable(html)) === JSON.stringify(htmlRows));
  }
  const markupCells = [['<table><tr><td>North</td></tr></table>', '<value>']];
  is('Update preserves a row starting with a table-shaped CSV cell',
    JSON.stringify(parseCsv(chartCsv(markupCells))) === JSON.stringify(markupCells));
  for (const tableCell of [ignored, ignored.replace('<table>', '<table title="May, June">'), `<div>${table}</div>`]) {
    const rows = [['<b>Label</b>', tableCell], ['North', '4'], ['Other', '<unknown>']];
    const text = chartCsv(rows);
    is('Update keeps CSV rows with a complete HTML table in the second cell',
      tableKindOf(text) === 'csv' && JSON.stringify(parseCsv(text)) === JSON.stringify(rows));
  }

  for (const tableCell of [ignored, `<div>${ignored}</div>`]) {
    for (const rows of [
      [['<b>Label</b>', tableCell], ['North', '4'], ['Other', '<unknown>']],
      [['<b></b>', tableCell], ['North', '4'], ['Other', '<unknown>']],
      [[tableCell, '<b>Value</b>'], ['North', '4'], ['Other', '<unknown>']],
    ]) {
      const tsv = rows.map((row) => row.join('\t')).join('\n');
      is('Update keeps all tab-delimited rows surrounding a wrapped or unwrapped table',
        tableKindOf(tsv) === 'tab' && JSON.stringify(parseCsv(tsv)) === JSON.stringify(rows));
    }
  }
  const quotedTsv = 'Label\tValue\n"North\rEast"\t4\n"May\r\nJune\tJuly"\t5\nOther\t6';
  const quotedRows = [header, ['North\rEast', '4'], ['May\nJune\tJuly', '5'], ['Other', '6']];
  is('TSV detection counts separators outside quoted standalone CR, CRLF and tab characters',
    tableKindOf(quotedTsv) === 'tab' && JSON.stringify(parseCsv(quotedTsv)) === JSON.stringify(quotedRows));
  await open(new File([quotedTsv], 'quoted.tsv'));
  is('Open and Update keep quoted standalone CR in a TSV row', JSON.stringify(update()) === JSON.stringify(quotedRows));

  const duplicateText = 'Label,Value\n"North\rEast",4\n"North\nEast",4\nOther,5';
  await open(new File([duplicateText], 'duplicates.csv'));
  const duplicates = area.value, firstRow = duplicates.indexOf('"North'), secondRow = duplicates.indexOf('"North', firstRow + 1);
  replace(firstRow, secondRow, '', 'deleteByCut');
  const oneRow = area.value;
  is('cutting the first of two identical-looking rows leaves the second row’s LF', update()[1]?.[0] === 'North\nEast');
  replace(area.value.length - 1, area.value.length, '6', 'insertText');
  const oneRowEdited = area.value;
  history('historyUndo', oneRow);
  is('undo to a text with one row keeps its original LF', update()[1]?.[0] === 'North\nEast' && update()[2]?.[1] === '5');
  history('historyUndo', duplicates);
  is('undo restores each duplicate row’s own break', update()[1]?.[0] === 'North\rEast' && update()[2]?.[0] === 'North\nEast');
  history('historyRedo', oneRow);
  history('historyRedo', oneRowEdited);
  is('redo preserves the surviving row’s LF through an intermediate edit', update()[1]?.[0] === 'North\nEast' && update()[2]?.[1] === '6');

  await open(new File([duplicateText], 'duplicates.csv'));
  const breakAt = area.value.indexOf('North') + 'North'.length;
  replace(breakAt, breakAt + 1, '\n', 'insertFromPaste');
  is('pasting over a CR with LF drops it even when the visible text is identical', update()[1]?.[0] === 'North\nEast');
  history('historyUndo', duplicates);
  is('undo of a visually identical paste restores the previous CR', update()[1]?.[0] === 'North\rEast');
  history('historyRedo', duplicates);
  is('redo of a visually identical paste restores the pasted LF', update()[1]?.[0] === 'North\nEast');
  history('historyUndo', duplicates);
  replace(0, area.value.length, duplicates.replace('Other,5', 'Other,7'), 'insertFromPaste');
  is('a full LF-only paste drops old CRs even when most of the text matches', update()[1]?.[0] === 'North\nEast' && update()[3]?.[1] === '7');

  await open(new File([duplicateText], 'duplicates.csv'));
  replace(area.value.length - 1, area.value.length, '6', 'insertText');
  const intermediate = area.value;
  replace(0, area.value.length, duplicates, 'insertFromPaste');
  is('a full paste matching the originally opened text does not recover the original CR', update()[1]?.[0] === 'North\nEast');
  history('historyUndo', intermediate);
  is('undo of a full paste recovers the CR from an intermediate edit', update()[1]?.[0] === 'North\rEast' && update()[3]?.[1] === '6');
  history('historyRedo', duplicates);
  is('redo of a full paste keeps the replacement’s LF', update()[1]?.[0] === 'North\nEast');

  await open(new File([duplicateText], 'duplicates.csv'));
  const caret = area.value.indexOf('North') + 'North\n'.length;
  area.selectionStart = area.selectionEnd = caret;
  on.beforeinput({ target: area, inputType: 'deleteContentBackward' });
  area.value = area.value.slice(0, caret - 1) + area.value.slice(caret);
  on.input({ target: area, inputType: 'deleteContentBackward' });
  is('a collapsed backward delete removes only the break at the caret', update()[1]?.[0] === 'NorthEast' && update()[2]?.[0] === 'North\nEast');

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
