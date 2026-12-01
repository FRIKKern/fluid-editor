// Field sets in Edit Form Fields' Add Field (ours, not read on the oracle): a tile that adds a few fields at once,
// each made as its own tile makes it (newField). Name and Email come in required.
import { escapeHtml as e } from './render.js';
import { newField } from './form-fields.js';
import { MORE_SETS } from './field-sets-more.js';

const REQ = '(required)';
// Settings are copied per field, so a set's options or file types stay the field's own once added.
const named = (tile, label, more = {}) => () => ({ ...newField(tile), ...(label ? { label } : {}), ...structuredClone(more) });
const name = () => { const f = newField('Name'); return { ...f, parts: f.parts.map((p) => p + REQ) }; };
const email = named('Email', `Email${REQ}`);
export const FIELD_SETS = [
  ['contact', 'Contact', [name, email, named('Phone'), named('Text Area', 'Message')]],
  ['event', 'Event Sign-up', [name, email, named('Number', 'Guests'), named('Date')]],
  ['feedback', 'Feedback', [name, email, named('Radio', 'How did we do?', { options: ['Great', 'Good', 'Could be better'] }), named('Text Area', 'Comments')]],
  ...MORE_SETS.map(([k, t, list]) => [k, t, list.map(([tile, label, more]) => (label ? named(tile, label, more) : tile === 'Name' ? name : tile === 'Email' ? email : named(tile)))]),
];
// The set's new fields, in order; none for a name not in the list.
export const setFields = (key) => (FIELD_SETS.find((s) => s[0] === key)?.[2] || []).map((make) => make());
// The Sets row above the field tiles: one Tab stop, its tiles moved through with the keys as the field tiles (ff-tile-keys.js).
export const setsHtml = () => `<div class="bp-ff-sets" role="group" aria-labelledby="bp-ff-sets-cap"><div class="bp-ff-sets-cap" id="bp-ff-sets-cap">Sets</div><div class="bp-ff-sets-row">${FIELD_SETS.map(([k, t, list], i) => `<button type="button" class="bp-ff-set" tabindex="${i ? -1 : 0}" data-ff="set:${k}"><span>${e(t)}</span><small>${list.length} fields</small></button>`).join('')}</div></div>`;
