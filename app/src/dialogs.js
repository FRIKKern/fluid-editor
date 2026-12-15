// T12's older block dialogs (CAP-DIALOGS.json, CAP-T12D*.json, CAP-ROWS*.json): one table row per tile.
// Each dialog has the box, title, tabs and rows as read, in px from its top left. Rows that 0005 rules out
// (an account, a lookup or a collection) are drawn faded and do nothing. The words are the oracle's labels;
// no picture, font or script of theirs is here.
import { canTranspose } from './chart-transpose.js';
import { LINE_KINDS } from './chart-line-style.js';
import { axisRangeRows } from './chart-y-range.js';
import { unitOf, unitRows } from './chart-units.js';
import { GOAL_DEFAULTS, goalRows, goalOf } from './chart-goal.js';
import { VALUE_PICKS, PIE_PICKS, valuePickOf } from './chart-values-which.js';
import { readTableText, padRows, textRecords } from './chart-import-tables.js';
import { cleanData } from './chart-cell-numbers.js';
import { rowsColored, seriesColor, swatchHtml } from './chart-colors.js';
// The + in the Chart's grid: a 12px cross, 1.6 thick, its middle 17.2 across and 21.1 down its 35.6 by 44 box (CAP-T12CHARTCELLS3.json headplus shot, by pixel).
const PLUS = '<svg class="dl-plus-x" width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M6 0v12M0 6h12"/></svg>';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// Aspect Ratio's list, with each ratio as height over width. Only 3:2 was read on the block; the rest go by name.
export const ASPECTS = [['1:1 Square', 1], ['3:2 Standard', 2 / 3], ['2:3 Standard (Vertical)', 3 / 2], ['4:3 Four-Three', 3 / 4], ['3:4 Three-Four (Vertical)', 4 / 3], ['16:9 Widescreen', 9 / 16], ['2.40 Anamorphic Widescreen', 1 / 2.4]];
export const galleryOf = (b) => ({ aspect: b.galAspect || '1:1 Square', crop: b.galCrop !== false, title: !!b.galTitle, newWindow: !!b.galNewWindow });
export const tagCountOf = (b) => b.tagCount ?? 5;

const LEARN = '<button type="button" class="dl-learn" tabindex="0">Learn more</button>';
const START = 'Start by selecting one of your pages below:';
const NONE = 'There are no collections.';

// Row kinds: text (12px), help (11px grey), label, select, palette (Chart's, our own list), field, check, slider (a count over its track), num (a
// number left of its track), empty, notice, heading, pages, layouts, grid, area, button.
// key: the block value a live row changes. out: ruled out by 0005, faded.
const galleryDesign = (title) => {
  const d = title ? 66 : 0;
  return [
    { k: 'layouts', y: 100, out: true },
    { k: 'label', y: 232, text: 'Aspect Ratio' },
    { k: 'select', y: 254, key: 'galAspect', options: ASPECTS.map(([n]) => n) },
    { k: 'check', y: 320, key: 'galCrop', text: 'Crop Images', help: 'Crop images to the aspect ratio.' },
    ...(title ? [{ k: 'check', y: 386, key: 'galTitle', text: 'Show Title', help: 'Show the title below the image' }] : []),
    { k: 'num', y: 386 + d, value: 4, min: 1, max: 10, out: true },
    { k: 'help', y: 408.8 + d, text: 'Choose the thumbnails per row.' },
    { k: 'num', y: 452.8 + d, value: 20, min: 0, max: 50, out: true },
    { k: 'help', y: 475.7 + d, text: 'Padding around the gridded images.' },
    { k: 'check', y: 519.7 + d, text: 'Lightbox', help: 'Clicking on the images will pop the image up in a lightbox.', helpH: 44, out: true },
    { k: 'check', y: 607.7 + d, key: 'galNewWindow', text: 'Open Links in New Window', help: 'Images with links will open in a new window.' },
  ];
};
// focus: a row out under 0005 that still takes the focus after Edit on the oracle (CAP-T12DIALOGFOCUS4.json): Flickr's account
// menu and Bandsintown's field (SoundCloud's is live now). Instagram's account menu does not. It stays faded and changes nothing.
const account = (top, focus = false) => [
  { k: 'label', y: top, text: 'Connected Account' },
  { k: 'select', y: top + 22, options: ['Choose an account', 'Add an account'], out: true, focus },
  { k: 'slider', y: top + 88, value: 10, min: 1, max: 20, unit: 'Items', out: true },
];
const CHART_CSV = [['Label', 'Population'], ['New York', '150'], ['Las Vegas', '250'], ['San Francisco', '150']];
// The 14 palettes, three swatch colours each in row order (Grayscale and Primary in CAP-ROWSCHART.json, the other 12 in
// CAP-T12PALETTES.json). None is greyed on the oracle.
export const CHART_PALETTES = {
  Grayscale: ['rgb(121, 121, 121)', 'rgb(191, 191, 191)', 'rgb(229, 229, 229)'],
  Primary: ['rgb(240, 82, 59)', 'rgb(247, 180, 19)', 'rgb(36, 128, 196)'],
  Warm: ['rgb(153, 0, 0)', 'rgb(226, 71, 45)', 'rgb(233, 148, 48)'],
  Cool: ['rgb(16, 44, 99)', 'rgb(7, 75, 230)', 'rgb(81, 146, 235)'],
  Muted: ['rgb(52, 43, 43)', 'rgb(112, 105, 100)', 'rgb(156, 148, 131)'],
  Cobblestone: ['rgb(41, 31, 22)', 'rgb(180, 158, 146)', 'rgb(127, 112, 105)'],
  Shops: ['rgb(227, 227, 230)', 'rgb(69, 78, 89)', 'rgb(95, 205, 217)'],
  Suburbs: ['rgb(73, 33, 48)', 'rgb(227, 227, 227)', 'rgb(69, 84, 115)'],
  'Tea Party': ['rgb(115, 13, 3)', 'rgb(182, 125, 44)', 'rgb(234, 195, 148)'],
  Highway: ['rgb(176, 201, 217)', 'rgb(166, 166, 166)', 'rgb(89, 72, 57)'],
  'DB-Nine': ['rgb(134, 135, 136)', 'rgb(168, 182, 111)', 'rgb(169, 143, 119)'],
  Italia: ['rgb(124, 184, 200)', 'rgb(2, 100, 171)', 'rgb(2, 155, 59)'],
  'M-Three': ['rgb(98, 140, 187)', 'rgb(209, 191, 78)', 'rgb(90, 98, 105)'],
  Thunderbird: ['rgb(217, 60, 73)', 'rgb(103, 189, 218)', 'rgb(231, 231, 192)'],
};
const PALETTE_NAMES = Object.keys(CHART_PALETTES);

