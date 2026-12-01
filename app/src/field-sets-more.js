// More field sets for Edit Form Fields' Add Field (ours, not read on the oracle), after Feedback. Built with the makers
// form-field-sets.js hands in, so this module imports nothing and adds no import loop.
// [key, name, fields]; named(tile, label, more) makes a field as its tile does, with the label and settings given.
// File Upload's Document type takes PDF and Word files (form-fields.js FILE_TYPES); a Number's bounds are strings.
export const MORE_SETS = ({ named, name, email }) => [
  ['booking', 'Booking', [name, email, named('Phone'), named('Date'), named('Time'), named('Number', 'People'), named('Text Area', 'Notes')]],
  ['newsletter', 'Newsletter', [name, email, named('Checkbox', 'Consent', { options: ['I agree to receive emails'] })]],
  ['job', 'Job application', [name, email, named('Phone'), named('Website', 'Portfolio or LinkedIn'), named('File Upload', 'CV', { fileTypes: [false, true, false, false, false] }), named('Text Area', 'Why you')]],
  ['order', 'Order', [name, email, named('Address'), named('Dropdown', 'Item', { options: ['Item 1', 'Item 2', 'Item 3'] }), named('Number', 'Quantity', { min: '1' }), named('Text Area', 'Notes')]],
];
