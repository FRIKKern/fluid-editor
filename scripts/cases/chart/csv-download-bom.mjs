// scripts/cases/chart/csv-download-bom.mjs: Download .csv (chart-csv-file.js) saves a UTF-8 byte order mark before the
// chart's data, so a spreadsheet reads Zürich and São Paulo, not ZÃ¼rich; Open .csv of that text drops the mark and puts
// back exactly the data the box writes.
import { bindChartCsvFile } from '../../../app/src/chart-csv-file.js';
import { chartCsv } from '../../../app/src/dialogs.js';

export default async ({ is }) => {
  const data = [['City', 'Visits'], ['Zürich', '12'], ['São Paulo', '7'], ['東京', '3']];
  const on = {}, note = { textContent: '' }, area = { value: '', dispatchEvent() {} };
  const input = { value: '', files: [], click() {} };
  const els = { '[data-dl-note]': note, '[data-dl-area]': area, '[data-dl-file="csv-open"]': input };
  const dialogEl = { addEventListener: (type, fn) => { on[type] = fn; }, querySelector: (sel) => els[sel] ?? null };
  const saved = [];
  bindChartCsvFile(dialogEl, () => ({ title: 'Cities', data }), (text, name, type) => { saved.push({ text, name, type }); return name; });
  const button = { disabled: false };
  on.click({ target: { closest: (sel) => (sel === '[data-dl-action="csv-download"]' ? button : null) } });
  const text = saved[0]?.text;
  is(`csv download bom: Download .csv saves one file, cities.csv as text/csv (${JSON.stringify(saved.map((s) => [s.name, s.type]))})`, saved.length === 1 && saved[0].name === 'cities.csv' && saved[0].type === 'text/csv');
  is(`csv download bom: the saved text is a byte order mark then chartCsv(data) (${JSON.stringify(text?.slice(0, 12))})`, text === `﻿${chartCsv(data)}`);
  is(`csv download bom: the mark is there once, at the start (${text?.split('﻿').length - 1})`, text?.indexOf('﻿') === 0 && text.lastIndexOf('﻿') === 0);
  input.files = [{ name: 'cities.csv', size: new Blob([text ?? '']).size, text: async () => text }];
  await on.change({ target: { closest: (sel) => (sel === '[data-dl-file="csv-open"]' ? input : null) } });
  is(`csv download bom: Open .csv of the downloaded text puts back exactly chartCsv(data) (${JSON.stringify(area.value.slice(0, 12))})`, area.value === chartCsv(data));
  is(`csv download bom: Open .csv says the file opened (${JSON.stringify(note.textContent)})`, note.textContent === 'Opened cities.csv; press Update to use it');
};
