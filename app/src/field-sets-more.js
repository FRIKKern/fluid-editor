// Four more field sets for Edit Form Fields' Add Field (ours, not read on the oracle), after Contact, Event Sign-up and
// Feedback: [key, name, fields], each field [tile, label, settings] as form-field-sets.js makes it. A bare Name or Email
// comes in required. No imports, so form-field-sets.js reads this list at load inside any import order.
const DOCUMENT = [false, true, false, false, false]; // File Upload's types (form-fields.js FILE_TYPES): Document alone.
export const MORE_SETS = [
  ['booking', 'Booking', [['Name'], ['Email'], ['Phone'], ['Date'], ['Time'], ['Number', 'People'], ['Text Area', 'Notes']]],
  ['newsletter', 'Newsletter', [['Name'], ['Email'], ['Checkbox', 'Consent', { options: ['I agree to receive emails'] }]]],
  ['job', 'Job application', [['Name'], ['Email'], ['Phone'], ['Website', 'Portfolio or LinkedIn'], ['File Upload', 'CV', { fileTypes: DOCUMENT }], ['Text Area', 'Why you']]],
  ['order', 'Order', [['Name'], ['Email'], ['Address'], ['Dropdown', 'Item', { options: ['Item 1', 'Item 2', 'Item 3'] }], ['Number', 'Quantity', { min: '1' }], ['Text Area', 'Notes']]],
];
