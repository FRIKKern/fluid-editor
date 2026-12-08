import { TABLE_FILTER_SCRIPT } from '../../../app/src/table-filter.js';
import { TABLE_COPY_SCRIPT } from '../../../app/src/table-copy.js';

class Element {
  constructor(tag, text = '') {
    this.tagName = tag.toUpperCase();
    this.nodeType = 1;
    this.textContent = text;
    this.children = [];
    this.dataset = {};
    this.events = {};
    this.className = '';
    this.hidden = false;
    this.colSpan = this.rowSpan = 1;
  }
  get childNodes() { return [...(this.text ? [{ nodeType: 3, data: this.text }] : []), ...this.children]; }
  get textContent() { return this.text + this.children.map((child) => child.textContent).join(''); }
  set textContent(text) { this.text = text; this.children = []; }
  get classList() { return { contains: (name) => this.className === name }; }
  get tBodies() { return this.children.filter((el) => el.tagName === 'TBODY'); }
  get rows() { return this.tagName === 'TABLE' ? this.children.flatMap((el) => el.rows) : this.children; }
  get cells() { return this.children; }
  get sectionRowIndex() { return this.parentElement.rows.indexOf(this); }
  get nextElementSibling() { return this.parentElement.children[this.parentElement.children.indexOf(this) + 1]; }
  get isConnected() { return this.tagName === 'BODY' || !!this.parentElement?.isConnected; }
  getClientRects() { return [{}]; }
  append(...children) { for (const child of children) { child.parentElement = this; this.children.push(child); } }
  before(child) { child.parentElement = this.parentElement; this.parentElement.children.splice(this.parentElement.children.indexOf(this), 0, child); }
  after(child) { child.parentElement = this.parentElement; this.parentElement.children.splice(this.parentElement.children.indexOf(this) + 1, 0, child); }
  replaceWith(child) { this.before(child); this.remove(); }
  remove() { if (this.parentElement) this.parentElement.children.splice(this.parentElement.children.indexOf(this), 1); this.parentElement = null; }
  setAttribute() {}
  addEventListener(event, fn) { this.events[event] = fn; }
}

const node = (tag, ...children) => {
  const el = new Element(tag);
  el.append(...children);
  return el;
};
const td = (text, props) => Object.assign(new Element('td', text), props);
const row = (...values) => node('tr', ...values.map((v) => typeof v === 'string' ? td(v) : v));
const nestedCell = () => node('td', node('table', node('tbody', row('Public', td('Private', { hidden: true }),
  td('Undisplayed', { style: { display: 'none' } }), td('Invisible', { style: { visibility: 'hidden' } })))));

const page = (table) => {
  const clipboard = {};
  const doc = {
    head: node('head'), body: node('body', table), createElement: (tag) => new Element(tag), querySelectorAll: () => [table],
    addEventListener(_event, fn) { this.onCopy = fn; },
    removeEventListener() { this.onCopy = null; },
    execCommand() { this.onCopy({ clipboardData: { setData: (type, data) => { clipboard[type] = data; } }, preventDefault() {} }); },
    defaultView: {
      navigator: {}, MutationObserver: class { observe() {} }, setTimeout() {}, clearTimeout() {},
      getComputedStyle: (el) => ({ display: 'table-cell', visibility: 'visible', ...el.style }),
    },
  };
  return { doc, clipboard };
};

