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
    this.style = {};
    this.attributes = new Map();
    this.observers = new Map();
    this.value = '';
    this.colSpan = this.rowSpan = 1;
  }
  get childNodes() { return [...(this.text ? [{ nodeType: 3, data: this.text }] : []), ...this.children]; }
  get textContent() { return this.text + this.children.map((child) => child.textContent).join(''); }
  set textContent(text) { this.text = text; this.children = []; }
  get classList() { return { contains: (name) => this.className === name }; }
  get tBodies() { return this.children.filter((el) => el.tagName === 'TBODY'); }
  get rows() { return this.tagName === 'TABLE' ? this.children.flatMap((el) => el.rows) : this.children; }
  get cells() { return this.children; }
  get nextElementSibling() { return this.parentElement.children[this.parentElement.children.indexOf(this) + 1]; }
  get isConnected() { return this.tagName === 'BODY' || !!this.parentElement?.isConnected; }
  getClientRects() { return [{}]; }
  append(...children) {
    for (const child of children) {
      child.remove();
      child.parentElement = this;
      this.children.push(child);
    }
    if (children.length) this.notify({ type: 'childList', target: this });
  }
  before(child) { child.parentElement = this.parentElement; this.parentElement.children.splice(this.parentElement.children.indexOf(this), 0, child); }
  after(child) { child.parentElement = this.parentElement; this.parentElement.children.splice(this.parentElement.children.indexOf(this) + 1, 0, child); }
  replaceWith(child) { this.before(child); this.remove(); }
  remove() {
    const parent = this.parentElement;
    if (!parent) return;
    parent.children.splice(parent.children.indexOf(this), 1);
    this.parentElement = null;
    parent.notify({ type: 'childList', target: parent });
  }
  get hidden() {
    const value = this.getAttribute('hidden');
    return value === 'until-found' ? value : value !== null;
  }
  set hidden(value) {
    if (value) this.setAttribute('hidden', '');
    else this.removeAttribute('hidden');
  }
  getAttribute(name) { return this.attributes.get(name) ?? null; }
  setAttribute(name, value) {
    this.attributes.set(name, String(value));
    this.attributeChanged(name);
  }
  removeAttribute(name) {
    if (this.attributes.delete(name)) this.attributeChanged(name);
  }
  attributeChanged(name) {
    this.notify({ type: 'attributes', target: this, attributeName: name });
  }
  notify(record) {
    for (let node = this; node; node = node.parentElement) {
      for (const [observer, options] of node.observers) {
        if ((node === this || options.subtree) &&
            (record.type === 'childList' ? options.childList : options.attributeFilter?.includes(record.attributeName))) {
          observer.records.push(record);
        }
      }
    }
  }
  addEventListener(event, fn) { this.events[event] = fn; }
}

const node = (tag, ...children) => {
  const el = new Element(tag);
  el.append(...children);
  return el;
};
const td = (text, props) => Object.assign(new Element('td', text), props);
const row = (...values) => node('tr', ...values.map((v) => typeof v === 'string' ? td(v) : v));
const styled = (el, style) => Object.assign(el, { style: { ...el.style, ...style } });
const undisplayed = (el) => styled(el, { display: 'none' });
const concealed = (el, visibility) => styled(el, { visibility });
const nestedCell = () => node('td', node('table', node('tbody', row('Public', td('Private', { hidden: true }),
  td('Undisplayed', { style: { display: 'none' } }), td('Invisible', { style: { visibility: 'hidden' } })))));

