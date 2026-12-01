// Four more field sets for Edit Form Fields' Add Field (ours, not read on the oracle), after Feedback. Each field is made
// by the maker form-field-sets.js passes in (its own tile's field; Name and Email required), so this module imports nothing.
// File Upload takes Document files (.docx, .doc, .pdf, .txt): the second of its file types. A Number's Minimum is kept as typed.
export const moreSets = (named, name, email) => [
  ['booking', 'Booking', [name, email, named('Phone'), named('Date'), named('Time'), named('Number', 'People'), named('Text Area', 'Notes')]],
  ['newsletter', 'Newsletter', [name, email, named('Checkbox', 'I agree to receive emails', { options: ['Yes'] })]],
  ['job', 'Job application', [name, email, named('Phone'), named('Website', 'Portfolio or LinkedIn'), named('File Upload', 'CV', { fileTypes: [false, true, false, false, false] }), named('Text Area', 'Why you')]],
  ['order', 'Order', [name, email, named('Address'), named('Dropdown', 'Item', { options: ['Item 1', 'Item 2', 'Item 3'] }), named('Number', 'Quantity', { min: '1' }), named('Text Area', 'Notes')]],
];
