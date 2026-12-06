// scripts/cases/chrome/csv-quoted-newline.mjs: Chart Import keeps a quoted CSV cell that holds a line break as one cell
// (a spreadsheet's export), a dropped .csv the same, and Export writes that cell back quoted, so Export then Update gives
// the same grid. Plain rows, a quote inside an unquoted cell and a quote left open read line by line, as before.
import { parseCsv, chartCsv, csvCell } from '../../../app/src/dialogs.js';
import { tableRows } from '../../../app/src/csv-drop.js';

export default ({ errors }) => {
  const same = (what, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) errors.push(`csv quoted newline: ${what}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`); };
  const grid = [['Label', 'Value'], ['Two\nlines', '5']];
  same('a quoted cell with a line break', parseCsv('Label,Value\n"Two\nlines",5'), grid);
  same('the same with Windows line ends', parseCsv('Label,Value\r\n"Two\r\nlines",5\r\n'), grid);
  same('Export quotes the cell', chartCsv(grid), 'Label,Value\n"Two\nlines",5');
  same('Export then Update', parseCsv(chartCsv(grid)), grid);
  same('csvCell quotes a line break', csvCell('a\nb'), '"a\nb"');
  same('a quoted cell with a line break and a doubled quote', parseCsv('Label,Value\n"Say ""hi""\nthere",2\nB,3'), [['Label', 'Value'], ['Say "hi"\nthere', '2'], ['B', '3']]);
  same('plain rows', parseCsv('Label,Value\nA,1\n\nB,2'), [['Label', 'Value'], ['A', '1'], ['B', '2']]);
  same('a quote inside an unquoted cell', parseCsv('Label,Value\n5" screen,1\nB,2'), [['Label', 'Value'], ['5" screen', '1'], ['B', '2']]);
  same('a quote left open', parseCsv('Label,Value\n"A,1\nB,2'), [['Label', 'Value'], ['"A', '1'], ['B', '2']]);
  same('a dropped .csv', tableRows({ name: 'two.csv', type: 'text/csv' }, 'Label,Value\n"Two\nlines",5\n'), grid);
};
