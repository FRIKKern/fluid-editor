// Chart's Import / Export tab, two file buttons under the Chart Data box. Open .csv file reads a chosen file into the box,
// as if typed, so Update (with its Are You Sure?) makes it the data; a file over 1 MB or not text is refused with a note
// under the box, the box left as it was. Download .csv saves the chart's data, as the box writes it, to <title or chart>.csv,
// after a UTF-8 byte order mark: without one, Excel reads a .csv in the old local code page and Zürich shows as ZÃ¼rich.
// Open .csv drops that mark again, so a downloaded file opens back to the same data.
import { chartCsv } from './dialogs.js';
import { tableKindOf, textRecords } from './chart-import-tables.js';
import { fileName, saveFile } from './page-file.js';

export const CSV_MAX = 1024 * 1024;

export const csvDownloadText = (data) => `\uFEFF${chartCsv(data)}`;

const areaText = new WeakMap();

function delimiterOf(text) {
  const kind = tableKindOf(text);
  return kind === 'tab' ? '\t' : kind === 'semicolon' ? ';' : ',';
}

function remember(area, wire, trimTrailingBreaks = false) {
  let source = wire;
  if (wire.includes('\r')) {
    source = wire.includes('"') ? textRecords(wire, delimiterOf(wire)).join('\n') : wire.replace(/\r\n?/g, '\n');
  }
  if (trimTrailingBreaks) {
    // Let the record scanner see the file's final separator before removing it.
    let end = source.length;
    while (source[end - 1] === '\n') end--;
    source = source.slice(0, end);
  }
  const visible = source.replace(/\r\n?/g, '\n');
  // Each token spans one textarea position, including a quoted CR or CRLF displayed as one LF.
  areaText.set(area, source === visible ? null : {
    history: [{ tokens: source.match(/\r\n|[\s\S]/g), visible }], index: 0, pending: null,
  });
  return visible;
}

function stateOf(area) {
  // HTML preserves the CR in defaultValue via a character reference. The textarea's value folds it to LF.
  if (areaText.has(area)) return areaText.get(area);
  if (!area.defaultValue?.includes('\r')) return null;
  remember(area, area.defaultValue);
  return areaText.get(area);
}

function replaceRange({ visible, tokens }, value, start, end) {
  const newEnd = value.length - (visible.length - end);
  if (newEnd < start || !value.startsWith(visible.slice(0, start)) || !value.endsWith(visible.slice(end))) return null;
  return tokens.slice(0, start).concat(value.slice(start, newEnd).split(''), tokens.slice(end));
}

// Index complete records, since distinct multiline cells can start with the same visible line.
function indexRecords(records) {
  const index = new Map();
  let offset = 0;
  for (const record of records) {
    const entry = index.get(record);
    if (entry) entry.offsets.push(offset);
    else index.set(record, { offsets: [offset], next: 0 });
    offset += record.length + 1;
  }
  return index;
}

// Programmatic changes have no browser edit range. Match unchanged records and retain exact edit edges.
function restoreReturns({ visible, tokens }, value) {
  if (value === visible) return tokens;
  let start = 0, end = visible.length, newEnd = value.length;
  while (start < end && start < newEnd && visible[start] === value[start]) start++;
  while (end > start && newEnd > start && visible[end - 1] === value[newEnd - 1]) { end--; newEnd--; }
  const sep = delimiterOf(visible);
  const oldRecords = indexRecords(textRecords(visible, sep));
  const records = textRecords(value, sep), newRecords = indexRecords(records);
  let offset = 0;
  const restored = records.flatMap((record) => {
    const from = offset, to = from + record.length, old = oldRecords.get(record);
    offset = to + 1;
    if (old) {
      // Match equal counts by occurrence. A changed count makes the original breaks ambiguous, including at an edit edge.
      if (old.offsets.length !== newRecords.get(record).offsets.length) return record.split('').concat('\n');
      const at = old.offsets[old.next++];
      return tokens.slice(at, at + record.length).concat('\n');
    }
    const prefix = Math.max(0, Math.min(to, start) - from), suffix = Math.min(record.length, Math.max(0, to - newEnd));
    return tokens.slice(from, from + prefix).concat(record.slice(prefix, record.length - suffix).split(''),
      tokens.slice(to - suffix + end - newEnd, to + end - newEnd), '\n');
  });
  restored.pop(); // The separators belong between records.
  return restored;
}

