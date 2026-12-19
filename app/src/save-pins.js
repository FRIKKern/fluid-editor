// Named and pinned earlier saves (ours, not read on the oracle; save-versions.js keeps the list). Each kept save is
// { at, model, name, pin }. A pinned save is never pushed out by newer ones and is the last to go on a full store; Unpin
// lets it age out again. A name ('Before the redesign') shows above the save's time. Neither changes the page nor is an undo step.

export const savesKey = (key) => `${key}:saves`;
const sectionList = (list) => Array.isArray(list) && list.every((s) =>
  Array.isArray(s?.blocks) && s.blocks.every((b) => b && typeof b === 'object'));
// The first of at, at:2, at:3 … not in used. after keeps, per time, where the last search stopped: used only grows,
// so the next search for that time goes on from there (readSaves), not from at again over every id it already passed.
const freeId = (at, used, after = new Map()) => {
  let n = after.get(at) ?? 1, id = n === 1 ? at : `${at}:${n}`;
  while (used.has(id)) id = `${at}:${++n}`;
  after.set(at, n);
  return id;
};
const idOf = (v) => typeof v.id === 'string' && v.id.startsWith(`${v.at}:`) ? v.id : v.at;
export const saveId = (at, list) => freeId(at, new Set(list.map(idOf)));

export function readSaves(key, store) {
  let list;
  try { list = JSON.parse((store === undefined ? globalThis.localStorage : store).getItem(savesKey(key)) || '[]'); }
  catch { return []; }
  if (!Array.isArray(list)) return [];
  const rows = list.filter((v) => Number.isInteger(v?.at) && Number.isFinite(new Date(v.at).getTime())
    && sectionList(v.model?.sections) && sectionList(v.model.footer ?? []));
  // Older lists can have equal timestamps. Give each row its own id while keeping its time.
  const reserved = new Set(rows.map(idOf)), seen = new Set(), after = new Map();
  for (const row of rows) {
    const id = idOf(row);
    row.id = seen.has(id) ? freeId(row.at, reserved, after) : id;
    reserved.add(row.id);
    seen.add(row.id);
  }
  return rows;
}

// The list newest first, cut to `kept`: every pinned save stays, the newest unpinned fill the rest; the order holds.
export function trimSaves(list, kept) {
  let room = Math.max(0, kept - list.filter((v) => v.pin).length);
  return list.filter((v) => v.pin || room-- > 0);
}
// Which saves go first on a full store, as indices: the oldest unpinned, then the oldest pinned.
export function dropOrder(list) {
  const old = list.map((v, k) => k).reverse();
  return [...old.filter((k) => !list[k].pin), ...old.filter((k) => list[k].pin)];
}
// A name as kept: one line, trimmed; empty is no name.
export const cleanName = (s) => [...String(s ?? '').replace(/\s+/g, ' ').trim()].slice(0, 80).join('');

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const PIN = '<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M4 1h4l-.6 4L9.5 7H6.6L6 11l-.6-4H2.5l2.1-2z" fill="currentColor"/></svg>';
// One row of the earlier saves menu: the save (its name over its time, else its time) and its pin button beside it.
export function saveRowHtml(v, k, time, diff) {
  const name = cleanName(v.name), line = 'max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap';
  const title = [name, time, diff].filter(Boolean).join(': ');
  const pinLabel = v.pin ? 'Unpin this save' : 'Pin this save';
  return `<div class="save-row" role="none" style="display:flex;align-items:stretch">`
    + `<button type="button" class="cm-item" role="menuitem" tabindex="-1" data-save="${k}" title="${esc(title)}" style="flex:1;min-width:0;flex-direction:column;align-items:flex-start;justify-content:center;gap:4px;height:auto;min-height:36px;padding:7px 11px">`
    + (name ? `<span class="save-name" style="${line};font-weight:500">${esc(name)}</span>` : '')
    + `<span class="save-time" style="${line}${name ? ';font-size:11px;color:#6b6b6b' : ''}">${v.pin ? `<span class="save-pinned" title="Pinned" style="display:inline-flex;vertical-align:-1px;margin-right:4px">${PIN}</span>` : ''}${esc(time)}</span>`
    + (diff ? `<span class="save-diff" style="font-size:11px;color:#6b6b6b">${esc(diff)}</span>` : '')
    + `</button><button type="button" class="cm-item save-pin" role="menuitemcheckbox" tabindex="-1" aria-checked="${!!v.pin}" data-pin="${k}" aria-label="${pinLabel}" title="${v.pin ? 'Unpin' : 'Pin'}" style="flex:none;width:32px;height:auto;justify-content:center;padding:0;color:${v.pin ? '#0e0e0e' : '#9a9a9a'}">${PIN}</button></div>`;
}

// F2 on a row: its name becomes a text box in its place. Enter or a press away keeps the new name, Escape the old one;
// done(name | null, back) is told (back: the focus stays in the menu), and the focus goes back to the menu.
export function renameRow(row, current, done) {
  const input = document.createElement('input');
  Object.assign(input, { type: 'text', value: cleanName(current), placeholder: 'Name this save' });
  input.setAttribute('aria-label', 'Save name');
  input.style.cssText = 'flex:1;min-width:0;margin:4px 6px;padding:4px 6px;font:inherit;font-size:13px';
  row.style.display = 'none'; row.before(input); input.focus(); input.select();
  let over = false;
  // The row takes the focus before the box goes, so the menu does not read the focus as gone.
  const end = (keep, back = true) => {
    if (over) return; over = true;
    const v = cleanName(input.value); row.style.display = ''; if (back) row.focus(); input.remove(); done(keep ? v : null, back);
  };
  input.addEventListener('keydown', (e) => {
    e.stopPropagation(); // the menu's keys and the editor's see nothing typed here
    if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); end(e.key === 'Enter'); }
  });
  input.addEventListener('blur', () => end(true, false));
}
