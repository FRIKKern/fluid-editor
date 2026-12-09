import { bindChartCsvFile, chartCsvInput, CSV_MAX } from '../../../app/src/chart-csv-file.js';
import { readHtmlTable, tableKindOf } from '../../../app/src/chart-import-tables.js';
import { CHART_TABLE_SCRIPT } from '../../../app/src/chart-table.js';
import { tableRows } from '../../../app/src/csv-drop.js';
import { chartCsv, dialogHtml, parseCsv } from '../../../app/src/dialogs.js';

const tag = (name, body) => '<' + name + '>' + body + '</' + name.split(' ')[0] + '>';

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
  const downloadPublished = () => clickPublished({ target: { closest: () => ({ dataset: { chartAct: 'csv' }, closest: () => wrap }) } });
  downloadPublished();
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

  for (const [rows, quotedCsv] of [
    [[['Period; region', 'Value'], ['North; East', '5']], '"Period; region",Value\n"North; East",5'],
    [[['| A', 'B |'], ['| C', 'D |']], '"| A","B |"\n"| C","D |"'],
    [[['A | B', 'Value'], ['--- | ---', '5']], '"A | B",Value\n"--- | ---",5'],
  ]) {
    savedRows = rows;
    download();
    await open(new File([downloaded], 'punctuation.csv'));
    is('downloaded CSV preserves semicolons and pipes in ' + JSON.stringify(rows[0]),
      downloaded === `\uFEFF${quotedCsv}` && tableKindOf(area.value) === 'csv'
      && JSON.stringify(update()) === JSON.stringify(rows));
  }

  const markdownField = 'North | East\n--- | ---\nSouth | West';
  const markdownRows = [['Label | name', 'Value'], [markdownField, '5']];
  const oneMarkdownCell = [['A | B\n--- | ---\nC | D']];
  for (const [kind, text, rows] of [
    ['csv', chartCsv(markdownRows), markdownRows],
    ['csv', chartCsv(oneMarkdownCell), oneMarkdownCell],
    ['csv', 'Label | name,Value\n"' + markdownField + '",5', markdownRows],
    ['tab', '"Label | name"\tValue\n"' + markdownField + '"\t5', markdownRows],
    ['semicolon', '"Label | name";Value\n"' + markdownField + '";5', markdownRows],
  ]) {
    is('a Markdown rule inside a quoted cell preserves ' + JSON.stringify(text) + ' as ' + kind,
      tableKindOf(text) === kind && JSON.stringify(parseCsv(text)) === JSON.stringify(rows));
  }
  const alphaField = 'Alpha | West\n--- | ---\nLast';
  const alphaRows = [['Label', 'Value | Unit'], [alphaField, '2 | m']];
  for (const field of ['"' + alphaField + '"\u00a0', '\u00a0"' + alphaField + '"']) {
    const text = 'Label,Value | Unit\n' + field + ',2 | m';
    is('CSV allows a nonbreaking space beside a quoted multiline cell in ' + JSON.stringify(text),
      tableKindOf(text) === 'csv' && JSON.stringify(parseCsv(text)) === JSON.stringify(alphaRows));
  }
  const quotedPipeRows = [['Label | name', 'Value'], ['North | coast', 'East | West\n--- | ---\nSouth | West']];
  for (const [sep, kind] of [[',', 'csv'], ['\t', 'tab'], [';', 'semicolon']]) {
    const text = `Label | name${sep}Value\nNorth | coast${sep}"${quotedPipeRows[1][1]}"`;
    is('unquoted pipes in the first column preserve ' + kind + ' with a quoted multiline cell',
      tableKindOf(text) === kind && JSON.stringify(parseCsv(text)) === JSON.stringify(quotedPipeRows));
  }
  for (const text of [
    'Label | Value\n--- | ---\n"A, B" | 5',
    '"A | B" | Value\n--- | ---\n"C | D" | 5',
    '| "A | B" | 5 |\n| --- | --- |',
    '| 5" screen | 4 |\n| --- | --- |',
    '"Hello | World\n--- | ---',
    '"Item | Size\n--- | ---\nBracket" | 6, 7',
  ]) {
    is('quotes in Markdown cells preserve Markdown detection in ' + JSON.stringify(text),
      tableKindOf(text) === 'markdown');
  }
  for (const [text, rows] of [
    ['Item | Size\n--- | ---\n"Bracket | 6\nMonitor | 24"', [['Item', 'Size'], ['"Bracket', '6'], ['Monitor', '24"']]],
    ['Item, note | Size\n--- | ---\n"Bracket, a | 6\nMonitor | 24"', [['Item, note', 'Size'], ['"Bracket, a', '6'], ['Monitor', '24"']]],
    ['| A,1 | B |\n| C,2 | D |', [['A,1', 'B'], ['C,2', 'D']]],
    ['| "A", 1 | B |\n| "C", 2 | D |', [['"A", 1', 'B'], ['"C", 2', 'D']]],
    ['"Label", x | Value\n--- | ---\n"North", y | 5', [['"Label", x', 'Value'], ['"North", y', '5']]],
  ]) {
    is('Markdown keeps quoted and comma-containing cells in ' + JSON.stringify(text),
      tableKindOf(text) === 'markdown' && JSON.stringify(parseCsv(text)) === JSON.stringify(rows));
  }

  const lineEnds = 'Label,Value\r\n"North\rEast",4\r"South\r\nWest",5\n"North\r\r\nWest",6\r\n';
  const lineRows = [header, ['North\rEast', '4'], ['South\nWest', '5'], ['North\r\nWest', '6']];
  await open(new File([lineEnds], 'line-ends.csv'));
  is('Windows CSV folds quoted CRLF to LF and preserves standalone CR',
    area.value === 'Label,Value\n"North\nEast",4\n"South\nWest",5\n"North\nWest",6'
    && JSON.stringify(update()) === JSON.stringify(lineRows)
    && JSON.stringify(parseCsv(lineEnds)) === JSON.stringify(lineRows));
  const west = area.value.lastIndexOf('West');
  replace(west, west + 4, 'Coast', 'insertText');
  is('editing a normalized Windows CSV preserves the remaining quoted carriage returns',
    JSON.stringify(update()) === JSON.stringify([...lineRows.slice(0, 3), ['North\r\nCoast', '6']]));
  await open(new File(['"North\r\nEast",4\r\n'], 'one-windows-row.csv'));
  is('a final CRLF is enough to identify a one-record Windows CSV',
    area.value === '"North\nEast",4' && JSON.stringify(update()) === JSON.stringify([['North\nEast', '4']]));

  const repeatedBreaks = 'Label,Value\n"North\r\nEast",4\n"West\r\r\n\nEnd",5\n"North\rEast",4';
  const repeatedRows = [header, ['North\r\nEast', '4'], ['West\r\r\n\nEnd', '5'], ['North\rEast', '4']];
  await open(new File([repeatedBreaks], 'adjacent.csv'));
  replace(0, 5, 'City', 'insertText');
  savedRows = update();
  download();
  is('Open, Edit, Update and Download retain each LF-delimited file’s quoted break',
    JSON.stringify(savedRows) === JSON.stringify([['City', 'Value'], ...repeatedRows.slice(1)])
    && downloaded === `\uFEFF${repeatedBreaks.replace('Label', 'City')}`);
  await open(new File([repeatedBreaks], 'adjacent.csv'));
  let stable = true;
  for (let i = 0; i < 3; i++) {
    savedRows = update();
    download();
    stable &&= JSON.stringify(savedRows) === JSON.stringify(repeatedRows) && downloaded === `\uFEFF${repeatedBreaks}`;
    await open(new File([downloaded], 'adjacent.csv'));
  }
  is('repeated Open, Update and Download cycles preserve adjacent CR and LF without adding breaks', stable);
  is('Export preserves each quoted line break verbatim',
    chartCsv(repeatedRows) === repeatedBreaks && JSON.stringify(parseCsv(repeatedBreaks)) === JSON.stringify(repeatedRows));
  wrap.dataset.rows = JSON.stringify(repeatedRows);
  downloadPublished();
  is('the published Download CSV preserves the original quoted CRLF and CR bytes',
    await publishedBlob.text() === repeatedBreaks);

  const importHtml = dialogHtml({ type: 'shape', label: 'Chart', chartData: repeatedRows }, 'Import / Export');
  const encoded = /<textarea [^>]+>([\s\S]*?)<\/textarea>/.exec(importHtml)?.[1] ?? '';
  is('the import box escapes stored CRs before HTML can normalize them',
    encoded.includes('North&#13;\nEast') && encoded.includes('West&#13;&#13;\n\nEnd') && encoded.includes('North&#13;East'));
  area = makeArea();
  area.defaultValue = encoded.replaceAll('&#13;', '\r').replaceAll('&quot;', '"');
  area.value = area.defaultValue;
  is('Update restores quoted line breaks from the import box defaultValue',
    area.value === repeatedBreaks.replace(/\r\n?/g, '\n') && JSON.stringify(update()) === JSON.stringify(repeatedRows));
  replace(area.value.indexOf('East'), area.value.indexOf('East') + 4, 'Lake', 'insertText');
  is('editing an existing chart in the import box preserves stored adjacent breaks',
    update()[1]?.[0] === 'North\r\nLake' && update()[2]?.[0] === 'West\r\r\n\nEnd');

  const T = tag('table', tag('tr', tag('td', 'North')));
  const northRow = [['North']];
  for (const html of [
    '<div data-template="<table>\t</table>">Caption</div>' + T,
    '<div data-x="<table><tr><td>Fake</td></tr></table>">Caption</div>' + T,
    '<table data-x="</table>"><tr><td>North</td></tr></table>',
    '<table data-x="<tr><td>Fake"><tr><td>North</td></tr></table>',
    '<table><tr><td data-note="</table>">North</td></tr></table>',
    '<table><tr data-note="<td>Fake</td>"><td>North</td></tr></table>',
    '<div data-c="<!--">Caption</div>' + T + '<!-- tail -->',
    "<div data-script='<script>'>Caption</div>" + T + '</script>',
  ]) {
    is('HTML ignores markup inside an attribute in ' + JSON.stringify(html),
      tableKindOf(html) === 'html' && JSON.stringify(parseCsv(html)) === JSON.stringify(northRow)
      && JSON.stringify(readHtmlTable(html)) === JSON.stringify(northRow));
  }
  for (const [attrs, span] of [
    ['title="colspan<=3"', 1],
    ['title="colspan=3"', 1],
    ['data-colspan="3"', 1],
    ['data_colspan colspan="3"', 3],
    ['data.colspan colspan="3"', 3],
    ['colspan colspan="3"', 1],
    ['colspan="2" colspan="5"', 2],
    ['colspan="3"', 3],
    ["colspan='3'", 3],
    ['colspan=3', 3],
    ['title="colspan<=3" colspan="2"', 2],
  ]) {
    const html = '<table><tr><td ' + attrs + '>North</td><td>2</td></tr></table>';
    const rows = [[...Array(span).fill('North'), '2']];
    is('HTML expands cells according to the colspan attribute in ' + attrs,
      tableKindOf(html) === 'html' && JSON.stringify(parseCsv(html)) === JSON.stringify(rows));
  }
  const literalMarkup = [header, ['North' + T.slice(0, T.indexOf('>') + 1), '2'], [T, '2']];
  await open(new File([`\uFEFF${chartCsv(literalMarkup)}`], 'sales.csv'));
  is('Open .csv and Update round-trip literal table markup',
    JSON.stringify(parseCsv(chartCsvInput(area))) === JSON.stringify(literalMarkup));

  const table = tag('table', tag('tr', tag('th', 'Label') + tag('th', 'Value')) + tag('tr', tag('td', 'North') + tag('td', '2')));
  const htmlRows = [header, ['North', '2']];
  const ignored = tag('table', tag('tr', tag('td', 'Ignore')));
  for (const [name, html] of [
    ['a clipboard document', tag('html', tag('body', table))],
    ['a fragment followed by plain text', `${table} Copied from Reports, sheet 1`],
    ['a fragment after a comment containing a table', `<!-- ignored,	${ignored} -->${table}`],
    ['an indented wrapped table with a comma in its attribute', tag('div title="May, June"', '\n\t' + table + '\n') + ' Copied, sheet 1'],
    ['a fragment after style and script text containing tables', tag('style', '/* ' + ignored + ' */') + tag('script', "const sample = '" + ignored + "'") + table],
  ]) {
    is(`Update reads HTML from ${name}`,
      tableKindOf(html) === 'html' && JSON.stringify(parseCsv(html)) === JSON.stringify(htmlRows)
      && JSON.stringify(readHtmlTable(html)) === JSON.stringify(htmlRows));
  }
  const csvWithTable = [[tag('b', 'Label'), tag('div', '\n' + T + '\n')], ['North', '4'], ['Other', 'x']];
  await open(new File([chartCsv(csvWithTable)], 'table-cell.csv'));
  is('a quoted multiline CSV cell containing a wrapped table keeps every row',
    tableKindOf(chartCsvInput(area)) === 'csv' && JSON.stringify(update()) === JSON.stringify(csvWithTable));
  const tabWithTable = [['', T], ['North', '4'], ['Other', 'x']];
  await open(new File([tabWithTable.map((row) => row.join('\t')).join('\n')], 'table-cell.tsv'));
  is('a leading tab represents an empty TSV field beside a table-shaped cell',
    tableKindOf(chartCsvInput(area)) === 'tab' && JSON.stringify(update()) === JSON.stringify(tabWithTable));
  const tabWithEmptyCell = [[T, ''], ['North', '4'], ['Other', '5']];
  const trailingTab = tabWithEmptyCell.map((row) => row.join('\t')).join('\n');
  is('a trailing tab represents an empty TSV field after a table-shaped cell',
    tableKindOf(trailingTab) === 'tab' && JSON.stringify(parseCsv(trailingTab)) === JSON.stringify(tabWithEmptyCell));
  const markdownWithTable = T + ' | Value\n--- | ---\nNorth | 4';
  is('a Markdown header can start with an HTML table as literal cell text',
    tableKindOf(markdownWithTable) === 'markdown'
    && JSON.stringify(parseCsv(markdownWithTable)) === JSON.stringify([[T, 'Value'], ['North', '4']]));
  const region = tag('b', 'Region'), markdownWithFinalTable = region + ' | ' + T + '\n--- | ---\nSyd | 4';
  is('a Markdown header can end with an HTML table as literal cell text',
    tableKindOf(markdownWithFinalTable) === 'markdown'
    && JSON.stringify(parseCsv(markdownWithFinalTable)) === JSON.stringify([[region, T], ['Syd', '4']]));
  const escapedCaption = T + ' \\| Copied from Reports\n--- | ---\nName | Value';
  is('an escaped caption pipe leaves the table as HTML',
    tableKindOf(escapedCaption) === 'html' && JSON.stringify(parseCsv(escapedCaption)) === '[["North"]]');
  const tableWithPipe = tag('table', tag('tr', tag('td', 'North | East')));
  for (const text of [region + ' \\| ' + tableWithPipe, tableWithPipe + ' \\| Copied from Reports']) {
    is('an escaped pipe beside a table stays HTML when the table contains a pipe',
      tableKindOf(text + '\n--- | ---\nName | Value') === 'html');
  }
  const afterBackslash = T + ' \\\\| Value\n--- | ---\nNorth | 4';
  is('a pipe after an escaped backslash can delimit a Markdown header with a table cell',
    tableKindOf(afterBackslash) === 'markdown'
    && JSON.stringify(parseCsv(afterBackslash)) === JSON.stringify([[T + ' \\', 'Value'], ['North', '4']]));
  for (const [name, text, rows] of [
    ['an even pair of backslashes before a cell delimiter', String.raw`City \\| Value` + '\n--- | ---\nNorth | 4',
      [['City \\', 'Value'], ['North', '4']]],
    ['an odd run of backslashes before a literal pipe', String.raw`City \\\| Value | Count` + '\n--- | ---\nNorth | 4',
      [['City \\| Value', 'Count'], ['North', '4']]],
    ['a literal pipe inside a bordered row', '| Ana | Chef\\|Cook |', [['Ana', 'Chef|Cook']]],
    ['an escaped backslash before the closing border', String.raw`| City | North \\|`, [['City', 'North \\']]],
  ]) {
    is('Markdown reads ' + name, tableKindOf(text) === 'markdown' && JSON.stringify(parseCsv(text)) === JSON.stringify(rows));
  }
  is('a final escaped pipe cannot close a Markdown border',
    tableKindOf('| Ana | Chef\\|') === 'csv');
  for (const html of [tag('b', 'Region | Value') + T, T + tag('b', 'Region | Value'),
    tag('div title="Region | Value"', T)]) {
    const text = html + '\n--- | ---\nNorth | 4';
    is('a pipe in a sibling element or wrapper attribute leaves the table as HTML',
      tableKindOf(text) === 'html' && JSON.stringify(parseCsv(text)) === '[["North"]]');
  }
  const indented = '\t' + T + '\nCopied from Reports';
  is('a tab-indented HTML table with a plain caption stays HTML',
    tableKindOf(indented) === 'html' && JSON.stringify(parseCsv(indented)) === '[["North"]]');
  const captioned = T + '\tCopied from Reports';
  is('a tab between a genuine HTML table and its caption stays HTML',
    tableKindOf(captioned) === 'html' && JSON.stringify(parseCsv(captioned)) === '[["North"]]');
  const multilineTable = '<table>\n\t<tr><td>North</td></tr>\n</table>';
  const caption = tag('p', 'Caption'), subtitle = tag('p', 'Subtitle');
  const captionWithTab = tag('p title="a\tb"', 'Caption');
  for (const text of [
    captionWithTab + '\t' + T,
    captionWithTab + '\n' + tag('p', 'Note') + '\t' + T,
    tag('p title="a\tb"', 'X') + tag('div', [tag('p', 'A'), tag('p', 'B'), T].join('\t')),
    T + '\tCaption\n' + tag('p title="a\tb"', 'Note'),
  ]) {
    is('a tab inside an HTML attribute leaves the fragment as HTML in ' + JSON.stringify(text),
      tableKindOf(text) === 'html' && JSON.stringify(parseCsv(text)) === '[["North"]]');
  }
  is('inline HTML cells preserve real TSV tabs alongside a tab inside an attribute',
    tableKindOf([tag('b title="a\tb"', 'Label'), tag('i', 'Subtitle'), T].join('\t')) === 'tab');
  const siblings = [caption, subtitle, T].join('\t');
  for (const text of [siblings, tag('div', siblings), tag('div', tag('p', 'Caption') + '\t42\t' + T)]) {
    is('tab-separated siblings or caption text stay HTML in ' + JSON.stringify(text),
      tableKindOf(text) === 'html' && JSON.stringify(parseCsv(text)) === '[["North"]]');
  }
  const inlineSubtitle = tag('i', 'Subtitle');
  for (const inline of ['<br/>', '<br>', '<img src="a" alt="Logo">', '<svg/>']) {
    const row = [inline, inlineSubtitle, T];
    const text = row.join('\t');
    is('TSV keeps all three cells when the first is ' + JSON.stringify(inline),
      tableKindOf(text) === 'tab' && JSON.stringify(parseCsv(text)) === JSON.stringify([row]));
  }
  const tabbedImage = '<img src="a" title="a\tb">';
  is('an unquoted image attribute containing a tab keeps the markup row as TSV',
    tableKindOf([tabbedImage, inlineSubtitle, T].join('\t')) === 'tab');
  const quotedImage = '"' + tabbedImage.replaceAll('"', '""') + '"';
  const imageTsv = [quotedImage, inlineSubtitle, T].join('\t');
  is('TSV preserves a tab in an RFC-4180 quoted image cell',
    tableKindOf(imageTsv) === 'tab' && JSON.stringify(parseCsv(imageTsv)) === JSON.stringify([[tabbedImage, inlineSubtitle, T]]));
  const inlineTableRow = ['<br>', inlineSubtitle, T].join('\t');
  const notes = tag('p', 'Notes');
  for (const text of [
    tag('div', inlineTableRow + notes),
    tag('section', tag('div', inlineTableRow + notes)),
    tag('div', '<p>Caption\t' + T + notes),
  ]) {
    is('a wrapper around a table and trailing sibling stays HTML in ' + JSON.stringify(text),
      tableKindOf(text) === 'html' && JSON.stringify(parseCsv(text)) === JSON.stringify(northRow));
  }
  for (const row of [
    ['<div><br>', inlineSubtitle, T],
    ['<div><br>', inlineSubtitle, T + tag('div', 'Notes')],
    ['<br>', '<div>' + inlineSubtitle, T + '</div>'],
  ]) {
    const text = row.join('\t');
    is('TSV keeps three cells without a wrapper enclosing the first tab and the table in ' + JSON.stringify(text),
      tableKindOf(text) === 'tab' && JSON.stringify(parseCsv(text)) === JSON.stringify([row]));
  }
  for (const text of ['<hr>\t' + caption + '\t' + T, '<hr/>\t' + T]) {
    is('a horizontal rule before the table stays HTML in ' + JSON.stringify(text),
      tableKindOf(text) === 'html' && JSON.stringify(parseCsv(text)) === JSON.stringify(northRow));
  }
  for (const [tabs, tableMarkup] of [['\t', multilineTable], ['\t\t', multilineTable], ['\t', T]]) {
    const text = tag('div', tag('p', 'Caption') + tabs + tableMarkup);
    is('tab indentation after an HTML sibling stays HTML in ' + JSON.stringify(text),
      tableKindOf(text) === 'html' && JSON.stringify(parseCsv(text)) === '[["North"]]');
  }
  for (const text of [
    '<div><p>Caption</p>\t<table>\n\t<tr>\n\t\t<td>North</td>\n\t</tr>\n</table></div>',
    '<div>\n\t<p>Caption</p>\t<table>\n\t\t<tr><td>North</td></tr>\n\t</table>\n</div>',
  ]) {
    is('tabs indenting rows and cells inside a table leave the fragment as HTML',
      tableKindOf(text) === 'html' && JSON.stringify(parseCsv(text)) === '[["North"]]');
  }
  for (const [name, text] of [
    ['prose inside a paragraph before the table', '<p>\n\tQuarterly results\n</p>\t' + multilineTable],
    ['a paragraph after the table', '\t' + caption + '\n\t' + multilineTable + '\t\n\t' + notes],
    ['prose inside a paragraph after an unwrapped table', T + '\t<p>\n\tQuarterly results\n\t</p>'],
    ['plain prose after a wrapped table', tag('div', T + '\t\t\n\t') + '\n\tCopied from Reports'],
  ]) {
    for (const [ending, html] of [['LF', text], ['CRLF', text.replaceAll('\n', '\r\n')]]) {
      is('HTML import ignores tab indentation with ' + ending + ' in ' + name,
        tableKindOf(html) === 'html' && JSON.stringify(parseCsv(html)) === JSON.stringify(northRow));
    }
  }
  const numericTable = tag('table', tag('tr', tag('td', '1')));
  const northAndValue = [['North', '2']];
  const multilineWithValue = '<table>\n\t<tr><td>North</td><td>2</td></tr>\n</table>';
  const indentedTable = multilineWithValue.replace(/^/gm, '\t');
  for (const [name, text, rows] of [
    ['an indented multiline table', indentedTable + '\n\tCopied from Reports', northAndValue],
    ['a tab after a multiline table', multilineWithValue + '\t\n\tNotes here', northAndValue],
    ['a plain caption before a multiline table', '\tCaption\n\t' + multilineWithValue + '\t\n\tNotes here', northAndValue],
    ['an indented single-line table', '\t' + numericTable + '\n\tCopied from Reports', [['1']]],
    ['two plain text lines after a table', numericTable + '\n\tCopied from Reports\n\tNotes here', [['1']]],
    ['a lone tab after a single-line table', numericTable + '\t \n\tNotes here', [['1']]],
    ['a line break inside a table comment', numericTable.replace('<tr>', '<!--\n--><tr>') + '\tq\n\tNotes here', [['1']]],
  ]) {
    for (const [ending, html] of [['LF', text], ['CRLF', text.replaceAll('\n', '\r\n')]]) {
      is('plain text indentation keeps HTML with ' + ending + ' in ' + name,
        tableKindOf(html) === 'html' && JSON.stringify(parseCsv(html)) === JSON.stringify(rows));
    }
  }
  const mixedEndings = indentedTable + '\r\n\tCopied from Reports';
  is('HTML keeps an indented table when its trailing prose starts after a CRLF',
    tableKindOf(mixedEndings) === 'html' && JSON.stringify(parseCsv(mixedEndings)) === JSON.stringify(northAndValue));
  for (const text of [
    '\r\n<p>' + numericTable + '</div>\t3\n\t Notes here',
    '\t' + numericTable + '"\r\n\t\t;',
    '\n<div>3<div>' + numericTable + '\t3q\n\t3',
  ]) {
    is('loose HTML markup or punctuation keeps the table as HTML in ' + JSON.stringify(text),
      tableKindOf(text) === 'html' && JSON.stringify(parseCsv(text)) === '[["1"]]');
  }
  for (const [tail, rows] of [
    ['\tq\n\tz', [[numericTable, 'q'], ['', 'z']]],
    ['\tq\r\n\tz', [[numericTable, 'q'], ['', 'z']]],
    ['\tq\n\tz\n\tw', [[numericTable, 'q'], ['', 'z'], ['', 'w']]],
    ['\tq\n \tz', [[numericTable, 'q'], ['', 'z']]],
    ['\tq\n\t\tz', [[numericTable, 'q', ''], ['', '', 'z']]],
    ['\tq\n\t"a\tb"', [[numericTable, 'q'], ['', 'a\tb']]],
  ]) {
    const text = numericTable + tail;
    is('TSV keeps empty leading cells after a table-shaped cell in ' + JSON.stringify(text),
      tableKindOf(text) === 'tab' && JSON.stringify(parseCsv(text)) === JSON.stringify(rows));
  }
  for (const rows of [
    [['Label', T, '3']],
    [[tag('b', 'Label'), T], ['North', '4']],
    [[tag('b', 'Label'), '42', T]],
    [[tag('b', 'Label'), tag('i', 'Subtitle'), T]],
    [['Label', '42', T]],
    [[tag('b', 'Label'), tag('i', 'Sub'), T], ['North', '4', '5']],
  ]) {
    const text = rows.map((row) => row.join('\t')).join('\n');
    is('tabs delimit fields before a table-shaped cell in ' + JSON.stringify(text),
      tableKindOf(text) === 'tab' && JSON.stringify(parseCsv(text)) === JSON.stringify(rows));
  }
  const wrappedSiblings = tag('div', siblings);
  for (const [tail, cells] of [
    ['42\t7', ['42', '7']],
    ['"Value\tNote"', ['Value\tNote']],
  ]) {
    const text = wrappedSiblings + '\t' + tail;
    const rows = [['<div>' + caption, subtitle, T + '</div>', ...cells]];
    is('explicit TSV fields after a wrapped table preserve all cells in ' + JSON.stringify(text),
      tableKindOf(text) === 'tab' && JSON.stringify(parseCsv(text)) === JSON.stringify(rows));
  }
  const tableWithTsvCell = T + '\t"Value\tNote"';
  is('an explicitly quoted TSV field after a table-shaped cell stays TSV',
    tableKindOf(tableWithTsvCell) === 'tab' && JSON.stringify(parseCsv(tableWithTsvCell)) === JSON.stringify([[T, 'Value\tNote']]));
  for (const text of [
    tag('div', T + '\t\t'),
    tag('div', T + '\t\t' + notes),
    tag('div', T + '\t\t\n'),
    tag('div', T + '\t\t\n\t\t'),
    '\t' + tag('div', T + '\t\t\n\t\t'),
    tag('div', '\n\t' + T + '\t\t\n\t\t'),
    tag('div', T + '\t\t') + tag('p title="a\tb"', 'Notes'),
    tag('div', T + '\t\t') + tag('p title="a\t\nb"', 'Notes'),
    tag('div', T + '\t\t\n\t\t') + tag('p title="a\n\tb"', 'Notes'),
  ]) {
    is('tabs after the table inside a wrapper stay HTML in ' + JSON.stringify(text),
      tableKindOf(text) === 'html' && JSON.stringify(parseCsv(text)) === JSON.stringify(northRow));
  }
  for (const row of [[tag('div', T), 'B', 'C'], ['<div>' + T, '</div>', 'B', 'C'], [T, '', '']]) {
    const text = row.join('\t');
    is('tabs outside the table and its wrappers delimit TSV in ' + JSON.stringify(text),
      tableKindOf(text) === 'tab' && JSON.stringify(parseCsv(text)) === JSON.stringify([row]));
  }
  const wrappedTsv = tag('div', T) + '\t2\nOther\t4';
  is('tabs outside a table wrapper delimit multiple TSV rows',
    tableKindOf(wrappedTsv) === 'tab' && JSON.stringify(parseCsv(wrappedTsv)) === JSON.stringify([[tag('div', T), '2'], ['Other', '4']]));

  const twoCellTable = tag('table', tag('tr', tag('td', 'North') + tag('td', '2')));
  const indentedWrappers = '<article><div>' + twoCellTable + '\t\t\n\t</div></article>';
  for (const text of [
    'Quarterly results\n' + twoCellTable,
    ' \t' + tag('article', tag('div', inlineSubtitle + '\t' + twoCellTable + '\t\t\n\t')),
    'Quarterly results\n \t' + tag('article', tag('div', inlineSubtitle + '\t' + twoCellTable + '\t\t\n\t')),
    indentedWrappers + '\n\t' + notes,
    indentedWrappers + '\n\t' + tag('p title="a\n\tb"', 'Notes'),
  ]) {
    is('a caption or HTML indentation leaves both table cells intact in ' + JSON.stringify(text),
      tableKindOf(text) === 'html' && JSON.stringify(parseCsv(text)) === '[["North","2"]]');
  }
  for (const rows of [
    [['', '<div>' + inlineSubtitle, twoCellTable + '</div>', '3']],
    [['<div>' + inlineSubtitle, twoCellTable + '</div>', '3']],
    [[caption, '<div>' + inlineSubtitle, twoCellTable + '</div>', '3']],
    [[caption], ['', '<div>' + inlineSubtitle, twoCellTable + '</div>', '3']],
    [['', '<div>' + inlineSubtitle, twoCellTable + '</div>' + notes, '3']],
    [['<article><div>' + twoCellTable, '', ''], ['', '</div></article>'], ['', notes, '3']],
    [['<article><div>' + twoCellTable, '', ''], ['', '</div></article>'], ['City', '3']],
  ]) {
    const text = rows.map((row) => row.join('\t')).join('\n');
    const width = Math.max(...rows.map((row) => row.length));
    const padded = rows.map((row) => [...row, ...Array(width - row.length).fill('')]);
    is('tabs beside wrappers preserve the TSV cells in ' + JSON.stringify(text),
      tableKindOf(text) === 'tab' && JSON.stringify(parseCsv(text)) === JSON.stringify(padded)
      && JSON.stringify(tableRows({ name: 'chart.tsv' }, text)) === JSON.stringify(padded));
  }
  const quotedHtml = 'Title,Markup\n"Quarterly results\n' + twoCellTable + '",3';
  is('a caption and table in a quoted multiline CSV cell stay together',
    tableKindOf(quotedHtml) === 'csv' && JSON.stringify(parseCsv(quotedHtml))
    === JSON.stringify([['Title', 'Markup'], ['Quarterly results\n' + twoCellTable, '3']]));
  const plainMarkdownHeader = 'Quarterly results | ' + twoCellTable + '\n--- | ---\nWest | 7';
  is('a plain-text Markdown header keeps a table-shaped cell as Markdown',
    tableKindOf(plainMarkdownHeader) === 'markdown' && JSON.stringify(parseCsv(plainMarkdownHeader))
    === JSON.stringify([['Quarterly results', twoCellTable], ['West', '7']]));

  const markupCells = [[T, tag('value', '')]];
  is('Update preserves a row starting with a table-shaped CSV cell',
    JSON.stringify(parseCsv(chartCsv(markupCells))) === JSON.stringify(markupCells));
  for (const tableCell of [ignored, tag('table title="May, June"', tag('tr', tag('td', 'Ignore'))), tag('div', table)]) {
    const rows = [[tag('b', 'Label'), tableCell], ['North', '4'], ['Other', tag('unknown', '')]];
    const text = chartCsv(rows);
    is('Update keeps CSV rows with a complete HTML table in the second cell',
      tableKindOf(text) === 'csv' && JSON.stringify(parseCsv(text)) === JSON.stringify(rows));
  }

  for (const tableCell of [ignored, tag('div', ignored)]) {
    for (const rows of [
      [[tag('b', 'Label'), tableCell], ['North', '4'], ['Other', tag('unknown', '')]],
      [[tag('b', ''), tableCell], ['North', '4'], ['Other', tag('unknown', '')]],
      [[tableCell, tag('b', 'Value')], ['North', '4'], ['Other', tag('unknown', '')]],
    ]) {
      const tsv = rows.map((row) => row.join('\t')).join('\n');
      is('Update keeps all tab-delimited rows surrounding a wrapped or unwrapped table',
        tableKindOf(tsv) === 'tab' && JSON.stringify(parseCsv(tsv)) === JSON.stringify(rows));
    }
  }
  const quotedTsv = 'Label\tValue\n"North\rEast"\t4\n"May\r\nJune\tJuly"\t5\nOther\t6';
  const quotedRows = [header, ['North\rEast', '4'], ['May\r\nJune\tJuly', '5'], ['Other', '6']];
  is('TSV detection counts separators outside quoted standalone CR, CRLF and tab characters',
    tableKindOf(quotedTsv) === 'tab' && JSON.stringify(parseCsv(quotedTsv)) === JSON.stringify(quotedRows));
  await open(new File([quotedTsv], 'quoted.tsv'));
  is('Open and Update keep quoted standalone CR and CRLF in TSV rows', JSON.stringify(update()) === JSON.stringify(quotedRows));
  for (const [text, rows] of [
    ['Label\tValue\n<Under\t5>', [header, ['<Under', '5>']]],
    ['Label\tValue\n<img title="a\t">\t"X\nY"', [[...header, ''], ['<img title="a', '">', 'X\nY']]],
  ]) {
    is('TSV splits real tabs in unquoted markup and preserves quoted line breaks in ' + JSON.stringify(text),
      tableKindOf(text) === 'tab' && JSON.stringify(parseCsv(text)) === JSON.stringify(rows));
  }

  for (const label of ['Label', T]) {
    for (const rows of [[[label, 'Value'], ['East', '4'], ['Other']], [[label, 'Value'], ['Other'], ['East', '4']]]) {
      const tsv = rows.map((row) => row.join('\t')).join('\n');
      const padded = rows.map((row) => row.length === 1 ? [...row, ''] : row);
      is('Update pads a short TSV row and keeps the original header text',
        tableKindOf(tsv) === 'tab' && JSON.stringify(parseCsv(tsv)) === JSON.stringify(padded));
    }
  }
  const nameHeader = ['Name', 'Value'];
  const shortCsv = 'Name,Value\n"Alice"\t,5';
  is('one stray tab after a quoted name leaves a comma-delimited file as CSV',
    tableKindOf(shortCsv) === 'csv' && JSON.stringify(parseCsv(shortCsv)) === JSON.stringify([nameHeader, ['Alice', '5']]));
  const raggedCsv = shortCsv + '\n"Bob"\t,6\nOther';
  is('stray tabs after quoted names leave ragged CSV fields and values intact',
    tableKindOf(raggedCsv) === 'csv'
    && JSON.stringify(parseCsv(raggedCsv)) === JSON.stringify([nameHeader, ['Alice', '5'], ['Bob', '6'], ['Other', '']]));
  const tabbedHeader = ['First\tName', 'Value'];
  for (const rows of [
    [tabbedHeader, ['Alice', '5']],
    [tabbedHeader, ['Alice', '5'], ['Bob', '6'], ['Carol', '7']],
    [tabbedHeader, ['Alice\tSmith', '5'], ['Bob', '6'], ['Carol', '7']],
  ]) {
    const text = chartCsv(rows);
    is('CSV export round-trips a tabbed header in ' + JSON.stringify(text),
      tableKindOf(text) === 'csv' && JSON.stringify(parseCsv(text)) === JSON.stringify(rows));
  }
  for (const [text, kind, rows] of [
    ['"Name"\t,Value\nAlice,5\n"Bob"\t', 'csv', [nameHeader, ['Alice', '5'], ['Bob', '']]],
    ['"Name"\t,Value\n"Alice"\t,5', 'csv', [nameHeader, ['Alice', '5']]],
    ['"Name"\t;Value\n"Alice"\t;5', 'semicolon', [nameHeader, ['Alice', '5']]],
    ['First\tName;Value\nAlice;1,5', 'semicolon', [tabbedHeader, ['Alice', '1.5']]],
    ['First\tName,Value\n"Alice"\t,5', 'csv', [tabbedHeader, ['Alice', '5']]],
    ['Value,First\tName\n5,Alice', 'csv', [['Value', 'First\tName'], ['5', 'Alice']]],
    ['Value;First\tName\n1,5;Alice', 'semicolon', [['Value', 'First\tName'], ['1,5', 'Alice']]],
    ['Value, First\tName\n5,Alice', 'csv', [['Value', 'First\tName'], ['5', 'Alice']]],
    ['Value, First\tName\n5, Alice', 'csv', [['Value', 'First\tName'], ['5', 'Alice']]],
    ['Value; First\tName\n1,5;Alice', 'semicolon', [['Value', 'First\tName'], ['1,5', 'Alice']]],
    ['Value; First\tName\n1,5; Alice', 'semicolon', [['Value', 'First\tName'], ['1,5', 'Alice']]],
    ['Value, First\tName\n1, Second\tName\n5,Alice', 'csv', [['Value', 'First\tName'], ['1', 'Second\tName'], ['5', 'Alice']]],
    ['Value; First\tName\n1; Second\tName\n5; Alice', 'semicolon', [['Value', 'First\tName'], ['1', 'Second\tName'], ['5', 'Alice']]],
    ['A\tB, Value\nC\tD, 5\nE, 6', 'csv', [['A\tB', 'Value'], ['C\tD', '5'], ['E', '6']]],
    ['A,B\tC\n1,2\t3\n4,5', 'csv', [['A', 'B\tC'], ['1', '2\t3'], ['4', '5']]],
  ]) {
    is('Update keeps the delimiter and fields with tabs in ' + JSON.stringify(text),
      tableKindOf(text) === kind && JSON.stringify(parseCsv(text)) === JSON.stringify(rows));
  }
  const mixedCsv = 'Name,Value\nAlice\t5';
  is('the comma header breaks a tie with a tabbed data row',
    tableKindOf(mixedCsv) === 'csv' && JSON.stringify(parseCsv(mixedCsv)) === JSON.stringify([nameHeader, ['Alice\t5', '']]));
  for (const sep of [',', ';']) {
    const text = 'Label\tValue\nEast' + sep + ' district\t4\nOther' + sep + ' note';
    const rows = [header, ['East' + sep + ' district', '4'], ['Other' + sep + ' note', '']];
    is('the tabbed header breaks a tie with punctuation in both data labels (' + sep + ')',
      tableKindOf(text) === 'tab' && JSON.stringify(parseCsv(text)) === JSON.stringify(rows));
    is('the tabbed header wins over punctuation in more ragged rows (' + sep + ')',
      tableKindOf(text + '\nWest' + sep + ' note') === 'tab'
      && JSON.stringify(parseCsv(text + '\nWest' + sep + ' note')) === JSON.stringify([...rows, ['West' + sep + ' note', '']]));
  }
  const cityTsv = 'City, Country\tValue\nOslo, Norway\t2\nOther, note';
  const cityRows = [['City, Country', 'Value'], ['Oslo, Norway', '2'], ['Other, note', '']];
  for (const [text, rows] of [
    ['Name\tValue\nAlice', [nameHeader, ['Alice', '']]],
    ['Name\tValue\nAlice, Bob', [nameHeader, ['Alice, Bob', '']]],
    ['City, Country\tValue\nOslo, Norway\t2\nBergen, Norway\t4\nOther',
      [['City, Country', 'Value'], ['Oslo, Norway', '2'], ['Bergen, Norway', '4'], ['Other', '']]],
    ['Label\tValue\nEast\t4\nOther, note', [header, ['East', '4'], ['Other, note', '']]],
    [cityTsv, cityRows],
    ['Label\t\nEast\t\nOther, note', [['Label', ''], ['East', ''], ['Other, note', '']]],
    ['City,\tValue\nOslo,\t2\nBergen\t3', [['City,', 'Value'], ['Oslo,', '2'], ['Bergen', '3']]],
    ['City,\tValue\nOslo,\t2\nBergen', [['City,', 'Value'], ['Oslo,', '2'], ['Bergen', '']]],
    ['City,\t"East"\nOslo,\t"West"\nBergen\t"North"', [['City,', 'East'], ['Oslo,', 'West'], ['Bergen', 'North']]],
    ['"East, west"\t4\n"North, south"\t5', [['East, west', '4'], ['North, south', '5']]],
  ]) {
    is('TSV keeps blank cells and literal commas in ' + JSON.stringify(text),
      tableKindOf(text) === 'tab' && JSON.stringify(parseCsv(text)) === JSON.stringify(rows));
  }
  for (const [sep, kind] of [[',', 'csv'], [';', 'semicolon']]) {
    const text = ['Name' + sep + 'Value', 'Alice\t East' + sep + '5', 'Bob\t West' + sep + '7'].join('\n');
    is('tabs in several fields leave a consistent comma or semicolon delimiter intact', tableKindOf(text) === kind);
  }

  for (const [sep, kind] of [[',', 'csv'], [';', 'semicolon']]) {
    const text = ['A\tB', 'Value'].join(sep) + '\n' + ['C\tD', '5'].join(sep) + '\nE' + sep + '6';
    is('a majority of ' + kind + ' records beats tabs inside fields in the header and a data row',
      tableKindOf(text) === kind && JSON.stringify(parseCsv(text)) === '[["A\\tB","Value"],["C\\tD","5"],["E","6"]]');
  }
  const tabsInCsv = [['A\tB', 'Value'], ['C\tD', '5']];
  for (const rows of [tabsInCsv, [...tabsInCsv, ['E', '6']]]) {
    const text = chartCsv(rows);
    is('CSV quotes and round-trips interior tabs across ' + rows.length + ' records',
      text === '"A\tB",Value\n"C\tD",5' + (rows.length === 3 ? '\nE,6' : '')
      && tableKindOf(text) === 'csv' && JSON.stringify(parseCsv(text)) === JSON.stringify(rows));
  }
  for (const [text, rows] of [
    ['Label,Value\n"A,B"\u00a0,1', [header, ['A,B', '1']]],
    ['\u00a0"A\tB",Value\n\u00a0"C\tD",1', [['A\tB', 'Value'], ['C\tD', '1']]],
  ]) {
    is('nonbreaking space pads comma CSV quotes in ' + JSON.stringify(text),
      tableKindOf(text) === 'csv' && JSON.stringify(parseCsv(text)) === JSON.stringify(rows));
  }
  for (const [row, cells] of [
    ['X,\u00a0"A\t1', ['X,\u00a0"A', '1']],
    ['X, "A\t1', ['X, "A', '1']],
    ['X, "A\t1" tail', ['X, "A', '1" tail']],
    ['"First","A\t1', ['"First","A', '1']],
  ]) {
    const text = 'Region, Region code\tCount\n' + row;
    is('malformed comma CSV quotes leave the TSV separator visible in ' + JSON.stringify(row),
      tableKindOf(text) === 'tab' && JSON.stringify(parseCsv(text)) === JSON.stringify([['Region, Region code', 'Count'], cells]));
  }
  for (const [text, kind, rows] of [
    ['"First","A\t1', 'csv', [['First', '"A\t1']]],
    ['"First";"A\t1', 'semicolon', [['First', '"A\t1']]],
    ['\u00a0"Fi""rst"\u00a0,\u00a0"A\t1', 'csv', [['Fi"rst', '"A\t1']]],
    ['"Fi""rst"\t,"A\t1', 'csv', [['Fi"rst', '"A\t1']]],
    ['"Fi""rst"\t;"A\t1', 'semicolon', [['Fi"rst', '"A\t1']]],
    ['\u00a0"Fi""rst"\u00a0,\u00a0"A\t1"\u00a0,Last', 'csv', [['Fi"rst', 'A\t1', 'Last']]],
    ['"Fi""rst"\t;"A\t1"\t;Last', 'semicolon', [['Fi"rst', 'A\t1', 'Last']]],
  ]) {
    is('a closed quoted field establishes the delimiter on Import and .csv drop in ' + JSON.stringify(text),
      tableKindOf(text) === kind && JSON.stringify(parseCsv(text)) === JSON.stringify(rows)
      && JSON.stringify(tableRows({ name: 'chart.csv' }, text)) === JSON.stringify(rows));
  }
  const tiedTsv = 'A\tB,1\nC\tD,2\nE\tF\nG,3';
  is('a tie between comma and tab records keeps a ragged TSV',
    tableKindOf(tiedTsv) === 'tab' && JSON.stringify(parseCsv(tiedTsv)) === '[["A","B,1"],["C","D,2"],["E","F"],["G,3",""]]');

  for (const [sep, kind] of [[',', 'csv'], [';', 'semicolon'], ['\t', 'tab']]) {
    const pipeLines = ['|East | West|', '|--- | ---|', '|South | West|'];
    const quoted = pipeLines.join('\r\n');
    for (const ending of ['\n', '\r\n']) {
      const text = [
        ['|Label|', 'Value', '|Unit|'].join(sep),
        ['|North|', '"' + quoted + '"', '|m|'].join(sep),
      ].join(ending);
      const rows = [['|Label|', 'Value', '|Unit|'], ['|North|', pipeLines.join(ending === '\r\n' ? '\n' : '\r\n'), '|m|']];
      is(`${kind} keeps pipes and a quoted Markdown rule in one cell with records ending ${JSON.stringify(ending)}`,
        tableKindOf(text) === kind && JSON.stringify(parseCsv(text)) === JSON.stringify(rows));
    }
    for (const prefix of ['', '  ', 'Region | ']) {
      const value = '6' + sep + ' 7';
      const text = prefix + '"Item | Size\n--- | ---\nBracket" | ' + value;
      const rows = prefix.trim()
        ? [['Region', '"Item', 'Size'], ['Bracket"', value, '']]
        : [['"Item', 'Size'], ['Bracket"', value]];
      is('Markdown keeps the quotes in ' + JSON.stringify(text),
        tableKindOf(text) === 'markdown' && JSON.stringify(parseCsv(text)) === JSON.stringify(rows));
    }
  }

  // The chart worker times out if detection rescans these long rows and captions.
  for (const [text, kind, label] of [
    [tag('b', 'x,'.repeat(80_000)) + '\t' + table + '\nOther\t4', 'tab', 'commas inside an HTML sibling'],
    [tag('div', tag('p', 'Caption') + '\t '.repeat(79_900) + multilineTable), 'html', 'a long tab-indented caption'],
    [tag('b', 'x'.repeat(80_000) + '\t') + ' ' + table, 'html', 'a tab inside an HTML sibling'],
    [table + ' '.repeat(80_000) + 'x', 'html', 'spaces before a caption'],
    ['<!--'.repeat(20_000) + '<script>'.repeat(10_000) + table, 'html', 'unclosed comments and scripts'],
    ['<a b="'.repeat(20_000) + T, 'html', 'an unclosed-quote prefix'],
    ['a | b\n|---' + ' '.repeat(80_000) + '|invalid', 'csv', 'a malformed Markdown rule'],
  ]) {
    is('import detects ' + kind + ' for long input with ' + label, tableKindOf(text) === kind);
  }
  for (const [label, fixture, count, slack = 10, limit = Infinity] of [
    ['unclosed quotes', (n) => '<a b="'.repeat(n) + T + '<!-- tail -->', 20_000],
    ['attribute tabs', (n) => '<div title="' + 'x\t'.repeat(n) + '">Caption</div>' + T + '<!-- tail -->', 80_000],
    ['unmatched wrapper closers', (n) => '<div>'.repeat(n) + '</img>'.repeat(n) + inlineTableRow + '</div>'.repeat(n), 8_000, 20, 500],
  ]) {
    const measure = (n) => {
      const text = fixture(n);
      let best = Infinity, valid = true;
      for (let i = 0; i < 3; i++) {
        const start = performance.now();
        const kind = tableKindOf(text), rows = readHtmlTable(text);
        best = Math.min(best, performance.now() - start);
        valid &&= kind === 'html' && JSON.stringify(rows) === JSON.stringify(northRow);
      }
      return { best, valid };
    };
    const small = measure(count), large = measure(count * 4);
    // A loose bound leaves room for timer noise and GC while checking that quadrupling input does not square the work.
    is(`HTML scanning scales with ${label} (${small.best.toFixed(1)} to ${large.best.toFixed(1)} ms at 4× size)`,
      small.valid && large.valid && large.best < 8 * small.best + slack && large.best < limit);
  }
  const unclosed = '<td '.repeat(20_000);
  is('an unfinished cell tag leaves the previous HTML cell intact',
    JSON.stringify(readHtmlTable('<table><tr><td>North' + unclosed)) === '[["North"]]');
  const literalTail = '<x'.repeat(40_000);
  is('unfinished markup stays literal at the end of an HTML cell',
    readHtmlTable('<table><tr><td>North' + literalTail)[0]?.[0] === 'North' + literalTail);

  const inches = 'Label\tValue\n5" screen\t4" frame\nOther\t5';
  is('literal inch quotes leave the TSV tab between cells visible',
    tableKindOf(inches) === 'tab' && JSON.stringify(parseCsv(inches)) === JSON.stringify([header, ['5" screen', '4" frame'], ['Other', '5']]));
  const paddedQuotes = 'Label\tValue\n5" screen\t  "4""\tframe"\nOther\t5';
  is('a quote after a tab and optional spaces opens a TSV cell with an embedded tab',
    tableKindOf(paddedQuotes) === 'tab' && JSON.stringify(parseCsv(paddedQuotes)) === JSON.stringify([header, ['5" screen', '4"\tframe'], ['Other', '5']]));
  const embeddedTabs = chartCsv([['A', 'B,\tC']]);
  is('a tab inside a quoted comma CSV cell leaves the file comma-delimited',
    tableKindOf(embeddedTabs) === 'csv' && JSON.stringify(parseCsv(embeddedTabs)) === JSON.stringify([['A', 'B,\tC']]));
  is('a semicolon inside a quoted comma CSV cell leaves the file comma-delimited', tableKindOf('A,"B;C"') === 'csv');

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
  area.value = duplicates.slice(0, firstRow) + duplicates.slice(secondRow);
  is('a programmatic deletion leaves the surviving duplicate row’s LF',
    JSON.stringify(update()) === JSON.stringify([header, ['North\nEast', '4'], ['Other', '5']]));

  await open(new File([duplicateText], 'duplicates.csv'));
  area.value = duplicates.replace('Label,Value', 'Place,Count').replace('Other,5', 'Other,7');
  is('one assignment changing both sides of duplicate records preserves each original break',
    JSON.stringify(update()) === JSON.stringify([['Place', 'Count'], ['North\rEast', '4'], ['North\nEast', '4'], ['Other', '7']]));

  await open(new File([duplicateText], 'duplicates.csv'));
  const row = duplicates.slice(firstRow, secondRow);
  area.value = duplicates.slice(0, firstRow) + row + duplicates.slice(firstRow);
  is('a programmatic insertion into a run of duplicates leaves all three breaks as LF',
    JSON.stringify(update()) === JSON.stringify([header, ...Array.from({ length: 3 }, () => ['North\nEast', '4']), ['Other', '5']]));

  await open(new File([duplicateText], 'duplicates.csv'));
  area.value = 'Place,Count\n' + row + 'West,6\n' + row + 'Other,7';
  is('equal-count duplicate records keep their original breaks by occurrence when their offsets move',
    JSON.stringify(update()) === JSON.stringify([['Place', 'Count'], ['North\rEast', '4'], ['West', '6'], ['North\nEast', '4'], ['Other', '7']]));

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

  const disjoint = 'Label,Value\n"North\rLake",4\n"North\nEast",4\nOther,5';
  await open(new File([disjoint], 'disjoint.csv'));
  area.value = area.value.replace('Label,Value', 'Place,Count').replace('Other,5', 'Other,7');
  const disjointRows = [['Place', 'Count'], ['North\rLake', '4'], ['North\nEast', '4'], ['Other', '7']];
  is('disjoint assignments preserve different breaks in unchanged rows with the same first line',
    JSON.stringify(update()) === JSON.stringify(disjointRows));
  await open(new File([disjoint.replaceAll(',', '\t')], 'disjoint.tsv'));
  area.value = area.value.replace('Label\tValue', 'Place\tCount').replace('Other\t5', 'Other\t7');
  is('disjoint assignments also preserve the original breaks in unchanged TSV records',
    JSON.stringify(update()) === JSON.stringify(disjointRows));
  area.value = 'City,Quantity\n"West\nLake",8\n"West\nEast",9\nFinal,10';
  is('a full LF-only programmatic replacement clears the old carriage returns',
    !chartCsvInput(area).includes('\r') && JSON.stringify(update()) === JSON.stringify([['City', 'Quantity'], ['West\nLake', '8'], ['West\nEast', '9'], ['Final', '10']]));

  const largeFile = new File(['Label,Value\n' + 'A,1\n'.repeat(160_000)], 'tall.csv');
  await open(largeFile);
  const tall = update();
  is('Open and Update accept a 160,000-row CSV below 1 MB',
    largeFile.size === 640_012 && largeFile.size < CSV_MAX && note.textContent.startsWith('Opened tall.csv')
    && tall.length === 160_001 && tall[0].join() === 'Label,Value'
    && tall.slice(1).every((row) => row.length === 2 && row[0] === 'A' && row[1] === '1'));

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
