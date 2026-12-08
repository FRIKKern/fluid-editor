// Compare print annotation with the parse5 tree and source locations. The parse5 8.1.1 dependency
// can be installed outside the repo with npm install --prefix <directory> parse5@8.1.1.
// Run with node scripts/check-print-html-parity.mjs <directory>/node_modules/parse5/dist/index.js.
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { printHrefs } from '../app/src/print-clean.js';

const parse5Entry = process.argv[2];
const { Parser, defaultTreeAdapter, html } = await import(parse5Entry ? pathToFileURL(resolve(parse5Entry)) : 'parse5');

const context = defaultTreeAdapter.createElement('div', html.NS.HTML, []);
const linkSource = /<a href="https:\/\/example\.test\/([^"]+)">/g;
class CdataParser extends Parser {
  // For markup declarations, WHATWG checks the adjusted node namespace even at an integration point.
  _setContextModes(current, tid) {
    super._setContextModes(current, tid);
    const tokenizer = this.tokenizer;
    if (tokenizer.withAdjustedNamespace) return;
    const declaration = tokenizer._stateMarkupDeclarationOpen;
    tokenizer._stateMarkupDeclarationOpen = (cp) => {
      const wasForeign = tokenizer.inForeignNode;
      const adjusted = this._getAdjustedCurrentElement();
      tokenizer.inForeignNode = adjusted ? this.treeAdapter.getNamespaceURI(adjusted) !== html.NS.HTML : false;
      try { declaration.call(tokenizer, cp); } finally { tokenizer.inForeignNode = wasForeign; }
    };
    tokenizer.withAdjustedNamespace = true;
  }
}

function oracleLinks(source) {
  const parser = CdataParser.getFragmentParser(context, { sourceCodeLocationInfo: true });
  parser.tokenizer.write(source, true);
  const real = new Set();
  function scan(node) {
    if (node.tagName === 'a' && node.attrs.some(({ name }) => name === 'href')) {
      const pos = node.sourceCodeLocation?.startTag?.startOffset;
      if (pos !== undefined) real.add(pos);
    }
    // Template contents are in a separate fragment and do not print.
    for (const child of node.childNodes ?? []) scan(child);
  }
  scan(parser.getFragment());
  return [...source.matchAll(linkSource)]
    .filter((a) => real.has(a.index)).map((a) => a[1]);
}
const printedLinks = (source) => [...printHrefs(source).matchAll(/data-print-href="example\.test\/([^"]+)"/g)].map((a) => a[1]);
const points = [
  ...['foreignObject', 'desc', 'title'].map((p) => [p, '<svg><'+p+'>', '</'+p+'></svg>']),
  ...['text/html', 'application/xhtml+xml'].map((encoding) => [
    encoding, '<math><annotation-xml encoding="'+encoding+'">', '</annotation-xml></math>',
  ]),
  ...['mi','mo','mn','ms','mtext'].map((p) => [p,'<math><'+p+'>','</'+p+'></math>']),
];
const link = (name) => '<a href="https://example.test/'+name+'">link</a>';
const cdata = (mark, text = '') => '<![CDATA[>'+text+link(mark)+']]>';
const contexts = [
  ['body', '', ''],
  ['existing form', '<form>', '</form>'],
  ['table', '<table>', '</table>'],
  ['table body', '<table><tbody>', '</tbody></table>'],
  ['table row', '<table><tbody><tr>', '</tr></tbody></table>'],
  ['table cell', '<table><tbody><tr><td>', '</td></tr></tbody></table>'],
  ['table caption', '<table><caption>', '</caption></table>'],
  ['column group', '<table><colgroup>', '</colgroup></table>'],
  ['table in form', '<form><table>', '</table></form>'],
  ['table in template', '<template><table>', '</table>'+link('still-in-template')+'</template>'],
  ['table row in template', '<template><table><tbody><tr>', '</tr></tbody></table></template>'],
  ['table cell in template', '<template><table><tr><td>', '</td></tr></table></template>'],
  ['template row without table', '<template><tr>', '</tr></template>'],
  ['template cell without table', '<template><td>', '</td></template>'],
  ['template section without table', '<template><tbody>', '</tbody></template>'],
  ['template caption without table', '<template><caption>', '</caption></template>'],
  ['template column group without table', '<template><colgroup>', '</colgroup></template>'],
  ['template in table', '<table><template>', '</template></table>'],
  ['template in form', '<form><template>', '</template></form>'],
];
const scenarios = [
  ['direct', '', ''],
  ['form', '<form>', '</form>'],
  ['form self-close', '<form/>', '</form>'],
  ['two forms', '<form><form>', '</form>'],
  ['form reset', '<form></form><form>', '</form>'],
  ['div form', '<div><form>', '</form></div>'],
  ['foreign after removal', '<form></form>', ''],
  ['inert starts', '<html><head><body><input type=hidden><col>', ''],
  ['inert ends', '</head></body></html></bogus>', ''],
  ['ordinary mismatch', '<span><div></span>', '</div>'],
  ['formatting mismatch', '<b><div></b>', '</div>'],
  ['formatting mismatch attributes', '<strong class=x><section></strong>', '</section>'],
  ['formatting with suffix', '<i><div><span></i>', '</div>'],
  ['formatting with prefix', '<em><span><div></em>', '</div>'],
  ['formatting with two blocks', '<u><div><section></u>', '</section></div>'],
  ['formatting without a block', '<b><i></b>', ''],
  ['formatting matched', '<b><div></div></b>', ''],
  ['form with formatting', '<form><b><div></b>', '</div></form>'],
  ['template form', '<template><form>', '</form></template>'],
  ['table with form', '<table><form>', '</form></table>'],
  ['table with cell form', '<table><tr><td><form>', '</form></td></tr></table>'],
  ['template literal close', '<form>', '</form>', '</template>'],
  ['real template', '<template>', '</template>', ''],
  ['form then table row', '<form><tr>', '</tr></form>'],
  ['table structure', '<tr><td>', '</td></tr>'],
];
let checks = 0, candidates = 0, failures = 0;
const failedTypes = new Map();
for (const [point, open, close] of points) for (const [contextName, pre, post] of contexts) {
  for (const [testName, before, after, literal = ''] of scenarios) {
    const source = pre+open+before+cdata('probe', literal)+after+cdata('restored')+close+link('past-point')+post+link('past-context');
    const expected = oracleLinks(source);
    const got = printedLinks(source);
    checks++;
    candidates += [...source.matchAll(linkSource)].length;
    if (String(got) !== String(expected)) {
      failures++;
      const label = `${contextName} / ${testName}`;
      if (!failedTypes.has(label)) failedTypes.set(label, {point, got, expected, count: 0});
      failedTypes.get(label).count++;
    }
  }
}
console.log(`parse5 parity: ${checks - failures}/${checks} inputs, ${candidates} source anchors, ${failures} discrepancies`);
for (const [label, difference] of failedTypes) console.log(label, JSON.stringify(difference));
if (failures) process.exitCode = 1;
