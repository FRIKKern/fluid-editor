// Four more field sets for Add Field (ours, not read on the oracle): Booking, Newsletter, Job application and Order.
// Made with form-field-sets.js's own makers, passed in, so this module reads nothing of that one at load.
const DOC = [false, true, false, false, false]; // File Upload's Document type: .docx, .doc, .pdf, .txt.

export const moreSets = ({ named, name, email }) => [
  ['booking', 'Booking', [name, email, named('Phone'), named('Date'), named('Time'), named('Number', 'People', { min: '1', step: '1' }), named('Text Area', 'Notes')]],
  ['newsletter', 'Newsletter', [name, email, named('Checkbox', 'I agree to receive emails', { options: ['Yes'] })]],
  ['job', 'Job application', [name, email, named('Phone'), named('Website', 'Portfolio or LinkedIn'), named('File Upload', 'CV', { fileTypes: [...DOC] }), named('Text Area', 'Why you')]],
  ['order', 'Order', [name, email, named('Address'), named('Dropdown', 'Item', { options: ['Item 1', 'Item 2', 'Item 3'] }), named('Number', 'Quantity', { min: '1', step: '1' }), named('Text Area', 'Notes')]],
];
