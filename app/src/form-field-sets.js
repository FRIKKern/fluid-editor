// Field sets in Edit Form Fields' Add Field (ours, not read on the oracle): a tile that adds a few fields at once,
// each made as its own tile makes it (newField). Name and Email come in required.
import { escapeHtml as e } from './render.js';
import { newField } from './form-fields.js';
import { MORE_SETS } from './field-sets-more.js';
import { pasteTileHtml, pasteBoxHtml } from './form-paste-fields.js';

const REQ = '(required)';
const named = (tile, label, more = {}) => () => ({ ...newField(tile), ...(label ? { label } : {}), ...JSON.parse(JSON.stringify(more)) });
const name = () => { const f = newField('Name'); return { ...f, parts: f.parts.map((p) => p + REQ) }; };
const email = named('Email', `Email${REQ}`);
const maker = ([tile, label, more]) => (tile === 'Name' ? name : tile === 'Email' ? email : named(tile, label, more));
export const FIELD_SETS = [
  ['contact', 'Contact', [name, email, named('Phone'), named('Text Area', 'Message')]],
  ['event', 'Event Sign-up', [name, email, named('Number', 'Guests'), named('Date')]],
  ['feedback', 'Feedback', [name, email, named('Radio', 'How did we do?', { options: ['Great', 'Good', 'Could be better'] }), named('Text Area', 'Comments')]],
  ...MORE_SETS.map(([k, t, list]) => [k, t, list.map(maker)]),
];
// The set's new fields, in order; none for a name not in the list.
export const setFields = (key) => (FIELD_SETS.find((s) => s[0] === key)?.[2] || []).map((make) => make());
// Pasted questions' fields (form-paste-fields.js), each made as its own tile makes it, with its label, mark and choices.
export const pastedFields = (list) => list.map(({ tile, label, required, options }) => ({ ...newField(tile), label: label + (required ? REQ : ''), ...(options ? { options: [...options] } : {}) }));
// The Sets grid above the field tiles; one Tab stop, its tiles moved through as the field tiles (ff-tile-keys.js).
export const setsHtml = () => `<div class="bp-ff-sets" role="group" aria-labelledby="bp-ff-sets-cap"><div class="bp-ff-sets-cap" id="bp-ff-sets-cap">Sets</div><div class="bp-ff-sets-row">${FIELD_SETS.map(([k, t, list], i) => `<button type="button" class="bp-ff-set" tabindex="${i ? -1 : 0}" data-ff="set:${k}"><span>${e(t)}</span><small>${list.length} fields</small></button>`).join('')}${pasteTileHtml()}</div>${pasteBoxHtml()}</div>`;
