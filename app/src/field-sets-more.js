// More field sets for Add Field (ours, not read on the oracle), after form-field-sets.js' three. Data only, so this
// module imports nothing: each row is [tile, label, settings], made by form-field-sets.js as its own tile makes it;
// Name and Email there come in required. Settings are copied per field, so each keeps its own afterwards.
export const MORE_SETS = [
  ['booking', 'Booking', [['Name'], ['Email'], ['Phone'], ['Date'], ['Time'], ['Number', 'People'], ['Text Area', 'Notes']]],
  ['newsletter', 'Newsletter', [['Name'], ['Email'], ['Checkbox', 'Email updates', { options: ['I agree to receive emails'] }]]],
  // File Upload's second type is Document (.docx, .doc, .pdf, .txt): PDF and Word.
  ['job', 'Job application', [['Name'], ['Email'], ['Phone'], ['Website', 'Portfolio or LinkedIn'], ['File Upload', 'CV', { fileTypes: [false, true, false, false, false] }], ['Text Area', 'Why you']]],
  ['order', 'Order', [['Name'], ['Email'], ['Address'], ['Dropdown', 'Item', { options: ['Item 1', 'Item 2', 'Item 3'] }], ['Number', 'Quantity', { min: '1' }], ['Text Area', 'Notes']]],
];