// Each live key's value when the block has none. setDialogValue drops a key that is back at this value.
export const DIALOG_DEFAULTS = { galAspect: '1:1 Square', galCrop: true, galTitle: false, galNewWindow: false, tagCount: 5, chartType: 'Bar Chart', chartFlip: false, chartTitle: '', chartCaption: '', chartXTitle: '', chartYTitle: '', chartAxisStart: '', chartAxisEnd: '', chartLegend: false, chartValues: false, chartValuesWhich: 'All', chartPalette: 'Grayscale', chartColors: {}, chartDonut: false, chartHole: 50, chartLine: 'Straight', chartPoints: true, chartFill: false, chartPrefix: '', chartSuffix: '', ...GOAL_DEFAULTS, chartData: CHART_CSV, scUrl: '' };
export const dialogValue = (b, k) => b?.[k] ?? DIALOG_DEFAULTS[k];
// Update with the Import/Export box emptied stores parseCsv('') = []; with no rows the grid and the tile read one empty cell.
// An emptied box was not read on the oracle; one empty cell is our guess.
const chartRows = (data) => (Array.isArray(data) && data.length && data.every(Array.isArray) ? data : [['']]);
// A Pie Chart drawn as a donut (ours, not on the oracle): its hole as a part of the disc, 0.3 to 0.8; 0 is the whole disc.
const holeOf = (b) => (dialogValue(b, 'chartType') === 'Pie Chart' && dialogValue(b, 'chartDonut') ? Math.min(80, Math.max(30, Number(dialogValue(b, 'chartHole')) || 50)) / 100 : 0);
export const chartOf = (b) => ({ type: dialogValue(b, 'chartType'), flip: dialogValue(b, 'chartFlip'), title: dialogValue(b, 'chartTitle'), caption: dialogValue(b, 'chartCaption'), xTitle: dialogValue(b, 'chartXTitle'), yTitle: dialogValue(b, 'chartYTitle'), yStart: dialogValue(b, 'chartAxisStart'), yEnd: dialogValue(b, 'chartAxisEnd'), legend: dialogValue(b, 'chartLegend'), values: dialogValue(b, 'chartValues'), which: valuePickOf(dialogValue(b, 'chartValuesWhich'), dialogValue(b, 'chartType')), palette: dialogValue(b, 'chartPalette'), colors: dialogValue(b, 'chartColors'), line: dialogValue(b, 'chartLine'), points: dialogValue(b, 'chartPoints'), fill: dialogValue(b, 'chartFill'), hole: holeOf(b), prefix: unitOf(dialogValue(b, 'chartPrefix')), suffix: unitOf(dialogValue(b, 'chartSuffix')), data: chartRows(dialogValue(b, 'chartData')) });
// Quote delimiter characters, quotes, line breaks and edge spaces.
export const csvCell = (c) => (/[",;|\t\r\n]|^\s|\s$/.test(c) ? `"${c.replaceAll('"', '""')}"` : c);
export const chartCsv = (data) => data.map((r) => r.map(csvCell).join(',')).join('\n');
const CSV_CELL = /\s*(?:"((?:[^"]|"")*)"\s*|([^,]*))(,|$)/y;
const csvLine = (l) => {
  const cells = [];
  let m;
  CSV_CELL.lastIndex = 0;
  do { m = CSV_CELL.exec(l); cells.push(m[1] !== undefined ? m[1].replaceAll('""', '"') : m[2].trim()); } while (m[3] === ',');
  return cells;
};
// The text's records (chart-import-tables.js): a line break inside a quoted cell stays in that cell.
const csvRecords = (text) => textRecords(text, ',');
// A Markdown, HTML, tab- or semicolon-separated table is read by chart-import-tables.js; rows of different lengths are padded.
// Value cells written as money, per cents or thousands are stored as plain numbers (chart-cell-numbers.js).
export const parseCsv = (text) => cleanData(readTableText(text) ?? padRows(csvRecords(text).filter((l) => l.trim()).map(csvLine)));
// Cells copied from a spreadsheet: lines of tab-separated values (or rows already read), laid over the data from the cell at [r, k] rightward and
// downward. Past the grid's edge it grows as the two + do: a row of 0s with an empty label, a series of 0s with an empty name.
export const pasteCells = (data, [r, k], text) => {
  const block = Array.isArray(text) ? text : text.replace(/\r?\n$/, '').split(/\r?\n/).map((l) => l.split('\t'));
  let width = data[0]?.length ?? 0;
  for (const row of block) width = Math.max(width, k + row.length);
  const out = data.map((row) => [...row]);
  while (out.length < r + block.length) out.push(['']);
  out.forEach((row, i) => { while (row.length < width) row.push(i ? '0' : ''); });
  block.forEach((l, i) => l.forEach((v, j) => { out[r + i][k + j] = v.trim(); }));
  return out;
};