function trackInput(area, state, event) {
  const { history, index, pending } = state, before = history[index], value = area.value;
  state.pending = null;
  const type = event?.inputType;
  if (type === 'historyUndo' || type === 'historyRedo') {
    const step = type === 'historyUndo' ? -1 : 1;
    for (let n = index + step; n >= 0 && n < history.length; n += step) {
      if (history[n].visible === value) { state.index = n; return; }
    }
  }
  let tokens = null;
  if (pending?.type === type && pending?.before === before) {
    let { start, end } = pending;
    if (start === end && type?.startsWith('delete')) {
      const removed = before.visible.length - value.length;
      if (type.endsWith('Backward')) start -= removed;
      if (type.endsWith('Forward')) end += removed;
    }
    if (start >= 0 && start <= end && end <= before.visible.length) tokens = replaceRange(before, value, start, end);
  }
  if (tokens === null) {
    // A paste with no usable range provides no evidence that old carriage returns survived.
    tokens = type === 'insertFromPaste' ? value.split('') : restoreReturns(before, value);
  }
  if (value === before.visible && (tokens === before.tokens || tokens.every((token, i) => token === before.tokens[i]))) return;
  history.splice(index + 1, history.length, { visible: value, tokens });
  // Keep recent native undo states without holding an unbounded number of large file snapshots.
  let size = 0, keep = history.length;
  while (keep > 0 && history.length - keep < 100 && size < 8 * CSV_MAX) {
    const entry = history[--keep];
    size += entry.visible.length + entry.tokens.length;
  }
  history.splice(0, Math.min(keep, history.length - 2));
  state.index = history.length - 1;
}

export const chartCsvInput = (area) => {
  const state = stateOf(area);
  if (!state) return area.value;
  if (area.value !== state.history[state.index].visible) trackInput(area, state);
  return state.history[state.index].tokens.join('');
};

// read() gives the open Chart ({ title, data }, as chartOf) or null. save is saveFile; a check hands its own.
export function bindChartCsvFile(dialogEl, read, save = saveFile) {
  let revision = 0;
  const say = (text) => { const n = dialogEl.querySelector('[data-dl-note]'); if (n) n.textContent = text; };
  dialogEl.addEventListener('beforeinput', (e) => {
    const area = e.target.closest?.('[data-dl-area]'), state = area && stateOf(area);
    if (!state) return;
    if (area.value !== state.history[state.index].visible) trackInput(area, state);
    state.pending = { type: e.inputType, before: state.history[state.index], start: area.selectionStart, end: area.selectionEnd };
  });
  dialogEl.addEventListener('input', (e) => {
    const area = e.target.closest?.('[data-dl-area]');
    if (!area) return;
    revision++;
    const state = stateOf(area);
    if (state) trackInput(area, state, e);
  });
  dialogEl.addEventListener('click', (e) => {
    const open = e.target.closest?.('[data-dl-action="csv-open"]');
    if (open && !open.disabled) {
      const input = dialogEl.querySelector('[data-dl-file="csv-open"]');
      if (input) { input.value = ''; input.click(); }
      return;
    }
    const down = e.target.closest?.('[data-dl-action="csv-download"]');
    if (down && !down.disabled) {
      const c = read();
      if (c) say(`Downloaded ${save(csvDownloadText(c.data), fileName(c.title || 'chart', 'csv'), 'text/csv')}`);
    }
  });
  dialogEl.addEventListener('change', async (e) => {
    const input = e.target.closest?.('[data-dl-file="csv-open"]'), file = input?.files?.[0];
    if (!file) return;
    const ticket = ++revision;
    if (file.size > CSV_MAX) { say(`${file.name} is over 1 MB; nothing changed`); return; }
    const area = dialogEl.querySelector('[data-dl-area]');
    if (!area) return;
    const original = area.value;
    let text;
    try { text = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer()); } catch {}
    if (ticket !== revision || dialogEl.hidden || area !== dialogEl.querySelector('[data-dl-area]') || area.value !== original) return;
    if (text == null || text.includes('\0')) { say(`${file.name} is not a text file; nothing changed`); return; }
    area.value = remember(area, text, true);
    area.dispatchEvent(new Event('input', { bubbles: true }));
    say(`Opened ${file.name}; press Update to use it`);
  });
}
