// Ours, not read on the oracle: the Mode a pasted piece of code is written in, or null when it is unclear.
// A paste that fills a new Code block (still its starter text, or empty) takes this Mode (editor.js).
export const CODE_STARTER = '<p>Hello, World!</p>';

const TAG = /<\/?[a-z][\w-]*(\s[^<>]*)?\/?>|<!doctype\s/i;
const JS = /(^|[\s;{}(])(function\s*\*?\s*[\w$]*\s*\(|(const|let|var)\s+[\w$[{]|import\s+[\w${*'"]|export\s+|return\b|class\s+[\w$]+|(if|for|while|switch)\s*\()|=>|\b(console|document|window)\.\w/m;
const CSS = /(^|\})\s*[^{}\s][^{}]*\{\s*-?[a-z][\w-]*\s*:\s*[^;{}]+/i;
const MD_HEAD = /^#{1,6}\s+\S/m;
const MD_LIST = /^\s*([-*+]|\d+\.)\s+\S/m;

export function detectMode(text) {
  const t = String(text ?? '').replace(/\/\*[\s\S]*?\*\//g, '').trim();
  if (!t) return null;
  const js = JS.test(t);
  if (TAG.test(t)) return t.startsWith('<') || !js ? 'html' : null;
  if (MD_HEAD.test(t)) return 'markdown';
  if (js) return 'javascript';
  if (CSS.test(t)) return 'css';
  if (MD_LIST.test(t)) return 'markdown';
  return null;
}