// A header's Sort (ours, not read on the oracle): the data rows ordered by column col, the header row kept first. A series
// sorts its values as numbers, the label column by letters in the page's language; an empty or non-number value goes last
// either way. down turns the order over; equal values keep their order.
const sortNum = (v) => (String(v).trim() !== '' && Number.isFinite(Number(v)) ? Number(v) : null);
export const sortChartRows = (data, col, down, lang = globalThis.document?.documentElement?.lang || undefined) => {
  if (data.length < 3) return data;
  const by = new Intl.Collator(lang, { numeric: true, sensitivity: 'base' });
  const key = (row) => (col ? sortNum(row[col] ?? '') : String(row[col] ?? '').trim() || null);
  const rows = data.slice(1).map((row, i) => [row, key(row), i]);
  rows.sort(([, a, i], [, b, j]) => (a === null || b === null ? (a === null) - (b === null) : (col ? a - b : by.compare(a, b)) * (down ? -1 : 1)) || i - j);
  return [data[0], ...rows.map(([row]) => row)];
};
// A first press sorts up; a second press on the same column, with the data as that press left it, turns the order over.
let lastSort = null;
export const chartSortsDown = (data, col) => !!lastSort && lastSort.col === col && lastSort.csv === chartCsv(data) && !lastSort.down;
// A Sort press is one undo step (write); the grid redraws with the focus back on that Sort. A Sort shows while its header
// cell or the Sort itself is hovered or holds the focus.
export function bindChartGridSort(dialogEl, read, write) {
  dialogEl.addEventListener('click', (e) => {
    const btn = e.target.closest?.('[data-dl-sort]'), data = btn && read();
    if (!data) return;
    const c = Number(btn.dataset.dlSort), down = chartSortsDown(data, c), next = sortChartRows(data, c, down);
    lastSort = { col: c, down, csv: chartCsv(next) };
    if (next.every((row, i) => row === data[i])) { dialogEl.querySelector(`[data-dl-sort="${c}"]`)?.setAttribute('aria-label', `Sort ${data[0][c] || `Column ${c + 1}`} ${down ? 'ascending' : 'descending'}`); return; }
    write(next.map((row) => [...row]));
    dialogEl.querySelector(`[data-dl-sort="${c}"]`)?.focus({ preventScroll: true });
  });
  const show = (cls) => (e) => {
    for (const b of dialogEl.querySelectorAll(`.dl-sort.${cls}`)) b.classList.remove(cls);
    const t = e.type === 'mouseout' || e.type === 'focusout' ? null : e.target.closest?.('[data-dl-cell^="0,"], [data-dl-sort]');
    const c = t && (t.dataset.dlSort ?? t.dataset.dlCell.split(',')[1]);
    if (c != null) dialogEl.querySelector(`[data-dl-sort="${c}"]`)?.classList.add(cls);
  };
  for (const [ev, cls] of [['mouseover', 'is-hover'], ['mouseout', 'is-hover'], ['focusin', 'is-focus'], ['focusout', 'is-focus']]) dialogEl.addEventListener(ev, show(cls));
}

