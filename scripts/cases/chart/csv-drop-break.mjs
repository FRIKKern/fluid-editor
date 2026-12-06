// scripts/cases/chart/csv-drop-break.mjs: a dropped .csv that is not a chart becomes a Markdown table (csv-drop.js
// markdownTable). A quoted cell holding a line break stays one table row, the break written <br> and the column padded
// by the written text; a table with no break is written as before.
import { markdownTable, tableFill } from '../../../app/src/csv-drop.js';

export default ({ is }) => {
  const md = markdownTable([['Name', 'Note'], ['A', 'one\ntwo']]), lines = md.split('\n');
  is(`csv drop break: a cell with a line break gives three lines (${JSON.stringify(md)})`, lines.length === 3);
  is(`csv drop break: the last row holds one<br>two (${JSON.stringify(lines[2])})`, lines[2] === '| A    | one<br>two |');
  is(`csv drop break: the header is padded by the written cell (${JSON.stringify(lines[0])})`, lines[0] === '| Name | Note       |' && lines[1] === '| ---- | ---------- |');
  const crlf = markdownTable([['Name', 'Note'], ['A', 'one\r\ntwo']]);
  is(`csv drop break: a \\r\\n break is one <br> too (${JSON.stringify(crlf)})`, crlf === md);
  const plain = markdownTable([['Name', 'Role'], ['Ana', 'Chef|Cook']]);
  is(`csv drop break: a table with no break is unchanged (${JSON.stringify(plain)})`, plain === '| Name | Role       |\n| ---- | ---------- |\n| Ana  | Chef\\|Cook |');
  const fill = tableFill({ name: 'Notes.csv' }, 'Name,Note\nA,"one\ntwo"\nB,three\n').fill, block = {};
  fill?.(block);
  is(`csv drop break: a dropped .csv with a quoted break makes a Markdown block, one row per record (${fill?.kind} ${JSON.stringify(block.text)})`, fill?.kind === 'Markdown' && block.text?.split('\n').length === 4 && block.text.includes('one<br>two'));
};
