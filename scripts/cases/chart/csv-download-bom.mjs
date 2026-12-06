// scripts/cases/chart/csv-download-bom.mjs: Download .csv (chart-csv-file.js) hands saveFile a byte order mark and then
// chartCsv of the data, so a spreadsheet reads Zürich as UTF-8; Open .csv of that text puts back exactly chartCsv(data).
import { bindChartCsvFile, csvDownloadText } from '../../../app/src/chart-csv-file.js';
import { chartCsv } from '../../../app/src/dialogs.js';

export default async ({ is }) => {
  const data = [['City', 'Sales'], ['Zürich', '12'], ['São Paulo', '9'], ['東京', '3']];
  const csv = chartCsv(data);
  is(`csv download bom: csvDownloadText is '\\uFEFF' then chartCsv (${JSON.stringify(csvDownloadText(data).slice(0, 12))})`, csvDownloadText(data) === `﻿${csv}`);

  // The click and change handlers, on a stand-in dialog: the download's Blob is read back, then opened as a chosen file.
  const on = {}, area = { value: '', dispatchEvent() {} }, note = { textContent: '' };
  const dialogEl = {
    addEventListener: (type, fn) => { on[type] = fn; },
    querySelector: (sel) => (sel === '[data-dl-note]' ? note : sel === '[data-dl-area]' ? area : null),
  };
  const target = (attr) => ({ closest: (sel) => (sel.includes(attr) ? { disabled: false } : null) });
  bindChartCsvFile(dialogEl, () => ({ title: 'Cities', data }));
  const had = { document: globalThis.document, Event: globalThis.Event, create: URL.createObjectURL, revoke: URL.revokeObjectURL };
  let blob = null, name = null;
  try {
    globalThis.document = { createElement: () => ({ click() { name = this.download; } }) };
    URL.createObjectURL = (b) => { blob = b; return 'blob:x'; };
    URL.revokeObjectURL = () => {};
    on.click({ target: target('csv-download') });
  } finally {
    globalThis.document = had.document; URL.createObjectURL = had.create; URL.revokeObjectURL = had.revoke;
  }
  const bytes = blob ? new Uint8Array(await blob.arrayBuffer()) : new Uint8Array();
  const saved = new TextDecoder('utf-8', { ignoreBOM: true }).decode(bytes);
  is(`csv download bom: the file starts with EF BB BF (${[...bytes.slice(0, 3)].map((b) => b.toString(16)).join(' ')})`, bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf);
  is(`csv download bom: the text handed to saveFile is '\\uFEFF' + chartCsv(data), named Cities.csv (${name})`, saved === `﻿${csv}` && name === 'Cities.csv');

  const file = { name: 'Cities.csv', size: bytes.length, text: async () => new TextDecoder('utf-8', { ignoreBOM: true }).decode(bytes) };
  try {
    globalThis.Event ??= class { constructor(type) { this.type = type; } };
    await on.change({ target: { closest: () => ({ files: [file] }) } });
  } finally {
    globalThis.Event = had.Event;
  }
  is(`csv download bom: Open .csv of the download puts back exactly chartCsv(data) (${JSON.stringify(area.value.slice(0, 12))})`, area.value === csv);
};