export const DIALOGS = {
  Instagram: {
    title: 'Grid', w: 395, h: 498, dx: -4.4, top: 182, tabs: ['Account', 'Design'],
    rows: {
      Account: [
        { k: 'text', y: 100, h: 66, html: `Display your own Instagram feed on your site and choose between four different layout styles in the Design tab. ${LEARN}` },
        ...account(210),
        { k: 'notice', y: 364.8, h: 88, html: 'There is no valid account connected yet. Select an existing connected account from the dropdown, or select <strong>Add an Account</strong> to connect a new one.' },
      ],
      Design: galleryDesign(false),
    },
  },
  Flickr: { title: 'Grid', w: 395, h: 498, dx: -4.4, top: 182, tabs: ['Account', 'Design'], rows: { Account: account(100, true), Design: galleryDesign(true) } },
  'Tag Cloud': {
    title: 'Tag Cloud', w: 300, h: 495, dx: -3.4, top: 181,
    rows: [
      { k: 'text', y: 66, h: 66, html: `Display tags or categories from one of your pages arranged in a fun cloud formation. ${LEARN}` },
      { k: 'text', y: 154, h: 44, html: START },
      { k: 'empty', y: 221 },
      { k: 'label', y: 313, text: 'Display Type' },
      { k: 'select', y: 335, options: ['Tags', 'Categories'], out: true },
      { k: 'label', y: 401, text: 'Sort By' },
      { k: 'select', y: 423, options: ['Alphabetical', 'Weight', 'Activity'], out: true },
      { k: 'slider', y: 489, key: 'tagCount', min: 5, max: 100, unit: 'Tags' },
      { k: 'help', y: 533.8, text: 'Pick the number of tags to show in the cloud.' },
    ],
  },
  Chart: {
    title: 'Chart', w: 572, h: 657, dx: -7.4, top: 180, tabs: ['Data', 'Design', 'Import / Export'],
    rows: {
      Data: [
        { k: 'text', y: 100, h: 44, html: `Add compelling data visualizations to your site by entering the data below or pasting it from a .csv file in the <strong>Import/Export</strong> tab. ${LEARN}` },
        { k: 'label', y: 166, text: 'Chart Type' },
        { k: 'select', y: 188, key: 'chartType', options: ['Bar Chart', 'Line Chart', 'Pie Chart'] },
        { k: 'check', y: 254, key: 'chartFlip', text: 'Flip X And Y Axes' },
        { k: 'label', y: 298, text: 'Chart Data', swap: 'chartData' }, // swap: Swap Rows and Series at its right end (chart-transpose.js)
        { k: 'grid', y: 320, key: 'chartData' },
      ],
      Design: [
        { k: 'label', y: 100, text: 'Chart Title' },
        { k: 'field', y: 122, key: 'chartTitle', name: 'Chart Title' },
        { k: 'label', y: 188, text: 'Caption' },
        { k: 'field', y: 210, key: 'chartCaption', name: 'Caption' },
        { k: 'check', y: 276, key: 'chartLegend', text: 'Show Legend' },
        { k: 'label', y: 320, text: 'Color Palette' },
        { k: 'palette', y: 342, key: 'chartPalette' },
        // Not on the oracle: Show Values writes each mark's value on the chart (chart-values.js). Under the oracle's rows,
        // so Color Palette keeps its place (CAP Chart Design read rows: 320 and 342).
        { k: 'check', y: 408, key: 'chartValues', text: 'Show Values' },
        // Not on the oracle: with Show Values on, which marks get their value (chart-values-which.js); a Pie lists All and Highest.
        // The rows under it move down its 88 (dialogHtml).
        { k: 'label', y: 452, text: 'Values', values: true },
        { k: 'select', y: 474, key: 'chartValuesWhich', options: VALUE_PICKS.map(([n]) => n), values: true, axes: true },
        { k: 'select', y: 474, key: 'chartValuesWhich', options: PIE_PICKS, values: true, pie: true },
        // Not on the oracle: a Bar or Line Chart's axis titles, drawn along its axes (chart-axis-titles.js); a Pie has no axes.
        { k: 'label', y: 452, text: 'X Axis Title', axes: true },
        { k: 'field', y: 474, key: 'chartXTitle', name: 'X Axis Title', axes: true },
        { k: 'label', y: 540, text: 'Y Axis Title', axes: true },
        { k: 'field', y: 562, key: 'chartYTitle', name: 'Y Axis Title', axes: true },
        // Not on the oracle: a Pie Chart's Donut switch and, with it on, its hole's size (pie-slices.js).
        { k: 'check', y: 452, key: 'chartDonut', text: 'Donut', pie: true },
        { k: 'slider', y: 496, key: 'chartHole', min: 30, max: 80, unit: 'Hole', suffix: '%', pie: true, donut: true },
        // Not on the oracle: a Line Chart's Line (Straight, Curved, Stepped), its Points and its Fill (chart-line-style.js).
        { k: 'label', y: 628, text: 'Line', line: true },
        { k: 'select', y: 650, key: 'chartLine', options: LINE_KINDS, line: true },
        { k: 'check', y: 716, key: 'chartPoints', text: 'Points', line: true },
        { k: 'check', y: 760, key: 'chartFill', text: 'Fill', line: true },
        { k: 'axisrange' }, // Not on the oracle: Axis Start and Axis End, and a note when one moved (chart-y-range.js).
        { k: 'units' }, // Not on the oracle: Value prefix and Value suffix, on every number a visitor reads (chart-units.js).
        { k: 'goal' }, // Not on the oracle: Goal and Goal Label, a dashed line across the plot; greyed on a Pie (chart-goal.js).
      ],
      'Import / Export': [
        { k: 'heading', y: 100, text: 'Import or Export Chart Data' },
        { k: 'help', y: 122, h: 88, text: 'Your data is provided here in CSV (comma separated value) format. You can copy the text below and save it as a .csv file to export your data. To import a spreadsheet, first save it as a .csv file. Then open it with a text editor and copy and paste the content into the box below, overwriting the existing text.' },
        { k: 'label', y: 232, text: 'Chart Data' },
        { k: 'area', y: 254, h: 144, key: 'chartData' },
        { k: 'note', y: 400 },
        { k: 'button', y: 427, text: 'Update', action: 'csv' },
        // Not on the oracle: a file button for the help's save-as-.csv steps (chart-csv-file.js).
        { k: 'button', y: 493, text: 'Open .csv file', action: 'csv-open', accept: '.csv,text/csv' },
        { k: 'button', y: 559, text: 'Download .csv', action: 'csv-download' },
      ],
    },
  },
  Calendar: {
    title: 'Calendar', w: 335, h: 465, dx: -3.5, top: 182,
    rows: [
      { k: 'text', y: 66, h: 44, html: `Display events, blog posts, products, or gallery images as a calendar. ${LEARN}` },
      { k: 'text', y: 132, h: 22, html: START },
      { k: 'empty', y: 177 },
    ],
  },
  'Page Link': {
    title: 'Content Link', w: 335, h: 445, dx: -3.4, top: 182,
    rows: [
      { k: 'text', y: 66, h: 66, html: `Create a visual link to a page within your site that includes its associated title, thumbnail, and description. ${LEARN}` },
      { k: 'text', y: 154, h: 22, html: START },
      { k: 'heading', y: 199, text: 'Index' },
      { k: 'heading', y: 243, text: 'Pages' },
      // A press or Enter on a page makes it the block's (page-link.js), one undo step; its row is ticked.
      { k: 'pages', y: 276, key: 'linkPage' },
    ],
  },
  RSS: {
    title: 'RSS Block', w: 350, h: 365, dx: -4.4, top: 183,
    rows: [
      { k: 'text', y: 66, h: 66, html: `Create a link to your Blog Page's RSS feed to encourage visitors to subscribe using their RSS reader. ${LEARN}` },
      { k: 'text', y: 154, h: 22, html: START },
      { k: 'empty', y: 199 },
    ],
  },
  SoundCloud: {
    title: 'Edit SoundCloud Embed', w: 470, h: 191, dx: -5.4, top: 186,
    rows: [
      // A soundcloud.com address is stored and plays on the block (soundcloud-block.js); any other is refused, aria-invalid (editor.js).
      { k: 'field', y: 67, key: 'scUrl', placeholder: 'Enter a SoundCloud URL here', code: true },
      { k: 'help', y: 111, h: 44, html: `Paste the URL of a SoundCloud track, playlist, or profile to embed a player on the page. ${LEARN}` },
    ],
  },
  Bandsintown: {
    title: 'Bandsintown', w: 410, h: 420, dx: -5.4, top: 182,
    rows: [
      { k: 'text', y: 66, h: 66, html: `Display tour dates from your Bandsintown profile, and allow visitors to RSVP to your shows and buy tickets through links on your site. ${LEARN}` },
      { k: 'label', y: 155, text: 'Band Name' },
      { k: 'field', y: 177, placeholder: 'Pablo City', out: true, focus: true },
      { k: 'help', y: 221, h: 44, text: "Enter your band's name as it appears within your Bandsintown account." },
      { k: 'label', y: 287, text: 'Timeframe to Show' },
      { k: 'select', y: 309, options: ['Upcoming', 'Date Range'], out: true },
    ],
  },
};
export const dialogOf = (b) => (b?.type === 'shape' && b.label && DIALOGS[b.label]) || null;

