// scripts/cases/chrome/table-cards-linear.mjs: a phone's table cards (table-cards.js labelCells) read a Markdown block's
// HTML in one pass. Each <table, <thead, <th, <tbody and <tr was found with /<name\b[^>]*>[\s\S]*?<\/name>/, which read
// on to the end from every one with no > or no closing tag after it; a <td with no > read on to the end looking for
// data-label=, and a header's tags were dropped with /<[^>]*>/, which did the same from every < with no >. 20,000 of any
// of them took 2.6 to 19 s at 60,000 (150,000 < about 10 s). Every table is labelled as before.
import { labelCells } from '../../../app/src/table-cards.js';

const N = 60000;
const LT = 150000;
const HEAD = '<table><thead><tr><th>Name</th><th>Price</th></tr></thead>';

export default ({ errors }) => {
  const same = (what, got, want) => { if (got !== want) errors.push(`table cards linear: ${what}: got ${JSON.stringify(got.length > 300 ? `${got.slice(0, 150)}…${got.slice(-150)}` : got)}`); };
  const fast = (what, html, want) => {
    const t = performance.now();
    const got = labelCells(html);
    const ms = performance.now() - t;
    if (ms > 1500) errors.push(`table cards linear: ${what} (${html.length} characters) took ${Math.round(ms)} ms`);
    same(what, got, want);
  };
  const kept = (what, html) => fast(what, html, html);

  kept('60,000 <table with no >', '<table '.repeat(N));
  kept('60,000 <table never closed', '<table>'.repeat(N));
  kept('60,000 <thead never closed', `<table>${'<thead>'.repeat(N)}</table>`);
  kept('60,000 <tbody never closed', `${HEAD}${'<tbody>'.repeat(N)}</table>`);
  kept('60,000 <tr never closed', `${HEAD}<tbody>${'<tr>'.repeat(N)}</tbody></table>`);
  fast('60,000 <th never closed', `<table><thead><tr><th>A</th>${'<th>'.repeat(N)}</tr></thead><tbody><tr><td>x</td></tr></tbody></table>`,
    `<table><thead><tr><th>A</th>${'<th>'.repeat(N)}</tr></thead><tbody><tr><td data-label="A">x</td></tr></tbody></table>`);
  fast('60,000 <td with no >', `${HEAD}<tbody><tr>${'<td '.repeat(N)}</tr></tbody></table>`,
    `${HEAD}<tbody><tr><td data-label="Name" <td data-label="Price" ${'<td '.repeat(N - 2)}</tr></tbody></table>`);
  fast('150,000 < in a header cell', `<table><thead><tr><th>a${'<'.repeat(LT)}</th></tr></thead><tbody><tr><td>x</td></tr></tbody></table>`,
    `<table><thead><tr><th>a${'<'.repeat(LT)}</th></tr></thead><tbody><tr><td data-label="a${'<'.repeat(LT)}">x</td></tr></tbody></table>`);

  same('each body cell gets its header words, tags dropped and spaces read as one',
    labelCells(`<table class="t"><thead><tr><th> <b>A&amp;B</b>\n x </th><th>"Q"</th><th></th></tr></thead><tbody><tr><td>1</td><TD x>2</TD><td>3</td></tr><tr><td>4</td></tr></tbody></table>`),
    '<table class="t"><thead><tr><th> <b>A&amp;B</b>\n x </th><th>"Q"</th><th></th></tr></thead><tbody><tr><td data-label="A&amp;B x">1</td><td data-label="&quot;Q&quot;" x>2</TD><td>3</td></tr><tr><td data-label="A&amp;B x">4</td></tr></tbody></table>');
  same('a cell that has its data-label keeps it and takes no column',
    labelCells('<table><thead><tr><th>A</th><th>B</th></tr></thead><tbody><tr><td DATA-LABEL="z">1</td><td>2</td></tr></tbody></table>'),
    '<table><thead><tr><th>A</th><th>B</th></tr></thead><tbody><tr><td DATA-LABEL="z">1</td><td data-label="A">2</td></tr></tbody></table>');
  same('only the first <thead counts, <thead and <tdx are not <th and <td',
    labelCells('<table><thead><tr><th>A</th></tr></thead><thead><tr><th>B</th></tr></thead><tbody><tr><tdx>0</tdx><td>1</td></tr></tbody></table>'),
    '<table><thead><tr><th>A</th></tr></thead><thead><tr><th>B</th></tr></thead><tbody><tr><tdx>0</tdx><td data-label="A">1</td></tr></tbody></table>');
  same('a < with no > in a header keeps the rest of its words',
    labelCells('<table><thead><tr><th><i>a</i> < b</th></tr></thead><tbody><tr><td>1</td></tr></tbody></table>'),
    '<table><thead><tr><th><i>a</i> < b</th></tr></thead><tbody><tr><td data-label="a < b">1</td></tr></tbody></table>');
  same('two tables each read their own header',
    labelCells('<table><thead><tr><th>A</th></tr></thead><tbody><tr><td>1</td></tr></tbody></table>p<table><thead><tr><th>B</th></tr></thead><tbody><tr><td>2</td></tr></tbody></table>'),
    '<table><thead><tr><th>A</th></tr></thead><tbody><tr><td data-label="A">1</td></tr></tbody></table>p<table><thead><tr><th>B</th></tr></thead><tbody><tr><td data-label="B">2</td></tr></tbody></table>');
  kept('a table with no header is kept', '<table><tbody><tr><td>1</td></tr></tbody></table>');
  kept('a table never closed is kept', '<table><thead><tr><th>A</th></tr></thead><tbody><tr><td>1</td></tr></tbody>');
  kept('text with no table is kept', 'no <table here, <td or <th either');
};
