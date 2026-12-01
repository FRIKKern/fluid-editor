// The field set makers (ours) and the four sets after Feedback in Add Field's Sets row (form-field-sets.js). Each field
// is made as its own tile makes it (newField), then takes the set's label and settings; Name and Email come in required.
// Nothing here calls newField while the module loads, so the import cycle through form-fields.js reads nothing early.
// Each field gets its own copy of the set's settings, so changing one field's options or types leaves the next one's.
import { newField } from './form-fields.js';

const REQ = '(required)';
export const named = (tile, label, more = {}) => () => ({ ...newField(tile), ...(label ? { label } : {}), ...structuredClone(more) });
export const name = () => { const f = newField('Name'); return { ...f, parts: f.parts.map((p) => p + REQ) }; };
export const email = named('Email', `Email${REQ}`);
// File Upload's types, in its list's order: Image, Document (PDF and Word), Presentation, Video, Audio.
const PDF_AND_WORD = { fileTypes: [false, true, false, false, false] };
export const MORE_SETS = [
  ['booking', 'Booking', [name, email, named('Phone'), named('Date'), named('Time'), named('Number', 'People'), named('Text Area', 'Notes')]],
  ['newsletter', 'Newsletter', [name, email, named('Checkbox', 'I agree to receive emails', { options: ['Yes'] })]],
  ['job', 'Job application', [name, email, named('Phone'), named('Website', 'Portfolio or LinkedIn'), named('File Upload', 'CV', PDF_AND_WORD), named('Text Area', 'Why you')]],
  ['order', 'Order', [name, email, named('Address'), named('Dropdown', 'Item', { options: ['Item 1', 'Item 2', 'Item 3'] }), named('Number', 'Quantity', { min: '1' }), named('Text Area', 'Notes')]],
];