const page = (root, table = root) => {
  const clipboard = {};
  const observers = [];
  const getComputedStyle = (el) => ({
    display: el.hidden || el.className === 'closed' ? 'none' : 'table-cell',
    visibility: el.style?.visibility ?? (el.parentElement ? getComputedStyle(el.parentElement).visibility : 'visible'),
    ...el.style,
  });
  const doc = {
    head: node('head'), body: node('body', root), createElement: (tag) => new Element(tag), querySelectorAll: () => [table].flat(),
    addEventListener(_event, fn) { this.onCopy = fn; },
    removeEventListener() { this.onCopy = null; },
    execCommand() { this.onCopy({ clipboardData: { setData: (type, data) => { clipboard[type] = data; } }, preventDefault() {} }); },
    defaultView: {
      navigator: {},
      MutationObserver: class {
        records = [];
        targets = new Set();
        constructor(callback) { this.callback = callback; observers.push(this); }
        observe(target, options) { target.observers.set(this, options); this.targets.add(target); }
        disconnect() {
          for (const target of this.targets) target.observers.delete(this);
          this.targets.clear();
          this.records = [];
        }
        takeRecords() { return this.records.splice(0); }
      },
      addEventListener() {}, setTimeout() {}, clearTimeout() {},
      getComputedStyle,
    },
  };
  doc.documentElement = node('html', doc.head, doc.body);
  const flush = () => {
    for (let i = 0; observers.some((observer) => observer.records.length); i++) {
      if (i === 20) throw new Error('Table observers did not settle');
      for (const observer of observers) {
        const records = observer.takeRecords();
        if (records.length) observer.callback(records);
      }
    }
  };
  const change = (target, attributeName, update) => {
    update(target);
    if (attributeName !== 'hidden') target.attributeChanged(attributeName);
    flush();
  };
  return { doc, clipboard, change, flush };
};

export function rowOwnershipRegressions({ query }) {
  const makeTable = (letter) => node('table', node('tbody', ...Array.from({ length: 9 }, (_, i) => row(`${letter} ${i}`))));
  const a = makeTable('A'), b = makeTable('B');
  const wrapper = node('div', a, b);
  const { doc, flush } = page(wrapper, [a, b]);
  new Function('document', TABLE_FILTER_SCRIPT)(doc);
  const [filterA, filterB] = wrapper.children.filter((el) => el.className === 'table-filter');
  const filter = (box, value) => {
    box.children[1].value = value;
    box.children[1].events.input();
    flush();
  };
  const shown = (table) => table.rows.filter((row) => !row.hidden).map((row) => row.textContent).join(', ');
  const moved = b.rows[1];
  filter(filterA, 'A 0');
  filter(filterB, 'B 0');
  a.tBodies[0].append(moved);
  flush();
  query(shown(a) === 'A 0' && shown(b) === 'B 0' && moved.getAttribute('data-table-filter-hidden') === '',
    'Moving a filtered-out row into an earlier filtered table gives the destination ownership');
  filter(filterB, '');
  query(shown(a) === 'A 0' && b.rows.every((r) => !r.hidden), 'Clearing the source filter leaves the moved row hidden');
  filter(filterA, 'B 1');
  query(shown(a) === 'B 1', 'The destination filter can match the incoming row');

  const authored = styled(row('Find me'), { display: 'block' });
  authored.setAttribute('hidden', 'until-found');
  a.tBodies[0].append(authored);
  flush();
  const css = doc.head.children[0].textContent;
  query(css.includes('tr[data-table-filter-hidden][hidden]') && !css.includes(' tr[hidden]') &&
    authored.getAttribute('data-table-filter-hidden') === null, 'Filter CSS hides only filter-owned rows, including with inline display');
  filter(filterA, '');
  query(authored.hidden === 'until-found' && authored.style.display === 'block' && shown(a).split(', ').length === 10,
    'Clearing the filter preserves an authored until-found row and its inline display');
  authored.removeAttribute('hidden');
  flush();
  query(shown(a).endsWith('Find me'), 'The filter respects a revealed until-found row');
}

