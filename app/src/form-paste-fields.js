// Paste Questions in Edit Form Fields' Add Field (ours, not read on the oracle): a pasted list, one question per line,
// read as fields. A line ending in * is required. Choices after a colon or in brackets make a Dropdown ('Size: Small,
// Medium' or 'Size [Small | Medium]'), a Radio when 'one of' starts them, a Checkbox with 'any of'. A label holding
// email, phone, date, time, message or number makes that kind. Pure: form-field-sets.js makes the fields (newField).
import { escapeHtml as e } from './render.js';

export const PASTE_MAX = 40;
const KIND_WORDS = [[/\be-?mail\b/i, 'Email'], [/\bphone\b/i, 'Phone'], [/\bdate\b/i, 'Date'], [/\btime\b/i, 'Time'], [/\bmessage\b/i, 'Text Area'], [/\bnumber\b/i, 'Number']];
const tidy = (s) => s.replace(/\s+/g, ' ').trim();
const starred = (s) => { const t = tidy(s); return t.endsWith('*') ? [tidy(t.slice(0, -1)), true] : [t, false]; };
const choices = (s) => {
  const text = s.trimStart(), m = /^(one|any) of\s+/i.exec(text);
  const list = text.slice(m ? m[0].length : 0).split(/[|,]/).map(tidy).filter(Boolean);
  return { tile: !m ? 'Dropdown' : m[1].toLowerCase() === 'one' ? 'Radio' : 'Checkbox', list };
};

// 'Label [choices]': what /^(.*?)\s*\[([^\]]*)\]$/ matched, found in one pass. That pattern scanned to the end again
// from every '[' with no ']' after it, so a line of 20,000 '[' took seconds. text is tidied: no line breaks are left.
// The choices hold no ']', so their '[' is the first one after the last ']' before the closing one, and the label ends
// before the spaces in front of it.
const bracketed = (text) => {
  const end = text.length - 1;
  if (end < 1 || text[end] !== ']') return null;
  const open = text.indexOf('[', text.lastIndexOf(']', end - 1) + 1);
  if (open < 0 || open >= end) return null;
  let cut = open;
  while (cut > 0 && /\s/.test(text[cut - 1])) cut--;
  return [text, text.slice(0, cut), text.slice(open + 1, end)];
};

// One line's field, { tile, label, required } and options for a choice field; null for an empty line.
export function fieldFromLine(line = '') {
  const [text, required] = starred(String(line));
  if (!text) return null;
  const br = bracketed(text), co = br ? null : /^([^:]+):(.+)$/.exec(text);
  const got = br || co ? choices((br || co)[2]) : null;
  if (got && (br ? got.list.length : got.list.length > 1)) {
    const [label, req] = starred(br ? br[1] : co[1]);
    if (label) return { tile: got.tile, label, required: required || req, options: got.list };
  }
  const kind = KIND_WORDS.find(([re]) => re.test(text));
  return { tile: kind ? kind[1] : 'Text', label: text, required };
}

// The pasted text's fields in order, empty lines skipped; more than PASTE_MAX are refused with a note.
export function fieldsFromText(text = '') {
  const fields = String(text).split(/\r\n|[\r\n\u2028\u2029]/).map(fieldFromLine).filter(Boolean);
  return fields.length > PASTE_MAX ? { fields: [], note: `${fields.length} questions: at most ${PASTE_MAX} at a time.` } : { fields, note: '' };
}

// What Add will make, one row a field: its kind, its label, a * when required, its choices.
export function previewHtml({ fields = [], note = '' } = {}) {
  if (note) return `<p class="bp-ff-paste-note" role="alert">${e(note)}</p>`;
  return `<ol class="bp-ff-paste-list">${fields.map((f) => `<li><b>${e(f.tile)}</b> ${e(f.label)}${f.required ? ' *' : ''}${f.options ? ` <small>${e(f.options.join(' · '))}</small>` : ''}</li>`).join('')}</ol>`;
}

// The tile in the Sets row and the box it opens, hidden until then (editor.js shows it and adds its fields).
export const pasteTileHtml = () => '<button type="button" class="bp-ff-set bp-ff-paste" tabindex="-1" data-ff="paste" aria-expanded="false" aria-controls="bp-ff-paste-box"><b>Paste Questions</b><small>One per line</small></button>';
export const pasteBoxHtml = () => `<div class="bp-ff-paste-box" id="bp-ff-paste-box" hidden><label class="bp-ff-sets-cap" for="bp-ff-paste-text">One question per line</label><textarea id="bp-ff-paste-text" data-ff-paste rows="6" placeholder="Your name*&#10;Size: Small, Medium, Large&#10;Delivery [one of Pickup | Post]"></textarea><div class="bp-ff-paste-preview" aria-live="polite"></div><button type="button" class="bp-ff-paste-add" data-ff="paste-add" disabled>Add</button></div>`;
