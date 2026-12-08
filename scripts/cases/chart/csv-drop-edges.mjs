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
  is('CSV drop uses consistent comma columns even with more semicolons in the header', same(
    tableRows(csv, 'Name,Tea;Coffee;Juice\nAda,1\nGrace,2'),
    [['Name', 'Tea;Coffee;Juice'], ['Ada', '1'], ['Grace', '2']],
  ));
  is('CSV drop keeps ragged semicolon records and decimal commas', same(
    tableRows(csv, 'City;Quarter;Total\nOslo;3,25\nBergen;4,5;8'),
    [['City', 'Quarter', 'Total'], ['Oslo', '3,25', ''], ['Bergen', '4,5', '8']],
  ));

  const { fill } = tableFill(csv, 'Name,Note\nA,$1,\nB,=2+3,\nC,"*stock* <b>item</b> A\\|B &amp;"');
  const block = {};
  fill?.(block);
  const markup = markdownHtml(block.text || '');
  is('CSV drop keeps currency and formula values as text in a Markdown table', fill?.kind === 'Markdown' && markup.includes('<td>$1</td>') && markup.includes('<td>=2+3</td>'));
  is('CSV drop keeps Markdown punctuation, HTML, backslashes and entities as literal cell text', markup.includes('<td>*stock* &lt;b&gt;item&lt;/b&gt; A\\|B &amp;amp;</td>'));
};