export default ({ query }) => {
  const hiddenCell = td('Tromsø', { hidden: true, colSpan: 2, rowSpan: 2 });
  const undisplayedCell = td('Tromsø', { style: { display: 'none' } });
  const invisibleCell = td('Tromsø', { style: { visibility: 'hidden' } });
  const first = node('tbody', row('Rome', 'Cafe', hiddenCell), row('Oslo', 'Cafe', undisplayedCell),
    row('Bergen', 'Cafe', invisibleCell), row('Paris', 'Cafe', nestedCell()));
  const match = row('Tromsø', 'Café');
  const hidden = Object.assign(row('Tromsø', 'Café'), { hidden: true });
  const second = node('tbody', match, hidden, row('Madrid'), row('Dublin'), row('Prague'));
  const table = node('table', first, second);
  const { doc } = page(table);
  new Function('document', TABLE_FILTER_SCRIPT)(doc);
  const input = doc.body.children.find((el) => el.className === 'table-filter')?.children[1];
  query(!!input, 'Table filter counts eight visible rows across both table bodies');
  let matched = false, emptyResult = false, restored = false;
  if (input) {
    const count = doc.body.children.find((el) => el.className === 'table-filter-count');
    input.value = 'tromso cafe';
    input.events.input();
    matched = table.rows.filter((r) => !r.hidden).length === 1 && !match.hidden && count.textContent === 'Showing 1 of 8 rows';
    for (const value of ['private', 'undisplayed', 'invisible', 'public']) {
      input.value = value;
      input.events.input();
      query(count.textContent === `Showing ${value === 'public' ? 1 : 0} of 8 rows`,
        `Table filter searches visible nested text for ${value}`);
    }
    input.value = 'absent';
    input.events.input();
    emptyResult = table.tBodies.at(-1).className === 'table-filter-none' && count.textContent === 'Showing 0 of 8 rows';
    input.events.keydown({ key: 'Escape', preventDefault() {} });
    restored = table.tBodies.length === 2 && hidden.hidden && table.rows.filter((r) => !r.hidden).length === 8;
  }
  query(matched, 'Table filter matches words in a later body and ignores hidden rows and cells');
  query(emptyResult, 'Table filter shows one empty result after the last body');
  query(restored, 'Clearing the table filter restores its rows and leaves authored hidden rows hidden');

  const merged = td('Merged', { colSpan: 2, rowSpan: 0 });
  const note = td('Say "hi"\tthereagain < & >', { innerText: 'Say "hi"\tthere\nagain < & >' });
  const records = node('tbody', row(merged, note, '5'), Object.assign(row('Hidden', '6'), { hidden: true }), row('Last'));
  const later = node('tbody', Object.assign(row(td('Private', { rowSpan: 2 }), '99'), { hidden: true }), row('After'));
  const empty = Object.assign(node('tbody', row('No rows match')), { className: 'table-filter-none' });
  const copyTable = (...groups) => {
    const { doc, clipboard } = page(node('table', ...groups));
    new Function('document', TABLE_COPY_SCRIPT)(doc);
    doc.body.children[0].children.find((el) => el.tagName === 'BUTTON')?.events.click();
    return clipboard;
  };
  const copied = copyTable(records, later, empty);
  query(copied['text/plain'] === 'Merged\t\t"Say ""hi""\tthere\nagain < & >"\t5\n\t\tLast\t\n\tAfter\t\t', `Table copy quotes cells and keeps visible columns aligned: ${JSON.stringify(copied['text/plain'])}`);
  query(copied['text/html'] === '<table><tr><td colspan="2" rowspan="2">Merged</td><td>Say "hi"\tthere<br>again &lt; &amp; &gt;</td><td>5</td></tr><tr><td>Last</td><td></td></tr><tr><td></td><td>After</td><td></td><td></td></tr></table>', `Table copy keeps visible merges and escapes HTML: ${copied['text/html']}`);

  const undisplayed = (el) => Object.assign(el, { style: { display: 'none' } });
  const visible = copyTable(
    undisplayed(node('thead', row('Hidden header'))),
    node('tbody', row('Oslo', '5'), undisplayed(row('Hidden row', '6'))),
    undisplayed(node('tbody', row('Hidden body'))),
    undisplayed(node('tfoot', row('Hidden footer'))),
  );
  query(visible['text/plain'] === 'Oslo\t5', 'Table copy omits CSS-hidden rows and row groups from plain text');
  query(visible['text/html'] === '<table><tr><td>Oslo</td><td>5</td></tr></table>',
    'Table copy omits CSS-hidden rows and row groups from HTML');

  const cells = copyTable(node('tbody', row('Rome', td('Private', { hidden: true, colSpan: 2, rowSpan: 2 }), 'Cafe'),
    row(td('Private', { style: { display: 'none' } }), 'Oslo', td('Private', { style: { visibility: 'hidden' } }))));
  query(cells['text/plain'] === 'Rome\tCafe\nOslo\t' &&
    cells['text/html'] === '<table><tr><td>Rome</td><td>Cafe</td></tr><tr><td>Oslo</td><td></td></tr></table>',
  'Table copy omits hidden cells and preserves the column position of invisible cells');

  const unrendered = nestedCell();
  unrendered.getClientRects = () => [];
  unrendered.innerText = unrendered.textContent;
  const nested = copyTable(node('tbody', row('Paris', unrendered)));
  query(nested['text/plain'] === 'Paris\tPublic' && nested['text/html'] === '<table><tr><td>Paris</td><td>Public</td></tr></table>',
    'Table copy includes only visible nested text in both clipboard formats');

  const signed = copyTable(node('tbody', row('-12.50', '+47 555 0100', '-1\u202f234,50', '+2.5e-3', '+2-1', ' \t-12.50')));
  query(signed['text/plain'] === "-12.50\t+47 555 0100\t-1\u202f234,50\t+2.5e-3\t'+2-1\t\"' \t-12.50\"" &&
    signed['text/html'] === "<table><tr><td>-12.50</td><td>+47 555 0100</td><td>-1\u202f234,50</td><td>+2.5e-3</td><td>'+2-1</td><td>' \t-12.50</td></tr></table>",
  'Table copy preserves signed numbers and phones while guarding arithmetic and leading tabs');

  const formulas = copyTable(node('tbody', row('=1+1', '+2+2', '-3+3', '@SUM(4)', '\titem', '\ritem', '  =5+5', 'Ordinary "text"')));
  const plain = ["'=1+1", "'+2+2", "'-3+3", "'@SUM(4)", `"'\titem"`, `"'\nitem"`, "'  =5+5", '"Ordinary ""text"""'].join('\t');
  const html = `<table><tr><td>'=1+1</td><td>'+2+2</td><td>'-3+3</td><td>'@SUM(4)</td><td>'\titem</td><td>'<br>item</td><td>'  =5+5</td><td>Ordinary "text"</td></tr></table>`;
  query(formulas['text/plain'] === plain && formulas['text/html'] === html,
    'Table copy writes formula-like values as text in both clipboard formats');
};
