// scripts/cases/chart/tsv-drop-quotes.mjs: a dropped .tsv reads quoted cells as Chart Import does (csv-drop.js tableRows,
// chart-import-tables.js readDelimited): a quoted cell loses its quote marks, a doubled quote is one quote, and a tab inside
// quotes stays in the cell. An unquoted .tsv reads as before, cells trimmed and rows padded to one width.
import { tableRows, tableFill } from '../../../app/src/csv-drop.js';

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

export default ({ is }) => {
  const q = tableRows({ name: 'a.tsv' }, 'Label\tValue\n"Say ""hi"""\t12');
  is(`tsv drop quotes: a quoted cell loses its quotes (${JSON.stringify(q)})`, same(q, [['Label', 'Value'], ['Say "hi"', '12']]));
  const tab = tableRows({ name: 'a.tsv' }, 'Label\tValue\n"Oslo\tNorway"\t3\r\n');
  is(`tsv drop quotes: a tab inside quotes stays in the cell (${JSON.stringify(tab)})`, same(tab, [['Label', 'Value'], ['Oslo\tNorway', '3']]));
  const plain = tableRows({ name: 'b.TSV' }, 'Label\tA\tB\n x \t1\n\ny\t2\t3\n');
  is(`tsv drop quotes: an unquoted .tsv reads as before (${JSON.stringify(plain)})`, same(plain, [['Label', 'A', 'B'], ['x', '1', ''], ['y', '2', '3']]));
  const fill = tableFill({ name: 'Cities.tsv' }, 'City\tPeople\n"Oslo, Norway"\t700\n"Bergen, Norway"\t290\n').fill, block = {};
  fill?.(block);
  const labels = (block.chartData || []).slice(1).map((r) => r[0]);
  is(`tsv drop quotes: the chart's labels carry no quote marks (${fill?.kind} ${JSON.stringify(labels)})`, same(labels, ['Oslo, Norway', 'Bergen, Norway']));
};
