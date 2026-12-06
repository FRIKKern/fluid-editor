// scripts/cases/chart/csv-drop-blanks.mjs: a dropped .csv or .tsv reads its value cells as Chart Data does (csv-drop.js
// numberOf, readNumber): an empty value cell stays '' and the table is still a Bar Chart; '12 €' reads 12 and '1.5k' 1500.
// A column of words is still a table, and a body with no number at all is no chart.
import { tableKind, chartFromRows, tableFill } from '../../../app/src/csv-drop.js';

export default ({ is }) => {
  const blank = [['City', 'Sales'], ['Oslo', '1200'], ['Bergen', '']];
  is(`csv drop blanks: an empty value cell still gives chart (${tableKind(blank)})`, tableKind(blank) === 'chart');
  const data = chartFromRows(blank, 'Sales.csv').data;
  is(`csv drop blanks: chartFromRows keeps '' for Bergen (${JSON.stringify(data)})`, JSON.stringify(data) === JSON.stringify([['City', 'Sales'], ['Oslo', '1200'], ['Bergen', '']]));
  const fill = tableFill({ name: 'Sales.tsv' }, 'City\tSales\nOslo\t12 €\nRome\t1.5k\n').fill, block = {};
  fill?.(block);
  is(`csv drop blanks: a .tsv with '12 €' and '1.5k' makes a Chart reading 12 and 1500 (${fill?.kind} ${JSON.stringify(block.chartData)})`, fill?.kind === 'Chart' && JSON.stringify(block.chartData) === JSON.stringify([['City', 'Sales'], ['Oslo', '12'], ['Rome', '1500']]));
  const words = [['Name', 'Role'], ['Ana', 'Chef'], ['Bo', '']];
  is(`csv drop blanks: a column of words still gives table (${tableKind(words)})`, tableKind(words) === 'table');
  const empty = [['City', 'Sales'], ['Oslo', ''], ['Bergen', '']];
  is(`csv drop blanks: no number in the body gives table (${tableKind(empty)})`, tableKind(empty) === 'table');
};
