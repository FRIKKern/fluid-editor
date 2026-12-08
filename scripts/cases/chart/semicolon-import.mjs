// scripts/cases/chart/semicolon-import.mjs: a semicolon CSV from a European spreadsheet imports whole
// (chart-import-tables.js). A decimal comma ('A;1,5') ties the ';' and ',' on its line and still reads as semicolon,
// its values stored with a dot; a quoted cell holding a line break stays one cell. Comma, tab and Markdown read as before.
import { parseCsv } from '../../../app/src/dialogs.js';
import { tableKindOf } from '../../../app/src/chart-import-tables.js';

export default ({ is }) => {
  const j = JSON.stringify;
  const dec = parseCsv('Label;Value\nA;1,5\nB;2,25');
  is(`semicolon import: decimal commas give two columns (${j(dec)})`, j(dec) === j([['Label', 'Value'], ['A', '1.5'], ['B', '2.25']]));
  const brk = parseCsv('Label;Value\n"Two\nlines";5');
  is(`semicolon import: a quoted line break stays in its cell (${j(brk)})`, j(brk) === j([['Label', 'Value'], ['Two\nlines', '5']]));
  const crlf = parseCsv('Label;Value\r\n"Two\r\nlines";5\r\n');
  is(`semicolon import: CRLF ends records and stays verbatim inside quotes (${j(crlf)})`,
    j(crlf) === j([['Label', 'Value'], ['Two\r\nlines', '5']]));
  is(`semicolon import: a ';' inside a comma CSV's quotes keeps it comma (${tableKindOf('Name,Note\nA,"x;y"')})`, tableKindOf('Name,Note\nA,"x;y"') === 'csv');
  const comma = parseCsv('Label,Value\nA,"1,5"\n"Two\nlines",3');
  is(`semicolon import: a comma CSV reads as before (${j(comma)})`, j(comma) === j([['Label', 'Value'], ['A', '1.5'], ['Two\nlines', '3']]));
  const tab = parseCsv('a\tb\n1\t2');
  is(`semicolon import: a tab block reads as before (${j(tab)})`, j(tab) === j([['a', 'b'], ['1', '2']]));
  const md = parseCsv('| City | Sales |\n|---|---|\n| Oslo | 12 |');
  is(`semicolon import: a Markdown table reads as before (${j(md)})`, j(md) === j([['City', 'Sales'], ['Oslo', '12']]));
};
