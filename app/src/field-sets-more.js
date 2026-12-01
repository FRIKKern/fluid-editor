// More field sets for Edit Form Fields' Add Field (ours, not read on the oracle), after form-field-sets.js' three. Each
// field is made as its own tile makes it (newField), read only when a set is added; Name and Email come in required.
import { newField } from './form-fields.js';

const REQ = '(required)';
export const named = (tile, label, more = {}) => () => ({ ...newField(tile), ...(label ? { label } : {}), ...more });
export const name = () => { const f = newField('Name'); return { ...f, parts: f.parts.map((p) => p + REQ) }; };
export const email = named('Email', `Email${REQ}`);
// Document is the File Upload's Word and PDF type (.docx, .doc, .pdf, .txt), the second of its five.
const DOCUMENTS = [false, true, false, false, false];
export const MORE_SETS = [
  ['booking', 'Booking', [name, email, named('Phone'), named('Date'), named('Time'), named('Number', 'People'), named('Text Area', 'Notes')]],
  ['newsletter', 'Newsletter', [name, email, named('Checkbox', 'I agree to receive emails', { options: ['Yes'] })]],
  ['job', 'Job application', [name, email, named('Phone'), named('Website', 'Portfolio or LinkedIn'), named('File Upload', 'CV', { fileTypes: [...DOCUMENTS] }), named('Text Area', 'Why you')]],
  ['order', 'Order', [name, email, named('Address'), named('Dropdown', 'Item', { options: ['Small', 'Medium', 'Large'] }), named('Number', 'Quantity', { min: '1' }), named('Text Area', 'Notes')]],
];