export default ({ query }) => {
  rowOwnershipRegressions({ query });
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

  const cityPage = (length) => {
    const rows = Array.from({ length }, (_, i) => row(`City ${i}`));
    const table = node('table', node('tbody', ...rows));
    const { doc, flush } = page(table);
    new Function('document', TABLE_FILTER_SCRIPT)(doc);
    const box = doc.body.children.find((el) => el.className === 'table-filter');
    const count = doc.body.children.find((el) => el.className === 'table-filter-count');
    const filter = (value) => {
      box.children[1].value = value;
      box.children[1].events.input();
      flush();
    };
    return { rows, box, count, filter, flush };
  };
  const eight = cityPage(8);
  eight.filter('City 0');
  eight.rows[1].setAttribute('hidden', 'until-found');
  eight.flush();
  query(eight.rows[1].getAttribute('hidden') === 'until-found' && eight.box.hidden && !eight.rows[2].hidden,
    'Authoring hidden on a filtered row preserves until-found and rechecks the eight-row threshold');
  eight.filter('');
  query(eight.rows[1].getAttribute('hidden') === 'until-found', 'Clearing the filter keeps the authored until-found value');
  eight.rows[1].removeAttribute('hidden');
  eight.flush();
  query(!eight.rows[1].hidden && !eight.box.hidden, 'Removing authored hidden reveals the row and the filter');

  const nine = cityPage(9);
  const edited = nine.rows[1];
  for (const value of ['', 'hidden', 'until-found']) {
    nine.filter('City 0');
    edited.setAttribute('hidden', value);
    if (value !== '') nine.flush();
    nine.filter('City 1');
    query(edited.getAttribute('hidden') === value && nine.count.textContent === 'Showing 0 of 8 rows',
      `The filter retains authored hidden=${JSON.stringify(value)} and excludes that row from matching`);
    nine.filter('');
    query(edited.getAttribute('hidden') === value && nine.rows.slice(2).every((r) => !r.hidden),
      `Clearing the filter preserves hidden=${JSON.stringify(value)} and reveals filter-owned rows`);
    edited.removeAttribute('hidden');
    nine.flush();
  }
  nine.filter('City 0');
  edited.setAttribute('hidden', 'until-found');
  nine.flush();
  edited.removeAttribute('hidden');
  nine.flush();
  query(edited.hidden && nine.count.textContent === 'Showing 1 of 9 rows',
    'Removing authored hidden during a filter lets a nonmatching row be hidden by the filter again');
  edited.setAttribute('hidden', 'hidden');
  edited.removeAttribute('hidden');
  nine.flush();
  query(edited.hidden, 'An authored set and remove in one observer batch reapplies an active filter');
  nine.filter('City 1');
  query(!edited.hidden && nine.rows[0].hidden, 'Changing the filter reveals a newly matching row');

  const towns = ['Rome', 'Oslo', 'Bergen', 'Paris', 'Tromsø', 'Madrid', 'Dublin', 'Prague'];
  const cssHiddenGroup = undisplayed(node('tbody', row('Secret')));
  const collapsedGroup = concealed(node('tbody', row('Secret')), 'collapse');
  const cssHiddenRow = undisplayed(row('Secret'));
  const invisibleRow = concealed(row('Secret'), 'hidden');
  const publicRows = node('tbody', ...towns.map((town) => row(town)));
  const cssTable = node('table', publicRows, cssHiddenGroup);
  const cssDoc = page(cssTable).doc;
  new Function('document', TABLE_FILTER_SCRIPT)(cssDoc);
  const cssInput = cssDoc.body.children.find((el) => el.className === 'table-filter')?.children[1];
  const cssCount = cssDoc.body.children.find((el) => el.className === 'table-filter-count');
  if (cssInput) {
    cssInput.value = 'Secret';
    cssInput.events.input();
  }
  query(cssCount?.textContent === 'Showing 0 of 8 rows' && publicRows.nextElementSibling.className === 'table-filter-none',
    'Table filter excludes a display-none body from the result count and shows the empty state');
  publicRows.append(cssHiddenRow, invisibleRow);
  cssTable.append(collapsedGroup);
  if (cssInput) cssInput.events.input();
  query(cssCount?.textContent === 'Showing 0 of 8 rows', 'Table filter excludes CSS-hidden rows and collapsed bodies');
  if (cssInput) {
    cssInput.value = 'Oslo';
    cssInput.events.input();
  }
  query(cssCount?.textContent === 'Showing 1 of 8 rows' && !publicRows.rows[1].hidden && publicRows.rows[0].hidden,
    'Table filter can match a row it previously hid');
  if (cssInput) cssInput.events.keydown({ key: 'Escape', preventDefault() {} });
  query(cssCount?.textContent === '' && publicRows.rows.every((r) => !r.hidden),
    'Clearing the table filter restores filtered rows without changing CSS-hidden rows');

  const visibleRow = (label) => concealed(row(label), 'visible');
  const restoredGroup = () => concealed(node('tbody', row('Secret'), visibleRow('Reykjavík')), 'hidden');
  const excludedGroups = () => [
    undisplayed(node('tbody', visibleRow('Secret'))),
    Object.assign(node('tbody', visibleRow('Secret')), { hidden: true }),
    concealed(node('tbody', visibleRow('Secret')), 'collapse'),
  ];
  const overrideGroup = restoredGroup();
  const overrideTable = node('table', node('tbody', ...towns.map((town) => row(town))), overrideGroup, ...excludedGroups());
  const overrideDoc = page(overrideTable).doc;
  new Function('document', TABLE_FILTER_SCRIPT)(overrideDoc);
  const overrideInput = overrideDoc.body.children.find((el) => el.className === 'table-filter')?.children[1];
  const overrideCount = overrideDoc.body.children.find((el) => el.className === 'table-filter-count');
  for (const [value, hits] of [['Reykjavik', 1], ['Secret', 0]]) {
    if (overrideInput) {
      overrideInput.value = value;
      overrideInput.events.input();
    }
    query(overrideCount?.textContent === `Showing ${hits} of 9 rows` && overrideGroup.rows[1].hidden === !hits,
      `Table filter counts CSS-visible rows across row groups when searching for ${value}`);
  }

  const visibleCell = (label) => concealed(td(label), 'visible');
  const overrideCells = () => concealed(row(td('Secret sibling'), visibleCell('Reykjavík'),
    node('td', new Element('span', 'Secret ancestor'), concealed(new Element('span', 'Akureyri'), 'visible'))), 'hidden');
  const blockedRows = () => [
    concealed(row(visibleCell('Secret collapsed row')), 'collapse'),
    undisplayed(row(visibleCell('Secret undisplayed row'))),
    Object.assign(row(visibleCell('Secret hidden row')), { hidden: true }),
    concealed(row(undisplayed(visibleCell('Secret undisplayed cell'))), 'hidden'),
    concealed(row(Object.assign(visibleCell('Secret hidden cell'), { hidden: true })), 'hidden'),
    concealed(row(concealed(node('td', concealed(new Element('span', 'Secret collapsed cell'), 'visible')), 'collapse')), 'hidden'),
  ];
  const cellOverrideRow = overrideCells();
  const withCellOverride = node('table', node('tbody', ...towns.map((town) => row(town)), cellOverrideRow, ...blockedRows()));
  const cellOverrideDoc = page(withCellOverride).doc;
  new Function('document', TABLE_FILTER_SCRIPT)(cellOverrideDoc);
  const cellOverrideInput = cellOverrideDoc.body.children.find((el) => el.className === 'table-filter')?.children[1];
  const cellOverrideCount = cellOverrideDoc.body.children.find((el) => el.className === 'table-filter-count');
  for (const [value, hits] of [['Reykjavik', 1], ['Akureyri', 1], ['Secret', 0]]) {
    if (cellOverrideInput) {
      cellOverrideInput.value = value;
      cellOverrideInput.events.input();
    }
    query(cellOverrideCount?.textContent === `Showing ${hits} of 9 rows` && cellOverrideRow.hidden === !hits,
      `Table filter respects cell and descendant visibility overrides when searching for ${value}`);
  }
  const atThreshold = node('table', node('tbody', ...towns.slice(1).map((town) => row(town)), overrideCells()));
  const thresholdDoc = page(atThreshold).doc;
  new Function('document', TABLE_FILTER_SCRIPT)(thresholdDoc);
  query(thresholdDoc.body.children.some((el) => el.className === 'table-filter'),
    'A row with a visible cell override counts toward the filter threshold');

  const shortTable = node('table', node('tbody', ...towns.slice(1).map((town) => row(town)), concealed(row('Secret'), 'collapse')));
  const shortDoc = page(shortTable).doc;
  new Function('document', TABLE_FILTER_SCRIPT)(shortDoc);
  query(!shortDoc.body.children.some((el) => el.className === 'table-filter'), 'A CSS-collapsed row does not count toward the filter threshold');

  for (const scroll of [false, true]) {
    const publicTable = node('table', node('tbody', ...towns.map(visibleRow)), node('tfoot', row('Secret')));
    const anchor = scroll ? Object.assign(node('div', publicTable), { className: 'fe-table-scroll' }) : publicTable;
    const wrapper = concealed(node('div', anchor), 'hidden');
    const { doc, clipboard } = page(wrapper, publicTable);
    new Function('document', TABLE_FILTER_SCRIPT)(doc);
    new Function('document', TABLE_COPY_SCRIPT)(doc);
    const filter = wrapper.children.find((el) => el.className === 'table-filter')?.children[1];
    const copy = wrapper.children.find((el) => el.className === 'table-copy')?.children.find((el) => el.tagName === 'BUTTON');
    const { getComputedStyle } = doc.defaultView;
    const target = scroll ? 'scrolled table' : 'table';
    query(!!copy && copy.type === 'button' && getComputedStyle(copy).visibility === 'visible' &&
      !!filter && filter.type === 'search' && getComputedStyle(filter).visibility === 'visible',
    `Copy and Filter are visible on a ${target} with visible rows inside a visibility-hidden wrapper`);
    if (filter) { filter.value = 'Oslo'; filter.events.input(); }
    if (copy) copy.events.click();
    const count = wrapper.children.find((el) => el.className === 'table-filter-count');
    query(count?.textContent === 'Showing 1 of 8 rows' && getComputedStyle(count).visibility === 'visible' &&
      getComputedStyle(publicTable).visibility === 'hidden' && clipboard['text/plain'] === 'Oslo',
    `Filter reports the visible rows and Copy omits hidden content on a ${target} inside a visibility-hidden wrapper`);
    if (filter) { filter.value = 'Absent'; filter.events.input(); }
    const none = publicTable.tBodies.at(-1);
    query(none.className === 'table-filter-none' && getComputedStyle(none.rows[0]).visibility === 'visible',
      `The empty state is visible on a ${target} inside a visibility-hidden wrapper`);
  }
  for (const [state, hide] of [
    ['display:none on the table', (table) => node('div', undisplayed(table))],
    ['display:none on the wrapper', (table) => undisplayed(node('div', table))],
    ['hidden on the table', (table) => node('div', Object.assign(table, { hidden: true }))],
    ['hidden on the wrapper', (table) => Object.assign(node('div', table), { hidden: true })],
    ['visibility:hidden throughout', (table) => concealed(node('div', table), 'hidden')],
  ]) {
    const rows = state === 'visibility:hidden throughout' ? towns.map((town) => row(town)) : towns.map(visibleRow);
    const table = node('table', node('tbody', ...rows));
    const wrapper = hide(table);
    const { doc } = page(wrapper, table);
    new Function('document', TABLE_FILTER_SCRIPT)(doc);
    new Function('document', TABLE_COPY_SCRIPT)(doc);
    query(wrapper.children.length === 1 && wrapper.children[0] === table, `No Copy or Filter controls with ${state}`);
  }

  const copyButton = (wrapper) => wrapper.children.find((el) => el.className === 'table-copy')
    ?.children.find((el) => el.className === 'table-copy-button');
  const filterBox = (wrapper) => wrapper.children.find((el) => el.className === 'table-filter');
  const available = (control) => !!control && !control.hidden;
  const twoCells = node('table', node('tbody', row('Oslo', '5')));
  const hiddenWrapper = undisplayed(node('div', twoCells));
  const revealCopy = page(hiddenWrapper, twoCells);
  new Function('document', TABLE_COPY_SCRIPT)(revealCopy.doc);
  query(!copyButton(hiddenWrapper), 'Copy is absent before the two-cell table is revealed');
  revealCopy.change(hiddenWrapper, 'style', (el) => styled(el, { display: 'block' }));
  const revealedButton = copyButton(hiddenWrapper);
  revealedButton?.events.click();
  query(available(revealedButton) && revealCopy.clipboard['text/plain'] === 'Oslo\t5',
    'Copy is available after setting the wrapper display to block without a child mutation');

  const invisibleBody = concealed(node('tbody', row('Oslo', '5')), 'hidden');
  const visibleTable = node('table', invisibleBody);
  const visibleWrapper = node('div', visibleTable);
  const revealBody = page(visibleWrapper, visibleTable);
  new Function('document', TABLE_COPY_SCRIPT)(revealBody.doc);
  query(!copyButton(visibleWrapper), 'A visible table with only a visibility-hidden tbody has no Copy button');
  revealBody.change(invisibleBody.rows[0].cells[1], 'style', (el) => concealed(el, 'visible'));
  const bodyButton = copyButton(visibleWrapper);
  bodyButton?.events.click();
  query(available(bodyButton) && revealBody.clipboard['text/plain'] === '\t5',
    'An explicitly visible cell in a visibility-hidden tbody enables Copy');
  revealBody.change(invisibleBody.rows[0].cells[1], 'style', (el) => concealed(el, 'hidden'));
  revealBody.clipboard['text/plain'] = 'before';
  bodyButton?.events.click();
  query(!available(bodyButton) && revealBody.clipboard['text/plain'] === 'before',
    'Copy becomes unavailable and leaves the clipboard alone when the last visible cell is hidden');

  const filterBody = node('tbody', ...towns.map((town) => row(town, 'Cafe')));
  const filterTable = node('table', filterBody);
  const filterWrapper = undisplayed(node('div', filterTable));
  const revealFilter = page(filterWrapper, filterTable);
  new Function('document', TABLE_FILTER_SCRIPT)(revealFilter.doc);
  new Function('document', TABLE_COPY_SCRIPT)(revealFilter.doc);
  const bothAvailable = () => available(filterBox(filterWrapper)) && available(copyButton(filterWrapper));
  query(!filterBox(filterWrapper), 'Filter is absent before the eight-row table is revealed');
  revealFilter.change(filterWrapper, 'style', (el) => styled(el, { display: 'block' }));
  query(bothAvailable(), 'A style-only wrapper reveal enables Filter and Copy');
  revealFilter.change(filterWrapper, 'style', (el) => { delete el.style.display; });
  for (const [attribute, hide, show] of [
    ['hidden', (el) => { el.hidden = true; }, (el) => { el.hidden = false; }],
    ['class', (el) => { el.className = 'closed'; }, (el) => { el.className = ''; }],
  ]) {
    revealFilter.change(filterWrapper, attribute, hide);
    query(!available(filterBox(filterWrapper)) && !available(copyButton(filterWrapper)), `The wrapper's ${attribute} hides Filter and Copy`);
    revealFilter.change(filterWrapper, attribute, show);
    query(bothAvailable(), `Removing the wrapper's ${attribute} restores Filter and Copy`);
  }
  revealFilter.change(filterBody, 'style', (el) => concealed(el, 'hidden'));
  query(!available(filterBox(filterWrapper)) && !available(copyButton(filterWrapper)),
    'Hiding the tbody by visibility makes Filter and Copy unavailable');
  for (const r of filterBody.rows) revealFilter.change(r.cells[0], 'style', (el) => concealed(el, 'visible'));
  revealFilter.change(filterWrapper, 'style', (el) => concealed(el, 'hidden'));
  query(bothAvailable() && revealFilter.doc.defaultView.getComputedStyle(filterBox(filterWrapper)).visibility === 'visible' &&
    revealFilter.doc.defaultView.getComputedStyle(copyButton(filterWrapper)).visibility === 'visible',
  'Visible cells keep Filter and Copy reachable after the wrapper becomes visibility-hidden');
  const revealedFilter = filterBox(filterWrapper)?.children[1];
  if (revealedFilter) { revealedFilter.value = 'Missing'; revealedFilter.events.input(); }
  revealFilter.change(filterWrapper, 'class', (el) => { el.className = 'open'; });
  query(available(filterBox(filterWrapper)) && !available(copyButton(filterWrapper)),
    'An active filter with no matches stays available to clear while Copy is hidden');
  revealedFilter?.events.keydown({ key: 'Escape', preventDefault() {} });
  revealFilter.change(filterWrapper, 'class', (el) => { el.className = ''; });
  query(bothAvailable(), 'Clearing the filter restores Copy when rows become visible');

  const merged = td('Merged', { colSpan: 2, rowSpan: 0 });
  const note = td('Say "hi"\tthereagain < & >', { innerText: 'Say "hi"\tthere\nagain < & >' });
  const records = node('tbody', row(merged, note, '5'), Object.assign(row('Hidden', '6'), { hidden: true }), row('Last'));
  const later = node('tbody', concealed(row(td('Private', { rowSpan: 2 }), '99'), 'collapse'), row('After'));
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

  const visible = copyTable(
    undisplayed(node('thead', row('Hidden header'))),
    node('tbody', row('Oslo', '5'), undisplayed(row('Hidden row', '6'))),
    undisplayed(node('tbody', row('Hidden body'))),
    undisplayed(node('tfoot', row('Hidden footer'))),
  );
  query(visible['text/plain'] === 'Oslo\t5', 'Table copy omits CSS-hidden rows and row groups from plain text');
  query(visible['text/html'] === '<table><tr><td>Oslo</td><td>5</td></tr></table>',
    'Table copy omits CSS-hidden rows and row groups from HTML');

  const overridden = copyTable(node('tbody', row('Oslo')), restoredGroup(), ...excludedGroups());
  query(overridden['text/plain'] === 'Oslo\nReykjavík',
    'Table copy includes a visible row in a visibility-hidden body in plain text');
  query(overridden['text/html'] === '<table><tr><td>Oslo</td></tr><tr><td>Reykjavík</td></tr></table>',
    'Table copy includes a visible row in a visibility-hidden body in HTML');

  const cellOverrides = copyTable(node('tbody', row('Oslo'), overrideCells(), ...blockedRows()));
  query(cellOverrides['text/plain'] === 'Oslo\t\t\n\tReykjavík\tAkureyri',
    'Table copy includes only visible cell and descendant overrides in plain text');
  query(cellOverrides['text/html'] === '<table><tr><td>Oslo</td><td></td><td></td></tr><tr><td></td><td>Reykjavík</td><td>Akureyri</td></tr></table>',
    'Table copy preserves the hidden sibling column and includes visible overrides in HTML');

  for (const [what, hide] of [
    ['display:none', undisplayed],
    ['hidden', (el) => Object.assign(el, { hidden: true })],
  ]) {
    const hiddenSpan = copyTable(node('tbody', hide(row(td('Hidden', { rowSpan: 2 }))), row('A', 'B')));
    query(hiddenSpan['text/plain'] === 'A\tB' &&
      hiddenSpan['text/html'] === '<table><tr><td>A</td><td>B</td></tr></table>',
      `A ${what} row does not reserve rowspan columns in either clipboard format`);
  }
  const spanning = copyTable(node('tbody', row(td('Merged', { rowSpan: 2 }), 'A'), undisplayed(row('Hidden')), row('B')));
  query(spanning['text/plain'] === 'Merged\tA\n\tB' &&
    spanning['text/html'] === '<table><tr><td rowspan="2">Merged</td><td>A</td></tr><tr><td>B</td></tr></table>',
    'Table copy counts rendered rows when a visible rowspan crosses a display-none row');

  const collapsed = copyTable(node('tbody', row('Oslo')), concealed(node('tbody', row('Bergen')), 'collapse'));
  query(collapsed['text/plain'] === 'Oslo' && collapsed['text/html'] === '<table><tr><td>Oslo</td></tr></table>',
    'Table copy omits a collapsed body from both clipboard formats');
  const hiddenRows = copyTable(
    concealed(node('thead', row('Header')), 'hidden'),
    node('tbody', row('Oslo'), concealed(row('Collapsed row'), 'collapse'), concealed(row('Invisible row'), 'hidden')),
    Object.assign(node('tfoot', row('Footer')), { hidden: true }),
  );
  query(hiddenRows['text/plain'] === 'Oslo' && hiddenRows['text/html'] === '<table><tr><td>Oslo</td></tr></table>',
    'Table copy omits invisible rows, invisible headers and hidden footers from both formats');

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
