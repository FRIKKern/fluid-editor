// scripts/cases/chart/semicolon-import.mjs: a semicolon CSV from a European spreadsheet imports whole
// (chart-import-tables.js tableKindOf, readDelimited). Separators are counted outside quotes, so a value line with a
// decimal comma ('A;1,5') is still semicolon, and a quoted cell keeps its line break. Comma, tab and Markdown read as before.
import { parseCsv } from '../../../app/src/dialogs.js';
import { tableKindOf } from '../../../app/src/chart-import-tables.js';

export default ({ is }) => {
  const j = JSON.stringify;
  const commas = parseCsv('Label;Value\nA;1,5\nB;2,25');
  is(`semicolon import: decimal commas give two columns, 1.5 and 2.25 (${j(commas)})`, j(commas) === j([['Label', 'Value'], ['A', '1.5'], ['B', '2.25']]));
  is(`semicolon import: tableKindOf('Label;Value\\nA;1,5') is 'semicolon' (${tableKindOf('Label;Value\nA;1,5')})`, tableKindOf('Label;Value\nA;1,5') === 'semicolon');
  const broken = parseCsv('Label;Value\n"Two\nlines";5');
  is(`semicolon import: a quoted cell keeps its line break (${j(broken)})`, j(broken) === j([['Label', 'Value'], ['Two\nlines', '5']]));
  const crlf = parseCsv('Label;Value\r\n"Two\r\nlines";5\r\n');
  is(`semicolon import: \\r\\n line ends read the same (${j(crlf)})`, j(crlf) === j([['Label', 'Value'], ['Two\nlines', '5']]));
  const comma = parseCsv('Name,Note\nA,"x;y"\nB,"1,5"');
  is(`semicolon import: a comma CSV with a quoted ';' stays comma (${j(comma)})`, j(comma) === j([['Name', 'Note'], ['A', 'x;y'], ['B', '1,5']]));
  is(`semicolon import: plain comma CSV reads as before (${j(parseCsv('a,b\n1,2'))})`, j(parseCsv('a,b\n1,2')) === j([['a', 'b'], ['1', '2']]));
  is(`semicolon import: a tab block reads as before (${j(parseCsv('a\tb\n1\t2'))})`, j(parseCsv('a\tb\n1\t2')) === j([['a', 'b'], ['1', '2']]));
  const md = parseCsv('| City | Sales |\n|---|---|\n| Oslo | 12 |');
  is(`semicolon import: a Markdown table reads as before (${j(md)})`, j(md) === j([['City', 'Sales'], ['Oslo', '12']]));
};
