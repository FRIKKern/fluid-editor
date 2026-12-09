import { markdownHtml } from '../../../app/src/markdown.js';
import { tableFill, tableRows } from '../../../app/src/csv-drop.js';

const same = (got, want) => JSON.stringify(got) === JSON.stringify(want);

export default ({ is }) => {
  const csv = { name: 'Notes.csv' };
  const tsv = { name: 'Notes.tsv' };
  const bom = '\uFEFF';
  is('CSV drop reads a BOM before a multiline quoted first cell and pads short records', same(
    tableRows(csv, `${bom}"First\r\ncolumn",Second,Third\r\nA,"say ""hi"""\r\nB,C,D`),
    [['First\ncolumn', 'Second', 'Third'], ['A', 'say "hi"', ''], ['B', 'C', 'D']],
  ));
  is('TSV drop reads a BOM, quoted tabs and bare CR record breaks', same(
    tableRows(tsv, `${bom}"First\tcolumn"\tSecond\rA\t"one\rtwo"\rB\tthree`),
    [['First\tcolumn', 'Second'], ['A', 'one\ntwo'], ['B', 'three']],
  ));
  is('CSV drop keeps quoted tabs, semicolons and HTML-looking cells as data', same(
    tableRows(csv, '"First\tcolumn",Second\nA,"<table>one;two;three</table>"'),
    [['First\tcolumn', 'Second'], ['A', '<table>one;two;three</table>']],
  ));
  is('CSV drop accepts a nonbreaking space after a quoted comma cell', same(
    tableRows(csv, 'Label,Value\n"A,B"\u00a0,1'),
    [['Label', 'Value'], ['A,B', '1']],
  ));
  is('CSV drop accepts nonbreaking spaces before quoted cells containing tabs', same(
    tableRows(csv, '\u00a0"A\tB",Value\n\u00a0"C\tD",1'),
    [['A\tB', 'Value'], ['C\tD', '1']],
  ));
  is('CSV drop uses consistent comma columns even with more semicolons in the header', same(
    tableRows(csv, 'Name,Tea;Coffee;Juice\nAda,1\nGrace,2'),
    [['Name', 'Tea;Coffee;Juice'], ['Ada', '1'], ['Grace', '2']],
  ));
  is('CSV drop keeps ragged semicolon records and decimal commas', same(
    tableRows(csv, 'City;Quarter;Total\nOslo;3,25\nBergen;4,5;8'),
    [['City', 'Quarter', 'Total'], ['Oslo', '3,25', ''], ['Bergen', '4,5', '8']],
  ));
  is('CSV drop keeps semicolons inside cells in a ragged comma file', same(
    tableRows(csv, 'Name,Note;Type\nAda,yes;no,extra'),
    [['Name', 'Note;Type', ''], ['Ada', 'yes;no', 'extra']],
  ));
  is('CSV drop keeps semicolons inside cells when multiple ragged rows split on commas', same(
    tableRows(csv, 'Name,Note;Type\nAda,yes;no,extra\nBob,no;yes,extra'),
    [['Name', 'Note;Type', ''], ['Ada', 'yes;no', 'extra'], ['Bob', 'no;yes', 'extra']],
  ));
  is('CSV drop keeps ragged comma columns when a trailing record has one cell', same(
    tableRows(csv, 'A,B;C\nx,y;z,w\nr,s;t,u\ntail'),
    [['A', 'B;C', ''], ['x', 'y;z', 'w'], ['r', 's;t', 'u'], ['tail', '', '']],
  ));
  is('CSV drop reads semicolon rows with decimal commas', same(
    tableRows(csv, 'City;Value\nOslo;3,25\nBergen;4,50'),
    [['City', 'Value'], ['Oslo', '3,25'], ['Bergen', '4,50']],
  ));
  is('CSV drop reads semicolons and decimal commas when commas also split every record', same(
    tableRows(csv, 'City;Value, EUR\nOslo;3,25\nBergen;4,50'),
    [['City', 'Value, EUR'], ['Oslo', '3,25'], ['Bergen', '4,50']],
  ));
  is('CSV drop keeps a decimal comma in the only data record', same(
    tableRows(csv, 'City;Value, EUR\nOslo;3,25'),
    [['City', 'Value, EUR'], ['Oslo', '3,25']],
  ));
  for (const [value, number] of [['3,25', '3.25'], ['1,234', '1234']]) {
    const input = `Oslo;${value}`, block = {};
    const { fill } = tableFill(csv, input);
    fill?.(block);
    is(`CSV drop charts a single unquoted semicolon row with ${value}`,
      same(tableRows(csv, input), [['Oslo', value]]) && fill?.kind === 'Chart' &&
      same(block.chartData, [['', 'Series 1'], ['Oslo', number]]));
  }
  const ragged = 'A,B;C\nx,y;1,234';
  is('CSV drop keeps ragged comma fields when semicolons leave a thousands separator intact',
    same(tableRows(csv, ragged), [['A', 'B;C', ''], ['x', 'y;1', '234']]) &&
    tableFill(csv, ragged).fill?.kind === 'Markdown');
  is('CSV drop keeps a thousands separator when semicolons match the comma column count', same(
    tableRows(csv, 'City;Value, EUR\nOslo;1,234'),
    [['City', 'Value, EUR'], ['Oslo', '1,234']],
  ));
  is('CSV drop reads semicolons when some body rows have no comma', same(
    tableRows(csv, 'Name;Team;Note, optional\nAda;Ops;yes, often\nBob;Dev;no'),
    [['Name', 'Team', 'Note, optional'], ['Ada', 'Ops', 'yes, often'], ['Bob', 'Dev', 'no']],
  ));
  is('CSV drop uses semicolons when they match the header width across the body', same(
    tableRows(csv, 'City;Quarter;Net, gross\nOslo;Q1;3,25\nBergen;Q2;4'),
    [['City', 'Quarter', 'Net, gross'], ['Oslo', 'Q1', '3,25'], ['Bergen', 'Q2', '4']],
  ));
  is('CSV drop uses the comma after a quoted label even when semicolons also align', same(
    tableRows(csv, 'Name,Tea;Coffee;Juice\n"Ada, Jr.",1;2;3'),
    [['Name', 'Tea;Coffee;Juice'], ['Ada, Jr.', '1;2;3']],
  ));
  for (const [body, rows] of [
    ['Alice,5', [['Alice', '5']]],
    ['Alice,5\nBob,6', [['Alice', '5'], ['Bob', '6']]],
    ['"A, Jr.",5', [['A, Jr.', '5']]],
  ]) {
    const input = `Memo; status\n${body}`;
    const expected = [['Memo; status', ''], ...rows];
    const block = {};
    const { fill } = tableFill(csv, input);
    fill?.(block);
    is(`CSV drop reads the comma-separated body ${JSON.stringify(body)} and keeps the semicolon in the header`,
      same(tableRows(csv, input), expected) && fill?.kind === 'Chart' && same(block.chartData, expected));
  }
  is('CSV drop keeps semicolons in single-column notes', same(
    tableRows(csv, 'Note\nOpen; pending\nClosed; archived'),
    [['Note'], ['Open; pending'], ['Closed; archived']],
  ));
  is('CSV drop keeps a comma in a one-cell header when a quoted label is followed by a semicolon', same(
    tableRows(csv, 'Memo, status\n"Oslo";3,25'),
    [['Memo, status', ''], ['Oslo', '3,25']],
  ));
  is('CSV drop detects consistent tab-separated columns', same(
    tableRows(csv, 'Name\tNote\nAda\tBlack, green; white\nGrace\tBlack'),
    [['Name', 'Note'], ['Ada', 'Black, green; white'], ['Grace', 'Black']],
  ));
  is('CSV drop uses the semicolon after a quoted label in a ragged semicolon file', same(
    tableRows(csv, 'City;Quarter;Net, gross\n"Oslo";3,25'),
    [['City', 'Quarter', 'Net, gross'], ['Oslo', '3,25', '']],
  ));
  for (const [what, input, expected] of [
    ['charts a single quoted semicolon record with a decimal comma', '"Oslo";3,25', [['', 'Series 1'], ['Oslo', '3.25']]],
    ['accepts a tab after a quoted cell before a comma', 'Name,Value\n"Alice"\t,5', [['Name', 'Value'], ['Alice', '5']]],
  ]) {
    const { fill } = tableFill(csv, input), block = {};
    fill?.(block);
    is(`CSV drop ${what}`, fill?.kind === 'Chart' && same(block.chartData, expected));
  }

  const { fill } = tableFill(csv, 'Name,Note\nA,$1,\nB,=2+3,\nC,"*stock* <b>item</b> A\\|B &amp;"');
  const block = {};
  fill?.(block);
  const markup = markdownHtml(block.text || '');
  is('CSV drop keeps currency and formula values as text in a Markdown table', fill?.kind === 'Markdown' && markup.includes('<td>$1</td>') && markup.includes('<td>=2+3</td>'));
  is('CSV drop keeps Markdown punctuation, HTML, backslashes and entities as literal cell text', markup.includes('<td>*stock* &lt;b&gt;item&lt;/b&gt; A\\|B &amp;amp;</td>'));

  const links = {};
  const url = 'https://example.org/a_b?x=1&y=2';
  const literalEntity = 'https://example.org/a_b?x=&amp;y';
  tableFill(csv, `Name,Note\nA,${url}\nB,See ${literalEntity} for details`).fill?.(links);
  const linked = markdownHtml(links.text || '');
  is('CSV drop preserves underscores and query separators in a bare URL', linked.includes(
    '<td><a href="https://example.org/a_b?x=1&amp;y=2">https://example.org/a_b?x=1&amp;y=2</a></td>',
  ));
  is('CSV drop preserves entity-looking URL text and destinations literally', linked.includes(
    '<td>See <a href="https://example.org/a_b?x=&amp;amp;y">https://example.org/a_b?x=&amp;amp;y</a> for details</td>',
  ));
};
