export function findingJson(finding) {
  // Leave JSON escapes in place, including the backslash before a closing HTML attribute quote.
  return JSON.stringify(finding, null, 2).replace(/(https?):\/\/([^"' )\\]+)/g, (_match, scheme, rest) => (
    /squarespace|sqsp/.test(rest) ? '<url>' : `<${scheme}>${rest}`
  )) + '\n';
}