const CROSS = '<svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="M1 1l8 8M9 1l-8 8"/></svg>';
const SORT = '<svg width="10" height="12" viewBox="0 0 10 12" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="M2 4.5L5 1.5l3 3M2 7.5l3 3 3-3"/></svg>';
const CHEVRON = '<svg class="dl-chev" width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M3 4.5l3 3 3-3"/></svg>';
const TICK = '<svg width="22" height="22" viewBox="0 0 22 22" fill="none" aria-hidden="true"><path d="M6.5 11.3l3 3 6-6.6" stroke="#fff" stroke-width="1.5"/></svg>';
const LAYOUT_ICONS = { Slideshow: '<rect x="2" y="2" width="28" height="16"/><rect x="2" y="22" width="7" height="6"/><rect x="12.5" y="22" width="7" height="6"/><rect x="23" y="22" width="7" height="6"/>', Carousel: '<rect x="8" y="4" width="16" height="22"/><path d="M2 4v22M30 4v22M5 4v22M27 4v22"/>', Grid: '<rect x="4" y="4" width="10" height="10"/><rect x="18" y="4" width="10" height="10"/><rect x="4" y="18" width="10" height="10"/><rect x="18" y="18" width="10" height="10"/>', Stacked: '<rect x="2" y="2" width="28" height="18"/><path d="M2 24h28M2 24v4M30 24v4"/>' };

