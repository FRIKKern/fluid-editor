const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' };

// XML 1.0 forbids these characters even as numeric references.
export const xmlText = (value, replacement = '') => String(value ?? '')
  .replace(/[^\t\n\r\x20-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, replacement)
  .replace(/[&<>"']/g, (ch) => ENTITIES[ch]);