function rowHtml(r, cw, b, pages) {
  const off = r.out;
  // A row that takes the focus is not disabled: a field is read only, a menu keeps its first option (it takes no press or key but Tab).
  const dis = !off ? '' : !r.focus ? ' disabled' : r.k === 'field' ? ' readonly aria-disabled="true" data-unbuilt' : ' aria-disabled="true" data-unbuilt onmousedown="event.preventDefault()" onkeydown="if (event.key !== \'Tab\') event.preventDefault()"';
  const cls = `dl-row dl-${r.k}${r.out ? ' is-out' : ''}`;
  const at = (y, h, x = 33, w = cw) => `style="top:${y}px;left:${x}px;width:${w}px${h != null ? `;height:${h}px` : ''}"`;
  const v = r.key ? dialogValue(b, r.key) : r.value;
  const data = r.key ? ` data-dl="${r.key}"` : '';
  switch (r.k) {
    case 'text': return `<div class="${cls}" ${at(r.y, r.h)}>${r.html}</div>`;
    case 'help': return `<div class="${cls}" ${at(r.y, r.h ?? 22, r.x ?? 33, r.x ? cw + 33 - r.x : cw)}>${r.html ?? esc(r.text)}</div>`;
    case 'label': return `<div class="${cls}" ${at(r.y, 22)}>${esc(r.text)}${r.swap ? `<button type="button" class="dl-swap" data-dl-swap aria-label="Swap Rows and Series"${off || !canTranspose(chartRows(dialogValue(b, r.swap))) ? ' disabled' : ''}>Swap Rows and Series</button>` : ''}</div>`;
    case 'heading': return `<div class="${cls}" ${at(r.y, 22)}>${esc(r.text)}</div>`;
    case 'select': {
      const cur = r.options.includes(v) ? v : r.options[0]; // a stored choice this list lacks (a Pie's Values Last) reads as its first
      // Named by its label row (Chart Type, Aspect Ratio), not by its choice, which it still reads as its value (scout 16, ours).
      return `<div class="${cls}" ${at(r.y, 44)}><span class="dl-sel-text">${esc(cur)}</span>${CHEVRON}<select aria-label="${esc(r.name || cur)}"${data}${dis}>${r.options.map((o) => `<option${o === cur ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select></div>`;
    }
    // Closed it looks as a select does; a press, ArrowDown or ArrowUp opens paletteListHtml under it (bindChartPaletteList).
    case 'palette': return `<div class="dl-row dl-select dl-palette" ${at(r.y, 44)}><span class="dl-sel-text">${esc(v)}</span>${CHEVRON}<button type="button" aria-haspopup="listbox" aria-expanded="false" aria-controls="dl-pal-list" aria-label="Color Palette: ${esc(v)}" data-dl-pal="${esc(v)}"></button></div>`;
    case 'field': return `<div class="${cls}" ${at(r.y, 44)}><input type="text"${data}${r.key ? ` value="${esc(v)}"` : ''} placeholder="${esc(r.placeholder || '')}"${r.max ? ` maxlength="${r.max}"` : ''} aria-label="${esc(r.name || r.placeholder || 'Field')}"${dis}>${r.code ? '<svg class="dl-code" width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.2" aria-hidden="true"><path d="M7 6l-4 4 4 4M13 6l4 4-4 4M11 4.5l-2 11"/></svg>' : ''}</div>`;
    case 'check': return `<div class="${cls}" ${at(r.y, 22 + (r.help ? r.helpH || 22 : 0))}><button type="button" role="checkbox" class="dl-box${v ? ' is-on' : ''}" aria-checked="${!!v}" aria-label="${esc(r.text)}"${data}${dis}>${v ? TICK : ''}</button><div class="dl-check-label">${esc(r.text)}</div>${r.help ? `<div class="dl-check-help" style="height:${r.helpH || 22}px">${esc(r.help)}</div>` : ''}</div>`;
    case 'slider': {
      const n = v ?? r.min;
      return `<div class="${cls}" ${at(r.y, 44)}><div class="dl-count">${r.suffix ? `${r.unit} ${esc(n)}${r.suffix}` : `${esc(n)} ${r.unit}`}</div><span class="dl-track"></span><input type="range" aria-label="${r.unit}"${r.suffix ? ` data-suffix="${r.suffix}"` : ''}${data} min="${r.min}" max="${r.max}" step="1" value="${esc(n)}"${dis}></div>`;
    }
    case 'num': return `<div class="${cls}" ${at(r.y, 22)}><div class="dl-numval">${esc(v)}</div><span class="dl-track"></span><input type="range" aria-label="${esc(v)}" min="${r.min}" max="${r.max}" step="1" value="${esc(v)}"${dis}></div>`;
    case 'empty': return `<div class="${cls}" ${at(r.y, 70)}>${NONE}</div>`;
    case 'notice': return `<div class="${cls}" ${at(r.y, r.h)}>${r.html}</div>`;
    case 'pages': return pages.map(({ title, slug }, n) => {
      const on = v === slug;
      return `<div class="${cls}${on ? ' is-on' : ''}" ${at(r.y + 49.5 * n, 44)} role="button" tabindex="0" aria-pressed="${on}" data-dl-page="${esc(slug)}"><span>${esc(title)}</span>${on ? `<span class="dl-page-tick">${PAL_TICK}</span>` : ''}</div>`;
    }).join('');
    case 'layouts': return `<div class="${cls}" ${at(r.y, 110)}>${['Slideshow', 'Carousel', 'Grid', 'Stacked'].map((n) => `<button type="button" class="dl-layout${n === 'Grid' ? ' is-on' : ''}"${dis}><svg width="32" height="32" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">${LAYOUT_ICONS[n]}</svg><div class="dl-layout-name">${n}</div></button>`).join('')}</div>`;
    case 'grid': {
      const d = chartRows(v);
      // Header, the data rows and the + row, at the read cells (CAP-T12DCHART.json): every row has the label, a cell per
      // series 110 wide, a 44 wide slot for the + after them, and empty cells to the edge; the header has the same with a
      // rule under it. The empty cells take no press, as read; the two + add a row or a series (CAP-T12CHARTCELLS2.json,
      // CAP-T12CHARTCELLS3.json): a row of 0s under the rows, or a series of 0s after the last one.
      // The series + stays however many series there are: past the dialog's width the grid scrolls sideways, and a series
      // added there scrolls it to its end, the + 23 short of the right edge (CAP-T12PLUSFIND.json: four presses, five series).
      const n = Math.max(1, d[0].length - 1), plusAt = 165 + 110 * n;
      const fill = (from) => { const out = []; for (let x = from; x + 110 <= 539; x += 110) out.push([x, 110]); return out; };
      const series = Array.from({ length: n }, (_, k) => [165 + 110 * k, 110]);
      const head = [[33, 132], ...series, [plusAt, 44], ...fill(plusAt + 44)], body = [[33, 110], [55, 110], ...series, [plusAt, 44], ...fill(plusAt + 44)];
      // Each cell is named by its row and column (the row's label, the series' name), else by where it sits: "Row 2, Column 3".
      // A name two cells share falls back to the place, so no two cells read the same.
      const cells = [];
      const col = (c) => d[0][c] || `Column ${c + 1}`, row = (i) => d[i][0] || `Row ${i + 1}`;
      const cell = (y, [x, w], val, extra, at, R, C) => {
        const [i, j] = at ? at.split(',').map(Number) : [];
        const place = `Row ${R}, Column ${C}`;
        cells.push({ y, x, w, val, extra, at, place, name: !at ? place : i === 0 ? `${col(j)}, header` : j === 0 ? `${row(i)}, label` : `${row(i)}, ${col(j)}` });
        return `\0${cells.length - 1}\0`;
      };
      const plus = (y, x, what) => `<button type="button" class="dl-plus" style="top:${y}px;left:${x}px" data-dl-add="${what}" aria-label="Add a ${what}"${dis}>${PLUS}+</button>`;
      // Each data row's grip and each series' header hold a Remove (chart-grid.js), never on the last row or series.
      const remove = (y, x, what, i, can) => (can && !off ? `<button type="button" class="dl-remove" style="top:${y + 11}px;left:${x}px" data-dl-remove="${what}:${i}" aria-label="${esc(`Remove ${what} ${what === 'row' ? row(i) : col(i)}`)}">${CROSS}</button>` : '');
      // Each header holds a Sort (bindChartGridSort), left of a series' Remove; a grid of one row has none.
      const sort = (y, x, c) => (d.length > 2 && !off ? `<button type="button" class="dl-sort" style="top:${y + 11}px;left:${x}px" data-dl-sort="${c}" aria-label="${esc(`Sort ${col(c)} ${chartSortsDown(d, c) ? 'descending' : 'ascending'}`)}">${SORT}</button>` : '');
      const rowsAt = [...d.slice(1).map((_, n) => 44 * (n + 1)), 44 * d.length + 2];
      // Each series' header holds a swatch in the colour its marks are drawn in; a press opens its colour popup
      // (chart-color-pop.js). Where the rows take the colours (a Pie, a flipped chart) each row's label holds it instead.
      const cc = chartOf(b), pal = CHART_PALETTES[cc.palette] || CHART_PALETTES.Grayscale, byRow = rowsColored(cc), sw = off ? '' : ' has-sw';
      const swatches = off ? '' : byRow ? d.slice(1).map((_, i) => swatchHtml(seriesColor(cc, i, pal), row(i + 1), i, 44 * (i + 1) + 15, 55 + 9)).join('')
        : series.map(([x], k) => swatchHtml(seriesColor(cc, k, pal), d[0][k + 1], k, 15, x + 9)).join('');
      const html = head.map((c, k) => cell(0, c, k >= 1 && k <= n ? d[0][k] ?? '' : '', ` is-head${!byRow && k >= 1 && k <= n ? sw : ''}`, k >= 1 && k <= n && `0,${k}`, 1, k + 1)).join('') + plus(0, plusAt, 'series')
        + rowsAt.map((y, r) => body.map((c, k) => cell(y, c, k >= 1 && k <= n + 1 ? d[r + 1]?.[k - 1] ?? '' : '', `${r % 2 && d[r + 1] ? ' is-alt' : ''}${byRow && k === 1 && d[r + 1] ? sw : ''}`, d[r + 1] && k >= 1 && k <= n + 1 && `${r + 1},${k - 1}`, r + 2, k + 1)).join('') + (d[r + 1] ? `<span class="dl-grip" style="top:${y}px"${off ? '' : ` data-dl-grip="${r + 1}"`}></span>${remove(y, 33, 'row', r + 1, d.length > 2)}` : plus(y, 55, 'row'))).join('')
        + series.map(([x], k) => remove(0, x + 110 - 28, 'series', k + 1, n > 1)).join('')
        + [[33 + 132, 0], ...series.map(([x], k) => [x + 110 - (n > 1 ? 28 : 0), k + 1])].map(([x, c]) => sort(0, x - 28, c)).join('') + swatches;
      for (let again = true; again;) {
        const count = new Map();
        for (const c of cells) count.set(c.name, (count.get(c.name) || 0) + 1);
        again = false;
        for (const c of cells) if (count.get(c.name) > 1 && c.name !== c.place) { c.name = c.place; again = true; }
      }
      const out = html.replace(/\0(\d+)\0/g, (_, i) => { const { y, x, w, val, extra, at, name } = cells[i]; return `<input type="text" class="dl-cell${extra}" style="top:${y}px;left:${x}px;width:${w}px" value="${esc(val)}" aria-label="${esc(name)}"${at && !off ? ` data-dl-cell="${at}"` : ' disabled'}>`; });
      return `<div class="${cls}" ${at(r.y, rowsAt.at(-1) + 44, 0, cw + 66)}>${out}<span class="dl-grid-end" style="top:0;left:${plusAt + 44}px"></span></div>`;
    }
    case 'area': return `<div class="${cls}" ${at(r.y, r.h)}><textarea aria-label="Chart Data" data-dl-area="${r.key}"${dis}>${esc(chartCsv(v)).replaceAll('\r', '&#13;')}</textarea></div>`;
    // Update is off until the box's text differs from the data (CAP-T12CHARTCELLS.json, CAP-T12CHARTCONFIRM.json).
    case 'button': return `<div class="${cls}" ${at(r.y, 44)}><button type="button"${r.action ? ` data-dl-action="${r.action}"` : ''}${dis || (r.action === 'csv' ? ' disabled' : '')}><div>${esc(r.text)}</div></button>${r.accept ? `<input type="file" hidden accept="${r.accept}" aria-label="${esc(r.text)}" data-dl-file="${r.action}">` : ''}</div>`;
    case 'note': return `<div class="${cls}" ${at(r.y, 22)} role="status" data-dl-note></div>`;
    default: return '';
  }
}

// The dialog's inner page: the title, the tabs if any, then the open tab's rows.
export function dialogHtml(b, tab, pages = []) {
  const d = dialogOf(b);
  const cw = d.w - 66;
  // A row for Pie Charts only shows on one, a donut's row only with Donut on, a Line Chart's rows only on one, and the axis
  // titles' rows on any chart but a Pie; Show Values' Values rows only with it on.
  const rows = (d.tabs ? d.rows[tab] : d.rows).flatMap((r) => (r.k === 'axisrange' ? axisRangeRows(chartOf(b), goalOf(b)) : r.k === 'units' ? unitRows(chartOf(b), dialogValue(b, 'chartDonut')) : r.k === 'goal' ? goalRows(chartOf(b), dialogValue(b, 'chartDonut')) : [r])).filter((r) => (!r.pie || dialogValue(b, 'chartType') === 'Pie Chart') && (!r.donut || dialogValue(b, 'chartDonut')) && (!r.line || dialogValue(b, 'chartType') === 'Line Chart') && (!r.axes || dialogValue(b, 'chartType') !== 'Pie Chart') && (!r.values || dialogValue(b, 'chartValues')));
  // Show Values' Values rows (452 to 518) push the Design rows under them down 88 while they show.
  const moved = (rows.some((r) => r.values) ? rows.map((r) => (!r.values && r.y >= 452 ? { ...r, y: r.y + 88 } : r)) : rows)
    .map((r, i, all) => (r.k === 'select' && !r.name && all[i - 1]?.k === 'label' ? { ...r, name: all[i - 1].text } : r)); // a menu takes the name of the label row over it
  const tabs = d.tabs ? `<div class="dl-tabs" role="tablist">${d.tabs.map((t) => `<button type="button" role="tab" class="dl-tab${t === tab ? ' is-on' : ''}" aria-selected="${t === tab}" data-dl-tab="${esc(t)}">${esc(t)}</button>`).join('')}</div>` : '<div class="dl-rule"></div>';
  // Under Chart's grid the panel runs on 79 more than the 34 every dialog ends with: the row + then scrolls it 42 to its end (CAP-T12CHARTCELLS2.json),
  // and before it the panel stops 2 short of scrolling. Nothing shows there; the 79 is inferred from the scroll.
  const end = Math.max(...moved.map((r) => r.y + (r.k === 'pages' ? 49.5 * pages.length : r.k === 'grid' ? 44 * (chartRows(dialogValue(b, r.key)).length + 1) + 2 + 79 : r.h ?? 44)));
  return `<div class="dl-title" style="width:${cw}px">${esc(d.title)}</div>${tabs}${moved.map((r) => rowHtml(r, cw, b, pages)).join('')}<div class="dl-end" style="top:${end + 33}px"></div>`;
}

// In a box narrower than its read width (editor.js placeDialog sets is-narrow) every row but Chart's data grid is held to
// the box and its words wrap (dialogs.css), so a row can need more than its read height. Such a row takes the height of its
// words, and every row, refused field's line (editor.js dialogSay) and the end mark under it moves down by what it grew.
// Each pass first puts back what the last one changed, so a box back at its read width has every row at its read place
// (scout 17, ours, WCAG 1.4.10).
const GROWS = ':scope > :is(.dl-text, .dl-help, .dl-notice, .dl-empty, .dl-pages, .dl-check, .dl-label, .dl-heading, .dl-button)';
export function fitDialogRows(el) {
  const all = [...el.querySelectorAll(':scope > :is(.dl-row, .dl-say, .dl-end)')];
  for (const r of all) {
    if (r.dataset.dlMoved) { r.style.top = `${parseFloat(r.style.top) - Number(r.dataset.dlMoved)}px`; delete r.dataset.dlMoved; }
    if (r.dataset.dlReadH) { r.style.height = r.dataset.dlReadH; delete r.dataset.dlReadH; }
  }
  if (!el.classList.contains('is-narrow') || el.hidden) return;
  const grew = [];
  for (const r of el.querySelectorAll(GROWS)) {
    const read = r.style.height, h = parseFloat(read);
    if (!(h > 0)) continue;
    r.style.height = 'auto';
    const need = r.getBoundingClientRect().height;
    if (need > h + 0.5) { r.dataset.dlReadH = read; r.style.height = `${need}px`; grew.push([parseFloat(r.style.top) + h, need - h]); } else r.style.height = read;
  }
  for (const r of all) {
    const top = parseFloat(r.style.top), by = grew.reduce((n, [at, d]) => n + (top >= at - 0.5 ? d : 0), 0);
    if (by) { r.style.top = `${top + by}px`; r.dataset.dlMoved = String(by); }
  }
}

// Chart's Color Palette list (ours: the oracle's is a native menu of names only). Each option shows its name and its three
// swatches, the stored one ticked. Pointing at an option, or moving to it with ArrowDown, ArrowUp, Home, End or a typed letter
// (the next name starting with it, going round, as in the block menus), draws the chart on the canvas in it; the pointer
// leaving the list, Escape, Tab or the focus going elsewhere puts the stored one back. A press or Enter picks it: pick(name),
// one undo step. The focus stays on the row's button throughout.
const PAL_TICK = '<svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M2 6.5l2.5 2.5L10 3"/></svg>';
export const paletteListHtml = (cur) => `<div class="dl-pal-list" id="dl-pal-list" role="listbox" aria-label="Color Palette">${PALETTE_NAMES.map((n, i) => `<div class="dl-pal-opt" id="dl-pal-${i}" role="option" aria-selected="${n === cur}" data-dl-pal-opt="${esc(n)}"><span class="dl-pal-tick">${n === cur ? PAL_TICK : ''}</span><span class="dl-pal-name">${esc(n)}</span><span class="dl-pal-sw">${CHART_PALETTES[n].map((c) => `<i style="background-color:${c}"></i>`).join('')}</span></div>`).join('')}</div>`;
// Repaints a drawn chart from one palette to another without a redraw: each bar, line, point, slice and legend swatch keeps
// the place it had in the palette it was drawn in.
function paintChart(el, from, to) {
  if (!el?.isConnected) return;
  const one = (e, tag, get, set) => { let k = e.dataset[tag]; if (k == null) { k = from.indexOf(get()); if (k < 0) return; e.dataset[tag] = k; } set(to[k]); };
  for (const e of el.querySelectorAll('.fe-chart svg [fill]')) one(e, 'palFill', () => e.getAttribute('fill'), (c) => e.setAttribute('fill', c));
  for (const e of el.querySelectorAll('.fe-chart svg [stroke]')) one(e, 'palStroke', () => e.getAttribute('stroke'), (c) => e.setAttribute('stroke', c));
  for (const e of el.querySelectorAll('.chart-block-legend li > span')) one(e, 'palBg', () => e.style.backgroundColor, (c) => { e.style.backgroundColor = c; });
}
// chart() gives the selected chart's element and stored palette name; close() is for the editor's own Escape.
export function bindChartPaletteList(dialogEl, chart, pick) {
  let open = null;
  const live = () => { if (open && !open.list.isConnected) open = null; return open; };
  const opts = () => [...open.list.querySelectorAll('[role="option"]')];
  const preview = (name) => { const c = open?.chart; if (c) paintChart(c.el, CHART_PALETTES[c.palette], CHART_PALETTES[name ?? c.palette]); };
  const show = (i, key = true) => {
    const all = opts();
    open.at = (i + all.length) % all.length;
    all.forEach((o, k) => o.classList.toggle('is-active', k === open.at));
    open.btn.setAttribute('aria-activedescendant', all[open.at].id);
    if (key) all[open.at].scrollIntoView({ block: 'nearest' });
    preview(all[open.at].dataset.dlPalOpt);
  };
  const close = () => {
    if (!live()) return false;
    preview(null);
    const { btn, list } = open;
    open = null;
    list.remove(); btn.setAttribute('aria-expanded', 'false'); btn.removeAttribute('aria-activedescendant');
    return true;
  };
  const start = (btn) => {
    const c = chart();
    if (!c) return;
    btn.closest('.dl-row').insertAdjacentHTML('beforeend', paletteListHtml(c.palette));
    open = { btn, list: btn.closest('.dl-row').querySelector('.dl-pal-list'), chart: c, at: 0 };
    btn.setAttribute('aria-expanded', 'true');
    show(Math.max(0, PALETTE_NAMES.indexOf(c.palette)));
  };
  const choose = (name) => {
    const was = open.chart.palette;
    close();
    if (name !== was) pick(name);
    dialogEl.querySelector('[data-dl-pal]')?.focus({ preventScroll: true });
  };
  dialogEl.addEventListener('mousedown', (e) => { if (e.target.closest?.('.dl-pal-list')) e.preventDefault(); });
  dialogEl.addEventListener('click', (e) => {
    const o = e.target.closest?.('[data-dl-pal-opt]');
    if (o && live()) { choose(o.dataset.dlPalOpt); return; }
    const btn = e.target.closest?.('[data-dl-pal]');
    if (btn && !close()) start(btn);
  });
  dialogEl.addEventListener('mouseover', (e) => { const o = e.target.closest?.('[data-dl-pal-opt]'); if (o && live()) show(opts().indexOf(o), false); });
  dialogEl.addEventListener('mouseout', (e) => { if (live() && e.target.closest?.('.dl-pal-list') && !open.list.contains(e.relatedTarget)) preview(null); });
  dialogEl.addEventListener('focusout', (e) => { if (live() && e.target === open.btn) close(); });
  const isLetter = (e) => e.key.length === 1 && /\S/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey;
  dialogEl.addEventListener('keydown', (e) => {
    const btn = e.target.closest?.('[data-dl-pal]');
    if (!btn) return;
    if (!live()) { if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return; start(btn); }
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') show(open.at + (e.key === 'ArrowDown' ? 1 : -1));
    else if (e.key === 'Home' || e.key === 'End') show(e.key === 'Home' ? 0 : PALETTE_NAMES.length - 1);
    else if (e.key === 'Enter' || e.key === ' ') choose(PALETTE_NAMES[open.at]);
    else if (isLetter(e)) {
      const c = e.key.toLowerCase(), n = PALETTE_NAMES.length;
      for (let i = 1; i <= n; i++) if (PALETTE_NAMES[(open.at + i) % n].toLowerCase().startsWith(c)) { show(open.at + i); break; }
    } else { if (e.key === 'Tab') close(); return; }
    e.preventDefault(); e.stopPropagation();
  });
  return { close };
}
